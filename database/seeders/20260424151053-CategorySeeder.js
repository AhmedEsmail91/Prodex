'use strict';
const {categories}=require("./../../utils/categories-and-subs.js");
const {Files}=require("./../../database/models/index.js");
const { v4: UUID } = require('uuid');
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const fileRecord = await Files.create({
      id: UUID(),
      name: 'single-record-name',
      key: 'categories-and-subcategories/images/200.png',
      mime_type: 'image/png',
      size: 12345,
      url: 'https://prodex-s3-dev-bucket.s3.eu-central-1.amazonaws.com/categories-and-subcategories/images/200.png',
      status:"uploaded",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    const fileId = fileRecord.id;
    // for the following industries add categroies and subcategories for it pls:
    const categoriesToAdd = categories.map(category => ({
      id: category.id,
      name_en: category.name_en,
      name_ar: category.name_ar,
      description_en: category.description_en,
      description_ar: category.description_ar,
      image_id: fileId, // Use the inserted file's ID for all categories
      parent_id: category.parent_id || null, // top-level categories have no parent
      industry_id: category.industry_id,
      notes: category.notes,
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    await queryInterface.bulkInsert('Categories', categoriesToAdd);
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Categories', null, {});
  }
};
