'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Users', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },

      f_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },

      l_name: {
        type: Sequelize.STRING,
        allowNull: true,
      },

      email: {
        type: Sequelize.STRING,
        allowNull: true
      },

      phone: {
        type: Sequelize.STRING,
        allowNull: true
      },

      password: {
        type: Sequelize.STRING,
        allowNull: true, // null for firebase users
      },
      role_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Roles',
          key: 'id',
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive', 'banned'),
        defaultValue: 'active',
      },

      // user-level verification: the single source of truth across providers
      email_verified_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },

      phone_verified_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },

      // bumped to invalidate every outstanding token of the user
      token_version: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },

      preferred_language: {
        type: Sequelize.STRING,
        defaultValue: 'en',
      },

      last_login_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },

      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },

      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },

      deletedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    // duplicate protection at the DB level; partial so soft-deleted rows
    // don't block reuse, and Postgres allows multiple NULLs
    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX "users_email_unique_active"
      ON "Users" ("email") WHERE "deletedAt" IS NULL
    `);
    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX "users_phone_unique_active"
      ON "Users" ("phone") WHERE "deletedAt" IS NULL
    `);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Users');
  },
};