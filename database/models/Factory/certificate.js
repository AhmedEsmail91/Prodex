'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Certificate extends Model {
    static associate(models) {
    }
  }
  Certificate.init({
    title: DataTypes.STRING,
    description: DataTypes.STRING,
    attachment: DataTypes.UUID,
    releasedAt: DataTypes.DATE
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'Certificate',
  });
  return Certificate;
};