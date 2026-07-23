'use strict';

/**
 * Auth refactor (1/2): user-level verification, token versioning, OTP
 * attempt limits and DB-level uniqueness for email/phone.
 * All changes are additive and backfilled — no data is lost.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Users', 'email_verified_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('Users', 'phone_verified_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('Users', 'token_version', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    // backfill user-level verification from any provider row that had the flag
    await queryInterface.sequelize.query(`
      UPDATE "Users" u
      SET "email_verified_at" = NOW()
      WHERE "email_verified_at" IS NULL
        AND EXISTS (
          SELECT 1 FROM "UserAuthProviders" p
          WHERE p."user_id" = u."id" AND p."email_verified" = true
        )
    `);
    await queryInterface.sequelize.query(`
      UPDATE "Users" u
      SET "phone_verified_at" = NOW()
      WHERE "phone_verified_at" IS NULL
        AND EXISTS (
          SELECT 1 FROM "UserAuthProviders" p
          WHERE p."user_id" = u."id" AND p."phone_verified" = true
        )
    `);

    // DB-level duplicate protection (partial: soft-deleted rows excluded).
    // NULLs are allowed multiple times by Postgres unique indexes.
    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "users_email_unique_active"
      ON "Users" ("email") WHERE "deletedAt" IS NULL
    `);
    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "users_phone_unique_active"
      ON "Users" ("phone") WHERE "deletedAt" IS NULL
    `);

    await queryInterface.addColumn('Otps', 'attempts', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    // session lookups by sid happen on every authenticated request
    await queryInterface.addIndex('AccessTokens', ['sid'], { name: 'access_tokens_sid_idx' });
    await queryInterface.addIndex('AccessTokens', ['user_id', 'revoked_at'], { name: 'access_tokens_user_revoked_idx' });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('AccessTokens', 'access_tokens_user_revoked_idx');
    await queryInterface.removeIndex('AccessTokens', 'access_tokens_sid_idx');
    await queryInterface.removeColumn('Otps', 'attempts');
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "users_phone_unique_active"');
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "users_email_unique_active"');
    await queryInterface.removeColumn('Users', 'token_version');
    await queryInterface.removeColumn('Users', 'phone_verified_at');
    await queryInterface.removeColumn('Users', 'email_verified_at');
  },
};
