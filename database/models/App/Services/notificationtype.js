'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class NotificationType extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      this.hasMany(models.Notification, { foreignKey: 'type_id', as: 'notifications' });
    }
  }
  NotificationType.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name_en: DataTypes.STRING,
    name_ar: DataTypes.STRING,
    description_en: DataTypes.STRING,
    description_ar: DataTypes.STRING,
    notes: DataTypes.STRING,
    deletedAt: DataTypes.DATE // For soft deletes
  }, {
    sequelize,
    timestamps: true,
    paranoid: true, // Enable soft deletes
    modelName: 'NotificationType',
  });
  return NotificationType;
};