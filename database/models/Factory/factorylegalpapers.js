'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class FactoryLegalPapers extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      this.belongsTo(models.Factory, {
        foreignKey: 'factory_id',
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE'
      });
    }
  }
  FactoryLegalPapers.init({
    factory_id: DataTypes.UUID,
    file_id: DataTypes.UUID,
    title: DataTypes.STRING,
  }, {
    sequelize,
    paranoid: true,
    timestamps: true,
    modelName: 'FactoryLegalPapers',
  });
  return FactoryLegalPapers;
};