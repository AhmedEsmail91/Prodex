'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Notification extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      this.belongsTo(models.NotificationType, { foreignKey: 'type_id', as: 'type' });
    }
  }
  Notification.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    user_id: DataTypes.UUID,
    type_id: DataTypes.UUID,
    title_en: DataTypes.STRING,
    title_ar: DataTypes.STRING,
    body_en: DataTypes.STRING,
    body_ar: DataTypes.STRING,
    data: DataTypes.JSON, //Optional extra payload (e.g., link to tender or chat)
    is_read: DataTypes.BOOLEAN,
    deletedAt: DataTypes.DATE // For soft deletes
  }, {
    sequelize,
    timestamps: true,
    paranoid: true, // Enable soft deletes
    modelName: 'Notification',
  });
  return Notification;
};