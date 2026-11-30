const express = require('express');
const { AppDataSource } = require('../data-source');
const User = require('../entities/User');
const { validateBody } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const schemas = require('../schemas/auth');
const { HttpError } = require('../utils/httpError');
const { signToken, hashPassword, checkPassword, toUserView } = require('../utils/auth');

const router = express.Router();
const users = () => AppDataSource.getRepository(User);

const fieldError = (field, message) => [{ field, messages: [message] }];

async function assertUsernameFree(username, exceptId) {
  const existing = await users()
    .createQueryBuilder('u')
    .where('LOWER(u.username) = LOWER(:username)', { username })
    .getOne();
  if (existing && existing.id !== exceptId) {
    throw new HttpError(409, 'CONFLICT', `Username '${username}' is already taken`, fieldError('username', 'is already taken'));
  }
}

async function profileOf(user) {
  const [{ count }] = await AppDataSource.query(
    'SELECT COUNT(*) AS count FROM site_watchers WHERE user_id = $1',
    [user.id]
  );
  return toUserView(user, { watchedSiteCount: Number(count) });
}

router.post('/signup', validateBody(schemas.signup), async (req, res) => {
  const { username, email, password, fullName } = req.body;
  await assertUsernameFree(username);
  if (await users().existsBy({ email })) {
    throw new HttpError(409, 'CONFLICT', 'An account with this email already exists', fieldError('email', 'is already registered'));
  }
  const user = await users().save(
    users().create({ username, email, fullName: fullName ?? null, passwordHash: await hashPassword(password) })
  );
  res.status(201).json({ token: signToken(user), user: await profileOf(user) });
});

router.post('/login', validateBody(schemas.login), async (req, res) => {
  const { username, password } = req.body;
  const user = await users()
    .createQueryBuilder('u')
    .where('LOWER(u.username) = LOWER(:login) OR u.email = LOWER(:login)', { login: username })
    .getOne();
  // same message whether the user exists or not
  if (!user || !(await checkPassword(password, user.passwordHash))) {
    throw HttpError.unauthorized('Invalid username or password');
  }
  res.json({ token: signToken(user), user: await profileOf(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  res.json(await profileOf(req.user));
});

router.patch('/me', requireAuth, validateBody(schemas.updateMe, { requireAny: true }), async (req, res) => {
  if (req.body.username !== undefined) await assertUsernameFree(req.body.username, req.user.id);
  await users().update(req.user.id, req.body);
  res.json(await profileOf(await users().findOneByOrFail({ id: req.user.id })));
});

router.put('/me/password', requireAuth, validateBody(schemas.changePassword), async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!(await checkPassword(currentPassword, req.user.passwordHash))) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Current password is incorrect', fieldError('currentPassword', 'is incorrect'));
  }
  // bumping tokenVersion logs out every other session; the caller gets a fresh token
  await users().update(req.user.id, {
    passwordHash: await hashPassword(newPassword),
    tokenVersion: req.user.tokenVersion + 1,
  });
  const user = await users().findOneByOrFail({ id: req.user.id });
  res.json({ token: signToken(user), user: await profileOf(user) });
});

module.exports = router;
