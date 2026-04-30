'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Industry extends Model {
    static associate(models) {
      this.hasMany(models.Category, {
        foreignKey: 'industry_id',
        as: 'categories'
      });
      this.belongsTo(models.Files, {
        foreignKey: 'image_id',
        as: 'image'
      });
    }
  }
  Industry.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name_en:DataTypes.STRING,
    name_ar:DataTypes.STRING,
    description_en:DataTypes.STRING,
    description_ar:DataTypes.STRING,
    image_id: {
      type: DataTypes.UUID,
      references: {
        model: 'Files',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    notes:DataTypes.STRING,
    deletedAt:DataTypes.DATE
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'Industry',
  });
  return Industry;
};