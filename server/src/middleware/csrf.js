// CSRF defence (NFR-01.8): session cookies are SameSite=Strict, and every
// state-changing request must come from an allowed Origin (or Referer when a
// browser omits Origin). Requests with neither header are rejected.
import { HttpError } from './errorHandler.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function createOriginCheck(allowedOrigins) {
  const allowed = new Set(allowedOrigins.map((o) => originOf(o)).filter(Boolean));
  return function originCheck(req, res, next) {
    if (SAFE_METHODS.has(req.method)) return next();
    const origin = req.headers.origin;
    const source = origin && origin !== 'null' ? originOf(origin) : originOf(req.headers.referer ?? '');
    if (source && allowed.has(source)) return next();
    return next(new HttpError(403, 'CSRF_REJECTED', 'Request origin not allowed'));
  };
}
