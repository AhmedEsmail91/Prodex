'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Users', {
      id: {
      type: Sequelize.UUID,
      defaultValue: Sequelize.UUIDV4,
      primaryKey: true
      },
      f_name: {
      type: Sequelize.STRING
      },
      l_name: {
      type: Sequelize.STRING
      },
      password: {
      type: Sequelize.STRING
      },
      email: {
      type: Sequelize.STRING
      },
      phone: {
      type: Sequelize.STRING
      },
      profile_pic: {
      type: Sequelize.STRING
      },
      country: {
      type: Sequelize.STRING
      },
      fb_uid: {
      type: Sequelize.STRING
      },
      platform: {
      type: Sequelize.ENUM('web', 'phone')
      },
      last_login: {
      type: Sequelize.DATE
      },
      email_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      phone_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive', 'banned')
      },
      accessTo: {
        type: Sequelize.ARRAY(Sequelize.STRING)
      },
      createdAt: {
      allowNull: false,
      type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      deletedAt: {
        allowNull: true,
        type: Sequelize.DATE
      }
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Users');
  }
};