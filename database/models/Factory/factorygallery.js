'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class FactoryGallery extends Model {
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
  FactoryGallery.init({
    id:{
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,   
    },
    factory_id: DataTypes.UUID,
    file_id: DataTypes.UUID,
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'FactoryGallery',
  });
  return FactoryGallery;
};