'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class AccessTokens extends Model {
    static associate(models) {
      this.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      this.hasMany(models.UserFCMTokens, { foreignKey: 'access_token_id', as: 'fcm_tokens' });
    }
  }
  AccessTokens.init({
    id: {
      allowNull: false,
      primaryKey: true,
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE'
    },
    access_token_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'AccessTokens',
        key: 'id'
      },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE'
    },
    // token is the actual FCM token sent by the client app
    token: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true
    },
    platform: {
      type: DataTypes.STRING
    },
    device_info: {
      allowNull: true,
      type: DataTypes.JSONB
    },
    last_used_at: {
      type: DataTypes.DATE
    },
    deletedAt: {
      type: DataTypes.DATE
    },
    createdAt: {
      allowNull: false,
      type: DataTypes.DATE
    },
    updatedAt: {
      allowNull: false,
      type: DataTypes.DATE
    }
  }, {
    sequelize,
    modelName: 'AccessTokens',
  });
  return AccessTokens;
};