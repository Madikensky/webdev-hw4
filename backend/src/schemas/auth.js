const { z } = require('zod');
const { nullableString } = require('./common');

const username = z
  .string()
  .trim()
  .min(3, 'must be at least 3 characters')
  .max(30, 'must be at most 30 characters')
  .regex(/^[A-Za-z0-9_.]+$/, 'may contain only letters, digits, "_" and "."');

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('must be a valid email address').max(255));

// bcrypt only uses the first 72 bytes of a password
const password = z
  .string()
  .min(8, 'must be at least 8 characters')
  .max(72, 'must be at most 72 characters');

const signup = z
  .object({ username, email, password, fullName: nullableString(100).optional() })
  .strict();

const login = z
  .object({
    // a username or an email address
    username: z.string().trim().min(1, 'must not be empty').max(255),
    password: z.string().min(1, 'must not be empty').max(72),
  })
  .strict();

const updateMe = z.object({ username, fullName: nullableString(100) }).partial().strict();

const changePassword = z
  .object({
    currentPassword: z.string().min(1, 'must not be empty').max(72),
    newPassword: password,
  })
  .strict()
  .refine((b) => b.currentPassword !== b.newPassword, {
    path: ['newPassword'],
    message: 'must differ from the current password',
  });

module.exports = { signup, login, updateMe, changePassword };
