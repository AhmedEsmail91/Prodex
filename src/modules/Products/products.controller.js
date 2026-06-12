const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  Users,
  AccessToken,
  Role,
  Products,
  Category,
  Industry,
  Files,
  Permission
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
// Product ProtoType:
// [
//   'title_en',
//   'title_ar',
//   'description_en',
//   'description_ar',
//   'category_id',
//   'moq',
//   'production_capacity',
//   'lead_time_in_days'
// ]
const add_product = catchError(async (req, res, next) => {
  const {
    title_en,
    title_ar,
    description_en,
    description_ar,
    category_id,
    moq,
    production_capacity,
    lead_time_in_days,
    images_ids
  } = req.body;
  const {sub, factory_id} = req.auth;
  // handling files (attachments) if they exist in the request
  if (req.files && req.files.attachments) {
    // Use a single DB transaction and upload/save all attachments in parallel
    const t = await Files.sequelize.transaction();
    try {
      const results = await Promise.all(
      req.files.attachments.map(async (file) => {
        // If an uploadToS3 helper is available use it, otherwise fall back to local file path as key
        let key = file.path;
        const s3Response = await uploadToS3(file, "products/attachments");
        key = s3Response;
        const fileRecord = await Files.create({
          file_name: file.originalname,
          key,
          type: file.mimetype,
        }, { transaction: t });
        return fileRecord;
      }));
      const product = await Products.create({
        title_en,
        title_ar,
        description_en,
        description_ar,
        category_id,
        moq,
        production_capacity,
        lead_time_in_days,
        factory_id
      }, { transaction: t, returning: true });
      await t.commit();
      res.status(201).json({ message: req.t("http-messages:PRODUCT_CREATED"), data: product });
    } catch (error) {
      await t.rollback();
      return next(new AppError(req.t("http-messages:PRODUCT_CREATION_FAILED"), 500));
    }
  } else {
    const product = await Products.create({
      title_en,
      title_ar,
      description_en,
      description_ar,
      category_id,
      moq,
      production_capacity,
      lead_time_in_days,
      factory_id
    });
    res.status(201).json({ message: req.t("http-messages:PRODUCT_CREATED"), data: product });
  }
});
const get_product = catchError(async (req, res, next) => {
  // TODO: implement this function to get a single product by id, and include its attachments in the response
})
const update_product = catchError(async (req, res, next) => {
  // TODO: implement this function to update a product by id, and handle attachments if they are included in the request
});
const delete_product = catchError(async (req, res, next) => {
  // TODO: implement this function to delete a product by id, and also delete its attachments from the database and S3 if they exist
});
module.exports= {
  add_product,
  get_product,
  update_product,
  delete_product
};