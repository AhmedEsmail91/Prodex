'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Plan extends Model {
    static associate(models) {
      this.hasMany(models.Factory, { foreignKey: 'plan_id', as: 'factories' });
      this.hasMany(models.Company, { foreignKey: 'plan_id', as: 'companies' });
    }
  }
  Plan.init({
    name_en: DataTypes.STRING,
    name_ar: DataTypes.STRING,
    description_en: DataTypes.STRING,
    description_ar: DataTypes.STRING,
    type: DataTypes.ENUM('monthly', 'yearly'),
    availability_type: DataTypes.ENUM('company', 'factory'),
    price: DataTypes.FLOAT
  }, {
    sequelize,
    timestamps: true,
    paranoid: true, // Enable soft deletes
    modelName: 'Plan',
  });
  return Plan;
};