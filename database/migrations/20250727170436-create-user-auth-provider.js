'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('UserAuthProviders', {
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

      provider: {
        type: Sequelize.ENUM('local', 'firebase'),
        allowNull: false,
      },
      firebase_provider:{
        type: Sequelize.STRING,
        allowNull: true,
      },
      provider_uid: {
        type: Sequelize.STRING,
        allowNull: false,
      },

      email_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },

      phone_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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
        type: Sequelize.DATE
      }
    });

    // prevent duplicates
    await queryInterface.addConstraint('UserAuthProviders', {
      fields: ['provider', 'provider_uid'],
      type: 'unique',
      name: 'unique_provider_uid',
    });

    await queryInterface.addConstraint('UserAuthProviders', {
      fields: ['user_id', 'provider'],
      type: 'unique',
      name: 'unique_user_provider',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('UserAuthProviders');
  },
};