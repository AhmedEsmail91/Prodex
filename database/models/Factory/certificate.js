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
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    factory_id: DataTypes.UUID,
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