const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'User',
  tableName: 'users',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    // Uniqueness is case-insensitive: enforced by a unique index on LOWER(username) (see migration).
    username: { type: 'varchar', length: 30 },
    email: { type: 'varchar', length: 255, unique: true },
    passwordHash: { name: 'password_hash', type: 'varchar', length: 100 },
    fullName: { name: 'full_name', type: 'varchar', length: 100, nullable: true },
    // Bumped on password change; tokens carrying an older version are rejected.
    tokenVersion: { name: 'token_version', type: 'int', default: 0 },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamptz', updateDate: true },
  },
  relations: {
    // many-to-many: the sites this user follows (their watchlist)
    watchedSites: {
      type: 'many-to-many',
      target: 'Site',
      joinTable: {
        name: 'site_watchers',
        joinColumn: { name: 'user_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'site_id', referencedColumnName: 'id' },
      },
      inverseSide: 'watchers',
    },
  },
});
