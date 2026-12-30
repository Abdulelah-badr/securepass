// Profile management, password change and account deletion (FR-01.6, NFR-07.3).
import { SESSION_COOKIE } from '../config/constants.js';
import { HttpError } from '../middleware/errorHandler.js';
import { AnalysisHistory, PasswordResetToken, Session, User } from '../models/index.js';
import { audit } from '../services/audit.js';
import { hashPassword, verifyPassword } from '../security/passwordHash.js';
import { assertAccountPassword, cookieOptions, publicUser } from './authController.js';

async function loadWithPassword(id) {
  const user = await User.findById(id).select('+passwordHash');
  if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in to continue');
  return user;
}

export function createProfileController(config) {
  return {
    async get(req, res) {
      const user = await User.findById(req.user.id).lean();
      if (!user) throw new HttpError(404, 'NOT_FOUND', 'Account not found');
      res.json({ user: publicUser(user) });
    },

    async update(req, res) {
      const user = await loadWithPassword(req.user.id);
      const { name, email, currentPassword } = req.body;
      if (email !== undefined && email !== user.email) {
        if (!currentPassword || !(await verifyPassword(currentPassword, user.passwordHash))) {
          throw new HttpError(403, 'REAUTH_REQUIRED', 'Enter your current password to change your email');
        }
        user.email = email;
      }
      if (name !== undefined) user.name = name;
      try {
        await user.save();
      } catch (err) {
        if (err?.code === 11000) throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
        throw err;
      }
      await audit('PROFILE_UPDATED', { userId: user._id });
      res.json({ user: publicUser(user) });
    },

    async changePassword(req, res) {
      const user = await loadWithPassword(req.user.id);
      if (!(await verifyPassword(req.body.currentPassword, user.passwordHash))) {
        await audit('PASSWORD_CHANGED', { userId: user._id, outcome: 'failure' });
        throw new HttpError(403, 'REAUTH_REQUIRED', 'Current password is incorrect');
      }
      await assertAccountPassword(req.body.newPassword, { name: user.name, email: user.email });
      user.passwordHash = await hashPassword(req.body.newPassword);
      await user.save();
      // Keep this session, end all others.
      await Session.deleteMany({ userId: user._id, tokenHash: { $ne: req.sessionTokenHash } });
      await audit('PASSWORD_CHANGED', { userId: user._id });
      res.json({ message: 'Password updated' });
    },

    async remove(req, res) {
      const user = await loadWithPassword(req.user.id);
      if (!(await verifyPassword(req.body.currentPassword, user.passwordHash))) {
        throw new HttpError(403, 'REAUTH_REQUIRED', 'Current password is incorrect');
      }
      if (user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) {
        throw new HttpError(409, 'LAST_ADMIN', 'The last administrator account cannot be deleted');
      }
      await Promise.all([
        AnalysisHistory.deleteMany({ userId: user._id }),
        Session.deleteMany({ userId: user._id }),
        PasswordResetToken.deleteMany({ userId: user._id }),
      ]);
      await User.deleteOne({ _id: user._id });
      await audit('ACCOUNT_DELETED', { userId: user._id });
      res.clearCookie(SESSION_COOKIE, cookieOptions(config));
      res.status(204).end();
    },
  };
}
