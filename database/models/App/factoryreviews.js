'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Reviews extends Model {
    static associate(models) {
      this.belongsTo(models.User, { foreignKey: 'rater_user_id', as: 'rater' });
      this.belongsTo(models.Factory, { foreignKey: 'factory_id', as: 'factory' });
    }
  }
  Reviews.init({
    rater_user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'User',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    factory_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Factory',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    rate: DataTypes.INTEGER,
    message: DataTypes.TEXT,
  }, {
    sequelize,
    paranoid: true,
    timestamps: true,
    modelName: 'Reviews'
  });
  return Reviews;
};