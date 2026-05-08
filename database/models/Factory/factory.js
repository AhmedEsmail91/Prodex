'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Factory extends Model {
    static associate(models) {
      this.hasMany(models.Reviews, { foreignKey: 'company_id', as: 'reviews' });
      this.hasMany(models.Certificate, { foreignKey: 'factory_id', as: 'certificates' });
      this.hasMany(models.AccessTokens, {
        foreignKey: 'active_factory_id',
        as: 'active_sessions',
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
    info_en: DataTypes.JSONB,
    info_ar: DataTypes.JSONB,
    address: DataTypes.STRING,
    coordinates: DataTypes.STRING,
    contact_email: DataTypes.STRING,
    contact_phone: DataTypes.STRING,
    gallery: DataTypes.ARRAY(DataTypes.STRING), // some images for the factory that shows in the factory details page
    web_url: DataTypes.STRING,
    logo_file_id: DataTypes.UUID,
    banner: DataTypes.UUID,
    user_id: DataTypes.UUID,
    status: {type: DataTypes.ENUM('pending','verified','suspended'), defaultValue: 'pending'},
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