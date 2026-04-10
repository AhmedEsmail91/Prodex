'use strict';
const bcrypt = require("bcrypt");
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      this.hasMany(models.Otp, {
        foreignKey: 'user_id',
        as: 'otps'
      });
      this.hasMany(models.UserFCMTokens, {
        foreignKey: 'user_id',
        as: 'fcm_tokens'
      });
    }
  }
  User.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    f_name: DataTypes.STRING,
    l_name: DataTypes.STRING,
    password: DataTypes.STRING,
    email: DataTypes.STRING,
    phone: DataTypes.STRING,
    profile_pic: DataTypes.STRING,
    country: DataTypes.STRING,
    fb_uid: DataTypes.STRING,
    login_type: DataTypes.ENUM('firebase', 'locally'),
    platform: DataTypes.ENUM('web','phone'),
    last_login: DataTypes.DATE,
    email_verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    phone_verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    status: DataTypes.ENUM('active', 'inactive', 'banned'),
    accessTo: DataTypes.ARRAY(DataTypes.STRING),
    deletedAt: DataTypes.DATE
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'User',
  }).addHook('beforeCreate', (user, options) => {
    if (user.password) {
      user.password = bcrypt.hashSync(user.password, 10); // Hash the password before saving
    }
  }).addHook('beforeUpdate', (user, options) => {
    if (user.changed('password')) {
      user.password = bcrypt.hashSync(user.password, 10); // Hash the password before updating
    }
  });
  return User;
};

