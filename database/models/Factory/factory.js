'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Factory extends Model {
    static associate(models) {
      this.hasMany(models.Reviews, { foreignKey: 'company_id', as: 'reviews' });
      this.hasMany(models.Certificate, { foreignKey: 'factory_id', as: 'certificates' });
      this.hasMany(models.FactoryLegalPapers, { foreignKey: 'factory_id', as: 'legal_papers' });
      this.hasMany(models.AccessTokens, {
        foreignKey: 'active_factory_id',
        as: 'active_sessions',
      });
      // Factory has many Files through FactoryGallery join table
      this.belongsToMany(models.Files, {
        through: models.FactoryGallery,
        foreignKey: 'factory_id',
        otherKey: 'file_id',
        as: 'gallery_images',
      });
      this.belongsTo(models.Files, {
        foreignKey: 'logo_file_id',
        as: 'logo'
      });
      this.belongsTo(models.Files, {
        foreignKey: 'banner_file_id',
        as: 'banner_image'
      });
      this.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
      });
      this.belongsTo(models.Plan, {
        foreignKey: 'plan_id',
        as: 'plan'
      });
      this.belongsTo(models.Industry, {
        foreignKey: 'industry_id',
        as: 'industry'
      });
      this.hasMany(models.QuoteRequest, {
        foreignKey: 'factory_id',
        as: 'quote_requests',
        constraints: false
      });
      this.hasMany(models.RequestResponse, {
        foreignKey: 'factory_id',
        as: 'request_responses',
        constraints: false
      });
    }
  }
  Factory.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name_en: DataTypes.STRING,
    name_ar: DataTypes.STRING,
    info_en: DataTypes.TEXT,
    info_ar: DataTypes.TEXT,
    address: DataTypes.STRING,
    coordinates: DataTypes.STRING,
    contact_email: DataTypes.STRING,
    contact_phone: DataTypes.STRING,
    web_url: DataTypes.STRING,
    logo_file_id: DataTypes.UUID,
    banner_file_id: DataTypes.UUID,
    user_id: DataTypes.UUID,
    industry_id: DataTypes.UUID,
    status: {type: DataTypes.ENUM('pending','verified','suspended','rejected'), defaultValue: 'pending'},
    // approval workflow: docs submitted -> admin review -> verified/rejected
    documents_submitted_at: DataTypes.DATE,
    reviewed_at: DataTypes.DATE,
    rejection_reason: DataTypes.STRING,
    plan_id: DataTypes.UUID,
    deletedAt: DataTypes.DATE
  }, {
    sequelize,
    paranoid: true,
    timestamps: true,
    modelName: 'Factory',
  });
  return Factory;
};