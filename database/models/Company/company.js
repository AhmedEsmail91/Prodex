'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Company extends Model {
    static associate(models) {
      this.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      this.belongsTo(models.Plan, { foreignKey: 'plan_id', as: 'plan' });
      this.hasMany(models.AccessTokens, {
        foreignKey: 'active_company_id',
        as: 'active_sessions',
      });
      this.hasMany(models.CompanyReviews, {
        foreignKey: 'company_id',
        as: 'reviews',
        constraints: false
      });
      this.hasMany(models.Files, {
        foreignKey: 'id',
        sourceKey: 'logo_file_id',
        as: 'logo',
        constraints: false
      });
      this.hasMany(models.QuoteRequest, {
        foreignKey: 'company_id',
        as: 'quote_requests',
        constraints: false
      });
      // this.belongsTo(models.User, {
      //   foreignKey: 'user_id',
      //   as: 'user'
      // })
    }
  }
  Company.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: DataTypes.UUID,
    web_url: DataTypes.STRING,
    company_size: DataTypes.STRING,
    industry_id: DataTypes.UUID,
    contact_email: DataTypes.STRING,
    contact_phone: DataTypes.STRING,
    plan_id: DataTypes.UUID,
    logo_file_id: DataTypes.UUID,
    address: DataTypes.STRING,
    coordinates: DataTypes.STRING,
    max_rfq_submissions: DataTypes.INTEGER,
    status: {type: DataTypes.ENUM('pending','verified','suspended'), defaultValue: 'pending'},
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'Company',
  });
  return Company;
};