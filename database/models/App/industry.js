'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Industry extends Model {
    static associate(models) {
      this.hasMany(models.Category, {
        foreignKey: 'industry_id',
        as: 'categories'
      });
    }
  }
  Industry.init({
    name_en:DataTypes.STRING,
    name_ar:DataTypes.STRING,
    description_en:DataTypes.STRING,
    description_ar:DataTypes.STRING,
    notes:DataTypes.STRING,
    deletedAt:DataTypes.DATE
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'Industry',
  });
  return Industry;
};