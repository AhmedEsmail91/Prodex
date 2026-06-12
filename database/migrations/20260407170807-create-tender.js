'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Tenders', {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4
      },
      company_id: {
        type: Sequelize.UUID,
        references: {
          model: 'Companies',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      title: {
        type: Sequelize.STRING
      },
      description: {
        type: Sequelize.STRING
      },
      category_id: {
        type: Sequelize.UUID,
        references: {
          model: 'Categories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      detailed_requirements: {
        type: Sequelize.TEXT
      },
      quantity: {
        type: Sequelize.INTEGER,
        defaultValue: 1
      },
      budget: {
        type: Sequelize.DECIMAL(10, 2)
      },
      deadline: {
        type: Sequelize.DATE
      },
      e_d_t: {
        type: Sequelize.DATE
      },
      status:{
        type: Sequelize.ENUM('closing-soon', 'closed', 'active','draft'),
        defaultValue: 'active'
      },
      published_at: {
        type: Sequelize.DATE
      },
      republish_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      number_of_bids: { // the number of bids placed on the tender (proposals)
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      views_number: { // the number of views the tender has received
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      industry_id: {
        type: Sequelize.UUID,
        references: {
          model: 'Industries',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      created_by: {
        type: Sequelize.UUID,
        references: {
          model: 'Users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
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
    await queryInterface.dropTable('Tenders');
  }
};