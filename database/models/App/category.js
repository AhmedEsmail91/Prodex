'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Category extends Model {
    static associate(models) {
      this.belongsTo(models.Industry, {
        foreignKey: 'industry_id',
        as: 'industry'
      });
      this.hasMany(models.Category, {
        foreignKey: 'parent_id',
        as: 'subcategories'
      });
      this.belongsTo(models.Files, {
      foreignKey: 'image_id',
      as: 'image'
    });
    }
  }
  Category.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name_en:DataTypes.STRING,
    name_ar:DataTypes.STRING,
    description_en:DataTypes.STRING,
    description_ar:DataTypes.STRING,
    image_id:DataTypes.UUID,
    parent_id:DataTypes.UUID,
    industry_id:DataTypes.UUID,
    notes:DataTypes.STRING,
    deletedAt:DataTypes.DATE
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'Category',
  });
  return Category;
};