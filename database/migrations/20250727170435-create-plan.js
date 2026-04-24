'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Plans', {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4
      },
      name_en: {
        allowNull: false,
        type: Sequelize.STRING
      },
      name_ar: {
        allowNull: false,
        type: Sequelize.STRING
      },
      description_en: {
        type: Sequelize.STRING
      },
      description_ar: {
        type: Sequelize.STRING
      },
      type: {
        type: Sequelize.ENUM('monthly', 'yearly')
      },
      availability_type: {
        type: Sequelize.ENUM('company', 'factory')
      },
      price:{
        type: Sequelize.FLOAT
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
    await queryInterface.dropTable('Plans');
  }
};