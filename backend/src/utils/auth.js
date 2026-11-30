const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const DEV_SECRET = 'dev-only-insecure-secret';
const JWT_SECRET = process.env.JWT_SECRET || DEV_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
const BCRYPT_ROUNDS = 10;

if (JWT_SECRET === DEV_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  console.warn('JWT_SECRET is not set; using an insecure development secret.');
}

function signToken(user) {
  return jwt.sign({ sub: String(user.id), ver: user.tokenVersion }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

/** Returns the decoded payload, or throws a jsonwebtoken error. */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
}

const hashPassword = (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS);
const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);

/** The public shape of a user. Never includes the password hash or token version. */
const toUserView = (user, extra = {}) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  fullName: user.fullName,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  ...extra,
});

module.exports = { signToken, verifyToken, hashPassword, checkPassword, toUserView };
