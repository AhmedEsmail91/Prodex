'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Reviews extends Model {
    static associate(models) {
      this.belongsTo(models.User, { foreignKey: 'rater', as: 'reviewer' });
      this.belongsTo(models.User, { foreignKey: 'rated', as: 'ratedUser' });
    }
  }
  Reviews.init({
    type: DataTypes.ENUM('company', 'factory'),
    rate: DataTypes.INTEGER,
    message: DataTypes.TEXT,
    rated: DataTypes.UUID,
    rater: DataTypes.UUID
  }, {
    sequelize,
    paranoid: true,
    timestamps: true,
    modelName: 'Reviews'
  });
  return Reviews;
};