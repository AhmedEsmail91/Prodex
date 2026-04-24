'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Tender extends Model {
    static associate(models) {
    }
  }
  Tender.init({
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
    attachment_array: {
      type: DataTypes.ARRAY(DataTypes.UUID)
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