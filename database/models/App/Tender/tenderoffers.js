'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class TenderOffers extends Model {
    static associate(models) {
      this.belongsTo(models.Tender, {
        foreignKey: 'tender_id',
        as: 'tender'
      });
      this.belongsTo(models.Factory, {
        foreignKey: 'factory_id',
        as: 'factory'
      });
    }
  }
  TenderOffers.init({
    id:{
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    proposed_price: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    delivery_time_in_days: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    payment_terms: {
      type: DataTypes.STRING,
      allowNull: false
    },
    validity_in_days: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    message: {
      type: DataTypes.TEXT
    },
    tender_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Tenders',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    factory_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Factories',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
    status:{
      type: DataTypes.ENUM('pending', 'accepted', 'rejected'),
    },
    notes: {
      type: DataTypes.TEXT
    }
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'TenderOffers',
  });
  return TenderOffers;
};