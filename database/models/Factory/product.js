'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Product extends Model {
    static associate(models) {
    }
  }
  Product.init({
    id: {
      allowNull: false,
      primaryKey: true,
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4
    },
    title_en: {
      type: DataTypes.STRING,
      allowNull: false
    },
    title_ar: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description_en: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    description_ar: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    category_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Categories',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    moq: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    production_capacity: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    lead_time_in_days: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    sequelize,
    paranoid: true,
    timestamps: true,
    modelName: 'Product',
  });
  return Product;
};