const { AppDataSource } = require('../data-source');
const User = require('../entities/User');
const { HttpError } = require('../utils/httpError');
const { verifyToken } = require('../utils/auth');

/** Requires a valid `Authorization: Bearer <jwt>` header and puts the user on req.user. */
async function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw HttpError.unauthorized('Authentication required: send an "Authorization: Bearer <token>" header');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    throw HttpError.unauthorized(
      err.name === 'TokenExpiredError' ? 'Token has expired, please log in again' : 'Invalid token'
    );
  }

  const user = await AppDataSource.getRepository(User).findOneBy({ id: Number(payload.sub) });
  if (!user || user.tokenVersion !== payload.ver) {
    throw HttpError.unauthorized('Session is no longer valid, please log in again');
  }
  req.user = user;
  next();
}

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Reads are public; every write (POST, PUT, PATCH, DELETE) needs a logged-in user. */
function requireAuthForWrites(req, res, next) {
  if (READ_METHODS.has(req.method)) return next();
  return requireAuth(req, res, next);
}

module.exports = { requireAuth, requireAuthForWrites };
