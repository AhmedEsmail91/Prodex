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
      this.hasMany(models.QuoteRequest, {
        foreignKey: 'tender_id',
        as: 'rfqs'
      });
      this.belongsToMany(models.Files, {
        through: models.TenderAttachments,
        foreignKey: 'tender_id',
        otherKey: 'file_id',
        as: 'files'
      });
      this.belongsTo(models.Company, {
        foreignKey: 'company_id',
        as: 'company'
      });
      this.belongsTo(models.User, {
        foreignKey: 'created_by',
        as: 'creator'
      });
      this.hasMany(models.TenderOffers, {
        foreignKey: 'tender_id',
        as: 'offers'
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
    e_d_t: {
      type: DataTypes.DATE
    },
    status: {
      type: DataTypes.ENUM('closing-soon', 'closed', 'active', 'draft')
    },
    published_at: {
      type: DataTypes.DATE
    },
    republish_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    number_of_bids: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    views_number: {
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
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'Tender'
  });
  return Tender;
};