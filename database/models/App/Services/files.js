'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Files extends Model {
    static associate(models) {
      this.belongsToMany(models.Tender, {
        through: models.TenderAttachments,
        foreignKey: 'file_id',
        otherKey: 'tender_id',
        as: 'tenders'
      });
      this.belongsToMany(models.Product, {
        through: models.ProductAttachments,
        as: "products",
        foreignKey: "file_id",
        otherKey: "product_id"
      });
    }
  }
  Files.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: DataTypes.STRING,
    key: DataTypes.STRING,
    url: DataTypes.TEXT,
    mime_type: DataTypes.STRING,
    size: DataTypes.INTEGER,
    status:DataTypes.ENUM('pending', 'uploaded', 'failed'),
    deletedAt: DataTypes.DATE 
  }, {
    sequelize,
    timestamps: true,
    paranoid: true, // Enable soft deletes
    modelName: 'Files',
  });
  return Files;
};