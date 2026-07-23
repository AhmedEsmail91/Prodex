'use strict';

/**
 * Auth refactor (2/2): factory approval workflow.
 * - adds a 'rejected' state to Factories.status
 * - adds documents_submitted_at / reviewed_at / rejection_reason
 * - gives FactoryLegalPapers real columns (the table was created as an
 *   unedited scaffold with firstName/lastName/email and no factory_id)
 *
 * Backfill: factories that are already 'verified' were approved under the
 * old rules, so they get documents_submitted_at = createdAt and keep working.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_Factories_status" ADD VALUE IF NOT EXISTS 'rejected'`
    );

    await queryInterface.addColumn('Factories', 'documents_submitted_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('Factories', 'reviewed_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('Factories', 'rejection_reason', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
      UPDATE "Factories"
      SET "documents_submitted_at" = "createdAt",
          "reviewed_at" = "updatedAt"
      WHERE "status" = 'verified'
    `);

    // real columns for legal papers (old scaffold columns are left untouched)
    await queryInterface.addColumn('FactoryLegalPapers', 'factory_id', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'Factories', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    });
    await queryInterface.addColumn('FactoryLegalPapers', 'file_id', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'Files', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
    await queryInterface.addColumn('FactoryLegalPapers', 'title', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('FactoryLegalPapers', 'title');
    await queryInterface.removeColumn('FactoryLegalPapers', 'file_id');
    await queryInterface.removeColumn('FactoryLegalPapers', 'factory_id');
    await queryInterface.removeColumn('Factories', 'rejection_reason');
    await queryInterface.removeColumn('Factories', 'reviewed_at');
    await queryInterface.removeColumn('Factories', 'documents_submitted_at');
    // note: removing a value from a Postgres enum is not supported; 'rejected' stays
  },
};
