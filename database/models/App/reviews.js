'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Reviews extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      this.belongsTo(models.User, { foreignKey: 'rater', as: 'rater' });
      this.belongsTo(models.User, { foreignKey: 'rated', as: 'rated' });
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
    modelName: 'Reviews',
  });
  return Reviews;
};