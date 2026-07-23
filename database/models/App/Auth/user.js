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
      this.hasMany(models.Reviews, {
        foreignKey: 'rater_user_id',
        as: 'reviews'
      });
      // Profile (1-1)
      this.hasOne(models.UserProfiles, {
        foreignKey: 'user_id',
        as: 'profile',
        onDelete: 'CASCADE',
      });
      // Companies (1-1)
      this.hasOne(models.Company, {
        foreignKey: 'user_id',
        as: 'company',
        onDelete: 'CASCADE',
      });

      // Factories (1-1) (optional)
      this.hasOne(models.Factory, {
        foreignKey: 'user_id',
        as: 'factory',
        onDelete: 'CASCADE',
      });

      // Access Tokens (sessions)
      this.hasMany(models.AccessTokens, {
        foreignKey: 'user_id',
        as: 'sessions',
        onDelete: 'CASCADE',
      });

      this.belongsTo(models.Role, {
        foreignKey: 'role_id',
        as: 'role'
      });
      
      // a user can hold several provider rows (local + firebase)
      this.hasMany(models.UserAuthProvider, {
        foreignKey: 'user_id',
        as: 'auth_providers'
      });
      // legacy alias kept for existing includes; prefer auth_providers
      this.hasOne(models.UserAuthProvider, {
        foreignKey: 'user_id',
        as: 'auth_provider'
      });
    }
  }
  User.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    f_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    l_name: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: true, // null for firebase users
    },
    role_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'Roles',
        key: 'id'      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'banned'),
      defaultValue: 'active',
    },
    // user-level verification: the single source of truth across providers
    email_verified_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    phone_verified_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    // bumped to invalidate every outstanding token of the user
    token_version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    preferred_language: {
      type: DataTypes.STRING,
      defaultValue: 'en',
    },
    last_login_at: {
      type: DataTypes.DATE,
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
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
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

