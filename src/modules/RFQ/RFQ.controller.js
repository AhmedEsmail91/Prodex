const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  AccessToken,
  Products,
  QuoteRequest: RFQ
} = require("../../../database/models/index.js")
// RFQ Prototype
// title,
// product_id,
// company_id,
// factory_id,
// category_id,
// quotation_deadline,
// expected_delivery_date,
// quantity,
// specifications,
// budget,
// status,
// archived,
// status
const AppError = require("../../../utils/errors/AppError.js");
// only the companies that can handle this creation
const create_request = catchError(async (req, res, next) => {
  const {
    title,
    quotation_deadline,
    expected_delivery_date,
    quantity,
    specifications,
    budget
  } = req.body;
  const {
    product_id
  } = req.params;
  const {
    company_id
  } = req.auth;
  const product = await Products.findOne({
    where: {
      id: product_id
    }
  });
  if (!product) return next(new AppError(req.t("PRODUCT.NOT_FOUND"), 404));
  const creation_data = {
    title,
    product_id,
    company_id,
    category_id: product.category_id,
    factory_id: product.factory_id,
    quotation_deadline,
    expected_delivery_date,
    quantity,
    specifications,
    budget
  };
  const rfq = await RFQ.create(creation_data);
  res.status(201).json({
    status: "success",
    data: rfq
  });
});
// access by the factory
const get_product_rfqs = catchError(async (req, res, next) => {
  const {
    factory_id
  } = req.auth;
  const {
    product_id
  } = req.params;
  const dQuery = new dataQuery();
  dQuery.where = {
    factory_id,
    product_id
  }
  const rfqs_features = new ApiFeatures(RFQ, req.query, dQuery)
    .search(['title', 'specifications'])
    .pagination();
  const results = await rfqs_features.execute();
  if (results.meta.totalResults === 0) return next(new AppError(req.t("RFQ.NOT_FOUND"), 404));
  res.status(200).json({
    message: req.t("http-messages:RFQ_FETCHED"),
    data: results
  });
});

const get_rfq = catchError(async (req, res, next) => {
  const {
    rfq_id
  } = req.params;
  const rfq = await RFQ.findOne({
    where: {
      id: rfq_id
    }
  });
  if (!rfq) return next(new AppError(req.t("RFQ.NOT_FOUND"), 404));
  res.status(200).json({
    message: req.t("http-messages:RFQ_FETCHED"),
    rfq
  })
});
const update_request = catchError(async (req, res, next) => {
  const {
    rfq_id
  } = req.params;
  const {
    title,
    specifications,
    quantity,
    budget,
    quotation_deadline,
    expected_delivery_date,
    category_id
  } = req.body;
  const rfq = await RFQ.findOne({ where: { id: rfq_id } });
  if (!rfq) return next(new AppError(req.t("RFQ.NOT_FOUND"), 404));

  // Start with existing values, then overwrite only provided fields
  const updated_data = {
    title: rfq.title,
    specifications: rfq.specifications,
    quantity: rfq.quantity,
    budget: rfq.budget,
    quotation_deadline: rfq.quotation_deadline,
    expected_delivery_date: rfq.expected_delivery_date,
    category_id: rfq.category_id
  };

  if (title !== undefined) updated_data.title = title;
  if (specifications !== undefined) updated_data.specifications = specifications;
  if (quantity !== undefined) updated_data.quantity = quantity;
  if (budget !== undefined) updated_data.budget = budget;
  if (quotation_deadline !== undefined) updated_data.quotation_deadline = quotation_deadline;
  if (expected_delivery_date !== undefined) updated_data.expected_delivery_date = expected_delivery_date;
  if (category_id !== undefined) updated_data.category_id = category_id;

  await rfq.update(updated_data);

  res.status(200).json({
    message: req.t("http-messages:RFQ_UPDATED"),
    data: rfq
  });
});
const delete_request = catchError(async (req, res, next) => {
  const {rfq_id}=req.params;
  const rfq=await RFQ.findOne({where:{id:rfq_id}});
  if(!rfq) return next(new AppError(req.t("RFQ.NOT_FOUND"),404));
  await rfq.destroy();
  res.status(200).json({
    message:req.t("http-messages:RFQ_DELETED"),
    data:null
  });
});

module.exports = {
  create_request,
  get_product_rfqs,
  get_rfq,
  update_request,
  delete_request
};