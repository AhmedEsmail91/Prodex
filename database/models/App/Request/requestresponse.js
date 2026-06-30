'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class RequestResponse extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      this.hasMany(models.RequestAttachments, {
        foreignKey: 'request_id',
        as: 'attachments'
      });
      this.belongsTo(models.QuoteRequest, {
        foreignKey: 'request_id',
        as: 'request'
      });
      this.belongsTo(models.Factory, {
        foreignKey: 'factory_id',
        as: 'factory'
      });
    }
  }
  RequestResponse.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    request_id: DataTypes.UUID,
    factory_id: DataTypes.UUID,
    proposed_price: DataTypes.DECIMAL(10, 2),
    proposed_delivery_time: DataTypes.STRING,
    message: DataTypes.STRING,
    deletedAt: DataTypes.DATE
  }, {
    sequelize,
    timestamps: true,
    paranoid: true,
    modelName: 'RequestResponse',
  });
  return RequestResponse;
};