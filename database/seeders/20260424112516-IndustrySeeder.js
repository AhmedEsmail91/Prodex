'use strict';
const {v4: UUID} = require('uuid');
const {Files}=require("./../../database/models/index.js");
const {industries}=require("./../../utils/industries.js");
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const fileRecord = await Files.create({
      id: UUID(),
      name: 'single-record-name',
      key: 'industry/image/1777559260048-747406123.png',
      type: 'image/png',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    const fileId = fileRecord.id;
    await queryInterface.bulkInsert('Industries', industries.map((industry)=>{
      return {
        id: industry.id,
        name_en: industry.name_en,
        name_ar: industry.name_ar,
        description_en: industry.description_en,
        description_ar: industry.description_ar,
        image_id: fileId, // Use the inserted file's ID for all industries
        notes: industry.notes,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    }), {}); 
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Industries', null, {});
  }
};
