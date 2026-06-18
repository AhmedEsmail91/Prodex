'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('TenderOffers', {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4
      },
      proposed_price: {
        type: Sequelize.FLOAT,
        allowNull: false
      },
      delivery_time_in_days: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      payment_terms: {
        type: Sequelize.STRING,
        allowNull: false
      },
      validity_in_days: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      message: {
        type: Sequelize.TEXT
      },
      tender_id:{
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Tenders',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      factory_id:{
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Factories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      notes:{
        type: Sequelize.TEXT
      },
      status: {
        type: Sequelize.ENUM('pending', 'accepted', 'rejected'),
        defaultValue: 'pending'
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      deletedAt:{
        type: Sequelize.DATE
      }
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('TenderOffers');
  }
};