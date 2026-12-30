// Registration, login, logout, current user and password recovery (FR-01.1-01.4).
import { SESSION_COOKIE } from '../config/constants.js';
import { HttpError } from '../middleware/errorHandler.js';
import { PasswordResetToken, Session, User } from '../models/index.js';
import { ACCOUNT_PASSWORD_MESSAGES, checkAccountPassword } from '../services/accountPasswordRules.js';
import { audit } from '../services/audit.js';
import { getPolicy } from '../services/policyService.js';
import { getDummyHash, hashPassword, needsRehash, verifyPassword } from '../security/passwordHash.js';
import { generateSessionToken, hashToken } from '../security/tokens.js';

const RESET_TTL_MS = 30 * 60 * 1000;
const GENERIC_LOGIN_ERROR = 'Invalid email or password';

export function cookieOptions(config) {
  return { httpOnly: true, secure: config.isProduction, sameSite: 'strict', path: '/' };
}

export function publicUser(u) {
  return { id: String(u._id), name: u.name, email: u.email, role: u.role, createdAt: u.createdAt };
}

export async function assertAccountPassword(password, context) {
  const policy = await getPolicy();
  const problems = checkAccountPassword(password, policy, context);
  if (problems.length) {
    throw new HttpError(400, 'WEAK_PASSWORD', 'Password does not meet the password policy',
      problems.map((code) => ({ field: 'password', code, message: ACCOUNT_PASSWORD_MESSAGES[code] })));
  }
}

async function startSession(res, userId, config) {
  const token = generateSessionToken();
  await Session.create({ tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + config.sessionTtlMs) });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(config), maxAge: config.sessionTtlMs });
}

export function createAuthController(config, mailer) {
  return {
    async register(req, res) {
      const { name, email, password } = req.body;
      await assertAccountPassword(password, { name, email });
      const passwordHash = await hashPassword(password);
      let user;
      try {
        user = await User.create({ name, email, passwordHash, role: 'user' });
      } catch (err) {
        if (err?.code === 11000) throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
        throw err;
      }
      await audit('AUTH_REGISTER', { userId: user._id });
      await startSession(res, user._id, config);
      res.status(201).json({ user: publicUser(user) });
    },

    async login(req, res) {
      const { email, password } = req.body;
      const user = await User.findOne({ email }).select('+passwordHash +failedLoginCount +lockUntil');

      if (!user) {
        await verifyPassword(password, await getDummyHash()); // equalise timing
        await audit('AUTH_LOGIN_FAILURE', { outcome: 'failure' });
        throw new HttpError(401, 'INVALID_CREDENTIALS', GENERIC_LOGIN_ERROR);
      }
      if (user.lockUntil && user.lockUntil > new Date()) {
        await audit('AUTH_LOGIN_FAILURE', { userId: user._id, outcome: 'failure' });
        throw new HttpError(429, 'ACCOUNT_LOCKED', 'Too many failed attempts. Try again later.');
      }

      const ok = await verifyPassword(password, user.passwordHash);
      if (!ok || user.disabled) {
        user.failedLoginCount = (user.failedLoginCount ?? 0) + 1;
        if (user.failedLoginCount >= config.lockThreshold) {
          user.lockUntil = new Date(Date.now() + config.lockMs);
          user.failedLoginCount = 0;
          await audit('AUTH_ACCOUNT_LOCKED', { userId: user._id, outcome: 'failure' });
        }
        await user.save();
        await audit('AUTH_LOGIN_FAILURE', { userId: user._id, outcome: 'failure' });
        throw new HttpError(401, 'INVALID_CREDENTIALS', GENERIC_LOGIN_ERROR);
      }

      user.failedLoginCount = 0;
      user.lockUntil = null;
      if (needsRehash(user.passwordHash)) user.passwordHash = await hashPassword(password);
      await user.save();
      await audit('AUTH_LOGIN_SUCCESS', { userId: user._id });
      await startSession(res, user._id, config);
      res.json({ user: publicUser(user) });
    },

    async logout(req, res) {
      if (req.sessionTokenHash) await Session.deleteOne({ tokenHash: req.sessionTokenHash });
      if (req.user) await audit('AUTH_LOGOUT', { userId: req.user.id });
      res.clearCookie(SESSION_COOKIE, cookieOptions(config));
      res.status(204).end();
    },

    async me(req, res) {
      const user = await User.findById(req.user.id).lean();
      if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in to continue');
      res.json({ user: publicUser(user) });
    },

    async forgotPassword(req, res) {
      const user = await User.findOne({ email: req.body.email, disabled: false }).lean();
      if (user) {
        await PasswordResetToken.deleteMany({ userId: user._id });
        const token = generateSessionToken();
        await PasswordResetToken.create({ tokenHash: hashToken(token), userId: user._id, expiresAt: new Date(Date.now() + RESET_TTL_MS) });
        await mailer.sendPasswordReset(user.email, `${config.appBaseUrl}/reset-password#token=${token}`);
        await audit('PASSWORD_RESET_REQUESTED', { userId: user._id });
      }
      // Same response either way: no account enumeration.
      res.json({ message: 'If an account exists for that email, a reset link has been sent.' });
    },

    async resetPassword(req, res) {
      const record = await PasswordResetToken.findOne({ tokenHash: hashToken(req.body.token) });
      if (!record || record.expiresAt <= new Date()) throw new HttpError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');
      const user = await User.findById(record.userId);
      if (!user) throw new HttpError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');

      await assertAccountPassword(req.body.password, { name: user.name, email: user.email });
      user.passwordHash = await hashPassword(req.body.password);
      user.failedLoginCount = 0;
      user.lockUntil = null;
      await user.save();
      await PasswordResetToken.deleteMany({ userId: user._id });
      await Session.deleteMany({ userId: user._id }); // sign out everywhere
      await audit('PASSWORD_RESET_COMPLETED', { userId: user._id });
      res.json({ message: 'Password updated. Please sign in with your new password.' });
    },
  };
}
