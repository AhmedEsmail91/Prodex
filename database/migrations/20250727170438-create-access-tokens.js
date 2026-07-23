'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('AccessTokens', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },

      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      role_id:{
        type: Sequelize.UUID,
        allowNull: true ,
        references: {
          model: 'Roles',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      sid: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      hashed_token: {
        type: Sequelize.TEXT,
        allowNull: false,
      },

      device_id: {
        type: Sequelize.STRING,
        allowNull: true,
      },

      platform: {
        type: Sequelize.STRING, // don't use enum
        allowNull: true,
      },

      ip_address: {
        type: Sequelize.STRING,
        allowNull: true,
      },

      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true,
      },

      // THIS IS THE KEY PART FOR SWITCHING
      active_mode: {
        type: Sequelize.ENUM('company', 'factory'),
        allowNull: true,
      },

      active_company_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Companies',
          key: 'id',
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },

      active_factory_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Factories',
          key: 'id',
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },

      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      revoked_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      last_time_used:{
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
      deletedAt:{
        type: Sequelize.DATE,
        allowNull: true
      }
    });

    // session lookups by sid happen on every authenticated request
    await queryInterface.addIndex('AccessTokens', ['sid'], { name: 'access_tokens_sid_idx' });
    await queryInterface.addIndex('AccessTokens', ['user_id', 'revoked_at'], { name: 'access_tokens_user_revoked_idx' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('AccessTokens');
  },
};