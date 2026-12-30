// Session loading and role-based access control (FR-01.5, FR-09.5).
import { SESSION_COOKIE } from '../config/constants.js';
import { hashToken } from '../security/tokens.js';
import { HttpError } from './errorHandler.js';

// findSession(tokenHash) -> { user, expiresAt } | null. Injected so this
// middleware can be unit-tested without a database.
export function createLoadSession({ findSession, cookieOptions = {} }) {
  return async function loadSession(req, res, next) {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token || typeof token !== 'string' || token.length > 128) return next();
    const session = await findSession(hashToken(token));
    if (!session || !session.user || session.user.disabled || new Date(session.expiresAt) <= new Date()) {
      res.clearCookie(SESSION_COOKIE, cookieOptions);
      return next();
    }
    const u = session.user;
    req.user = { id: String(u._id), role: u.role, name: u.name, email: u.email };
    req.sessionTokenHash = hashToken(token);
    return next();
  };
}

export function requireAuth(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'UNAUTHENTICATED', 'Please sign in to continue'));
  return next();
}

export function requireRole(role) {
  return function roleGuard(req, res, next) {
    if (!req.user) return next(new HttpError(401, 'UNAUTHENTICATED', 'Please sign in to continue'));
    if (req.user.role !== role) {
      req.onAccessDenied?.(req);
      return next(new HttpError(403, 'FORBIDDEN', 'You do not have permission to do that'));
    }
    return next();
  };
}
