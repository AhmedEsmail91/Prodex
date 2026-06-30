'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class QuoteRequest extends Model {
    static associate(models) {
      this.hasMany(models.RequestResponse, {
        foreignKey: 'request_id',
        as: 'responses'
      });
      this.hasMany(models.RequestAttachments, {
        foreignKey: 'request_id',
        as: 'attachments'
      });
      this.belongsTo(models.Product, {
        foreignKey: 'product_id',
        as: 'product'
      });
      this.belongsTo(models.Company, {
        foreignKey: 'company_id',
        as: 'company'
      });
      this.belongsTo(models.Factory, {
        foreignKey: 'factory_id',
        as: 'factory'
      });
    }
  }
  QuoteRequest.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    title: DataTypes.STRING,
    product_id: DataTypes.UUID,
    company_id: DataTypes.UUID,
    factory_id: DataTypes.UUID,
    category_id: DataTypes.UUID,
    quotation_deadline: DataTypes.DATE,
    expected_delivery_date: DataTypes.DATE,
    quantity: DataTypes.INTEGER,
    specifications: DataTypes.TEXT,
    budget: DataTypes.FLOAT,
    status: DataTypes.ENUM('pending', 'viewed', 'in-review', 'approved', 'rejected','closed'),
    archived: DataTypes.BOOLEAN,
    status: DataTypes.STRING
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'QuoteRequest',
  });
  return QuoteRequest;
};