'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class UserProfiles extends Model {
    static associate(models) {
      this.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      this.belongsTo(models.Files, { foreignKey: 'profile_pic_file_id', as: 'profile_pic' });
    }
  }
  UserProfiles.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: 'Users',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    country: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    profile_pic_file_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Files',
        key: 'id',
      },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    },
    chat_preference: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    notifications_preference: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    createdAt: {
      allowNull: false,
      type: DataTypes.DATE,
    },
    updatedAt: {
      allowNull: false,
      type: DataTypes.DATE,
    },
  }, {
    sequelize,
    modelName: 'UserProfiles',
  });
  return UserProfiles;
};