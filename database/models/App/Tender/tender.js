'use strict';
const { t } = require('i18next');
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Tender extends Model {
    static associate(models) {
      this.belongsTo(models.Category, {
        foreignKey: 'category_id',
        as: 'category'
      });
      this.belongsTo(models.Industry, {
        foreignKey: 'industry_id',
        as: 'industry',
        through: models.Category
      });
      
      this.hasMany(models.TenderAttachments, {
        foreignKey: 'tender_id',
        as: 'attachments'
      });
      this.belongsTo(models.Company, {
        foreignKey: 'company_id',
        as: 'company'
      });
      this.belongsTo(models.User, {
        foreignKey: 'created_by',
        as: 'creator'
      });
    }
  }
  Tender.init({
    id:{
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    company_id:{
      type: DataTypes.UUID,
      references: {
        model: 'Companies',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    title: {
      type: DataTypes.STRING
    },
    description: {
      type: DataTypes.STRING
    },
    category_id: {
      type: DataTypes.UUID,
      references: {
        model: 'Categories',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    detailed_requirements: {
      type: DataTypes.TEXT
    },
    quantity: {
      type: DataTypes.INTEGER
    },
    budget: {
      type: DataTypes.DECIMAL(10, 2)
    },
    deadline: {
      type: DataTypes.DATE
    },
    status: {
      type: DataTypes.ENUM('closing-soon', 'closed', 'active', 'draft')
    },
    published_at: {
      type: DataTypes.DATE
    },
    number_of_bids: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    views: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    industry_id: {
      type: DataTypes.UUID,
      references: {
        model: 'Industries',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    created_by:{
      type: DataTypes.UUID,
      references: {
        model: 'Users',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    createdAt: {
      allowNull: false,
      type: DataTypes.DATE
    },
    updatedAt: {
      allowNull: false,
      type: DataTypes.DATE
    },
    deletedAt: {
      type: DataTypes.DATE
    }
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'Tender',
    paranoid: true
  });
  return Tender;
};