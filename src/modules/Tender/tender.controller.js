const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  User: userModel,
  AccessToken,
  Role,
  Permission
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
// Tender ProtoType:
// [
//   "title",
//   "description",
//   "category_id",
//   "detailed_requirements",
//   "quantity",
//   "budget",
//   "deadline",
//   "status",
//   "published_at",
//   "number_of_bids",
//   "views",
//   "industry_id",
//   "attachment_array"
// ]
const create_tender = catchError(async (req, res, next) => {
  const {
    title,
    description,
    category_id,
    detailed_requirements,
    quantity,
    budget,
    deadline,
    status,
    published_at,
    number_of_bids,
    views,
    industry_id,
    attachment_array
  } = req.body;
  // Add your logic here
});

module.exports = {
};