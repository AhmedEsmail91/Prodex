'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class TenderAttachments extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
        this.belongsTo(models.Tender, {
          foreignKey: 'tender_id',
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE'
        });
        this.belongsTo(models.Files, {
          foreignKey: 'file_id',
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE'
        });
    }
  }
  TenderAttachments.init({
    id:{
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tender_id: DataTypes.UUID,
    file_id: DataTypes.UUID,
    note: DataTypes.STRING
  }, {
    sequelize,
    timestamps: true,
    modelName: 'TenderAttachments',
  });
  return TenderAttachments;
};