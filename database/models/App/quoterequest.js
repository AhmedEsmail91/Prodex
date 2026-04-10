'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class QuoteRequest extends Model {
    static associate(models) {
    }
  }
  QuoteRequest.init({
    firstName: DataTypes.STRING,
    lastName: DataTypes.STRING,
    email: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'QuoteRequest',
  });
  return QuoteRequest;
};