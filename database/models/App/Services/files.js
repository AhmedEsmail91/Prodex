'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Files extends Model {
    static associate(models) {
    }
  }
  Files.init({
    name: DataTypes.STRING,
    url: DataTypes.STRING,
    type: DataTypes.STRING,
    deletedAt: DataTypes.DATE 
  }, {
    sequelize,
    timestamps: true,
    paranoid: true, // Enable soft deletes
    modelName: 'Files',
  });
  return Files;
};