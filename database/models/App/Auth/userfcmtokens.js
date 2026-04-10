'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class UserFCMTokens extends Model {
    static associate(models) {
      this.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    }
  }
  UserFCMTokens.init({
    user_id: DataTypes.UUID,
    token: DataTypes.TEXT,
    platform: DataTypes.STRING,
    device_info: DataTypes.JSONB,
    last_used_at: DataTypes.DATE,
    deletedAt: DataTypes.DATE
  }, {
    timestamps: true,
    paranoid: true,
    sequelize,
    modelName: 'UserFCMTokens',
  });
  return UserFCMTokens;
};