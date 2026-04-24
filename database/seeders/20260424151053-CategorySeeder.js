'use strict';
const {categories}=require("./../../utils/categories-and-subs.js");
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // for the following industries add categroies and subcategories for it pls:
    const categoriesToAdd = categories.map(category => ({
      id: category.id,
      name_en: category.name_en,
      name_ar: category.name_ar,
      description_en: category.description_en,
      description_ar: category.description_ar,
      image_id: category.image_id,
      parent_id: null, // top-level categories have no parent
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
