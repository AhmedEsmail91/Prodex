'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class CompanyReviews extends Model {
    static associate(models) {
      this.belongsTo(models.User, {
        foreignKey: 'rater_user_id',
        as: 'rater'
      });
      this.belongsTo(models.Company, {
        foreignKey: 'company_id',
        as: 'company'
      });
    }
  }
  CompanyReviews.init({
    rater_user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'User',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    company_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Company',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    rate: DataTypes.INTEGER,
    message: DataTypes.TEXT,
  }, {
    sequelize,
    paranoid: true,
    timestamps: true,
    modelName: 'CompanyReviews'
  });
  return CompanyReviews;
};