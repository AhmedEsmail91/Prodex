const { catchError } = require("../../../utils/errors/catchError.js");
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js");
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js");
const { Category, Files } = require("../../../database/models/index.js");
const { uploadToS3, getFileUrl } = require("../../services/multer/s3Uploader.js");
const AppError = require("../../../utils/errors/AppError.js");
// StereoType: Controller 
// id: category.id,
// name_en: category.name_en,
// name_ar: category.name_ar,
// description_en: category.description_en,
// description_ar: category.description_ar,
// image_id: category.image_id,
// parent_id: null, // top-level categories have no parent
// industry_id: category.industry_id,
// notes: category.notes,
// createdAt: new Date(),
// updatedAt: new Date()
// Create Category (or sub-category if parent_id provided)
const add_category_or_subcategory = catchError(async (req, res) => {
  
  const { name_en, name_ar, description_en, description_ar, parent_id, industry_id, image_id } = req.body;
  
  const industryId = industry_id || await Category.findOne({ where: { id: parent_id } })
    .then(parentCategory => parentCategory ? parentCategory.industry_id : null);

  const newCategory = await Category.create({
    name_en,
    name_ar,
    description_en,
    description_ar,
    image_id: req.body.image_id,
    parent_id: parent_id || null,
    industry_id: industryId,
  });
  res.status(201).json({
    status: "success",
    data: {
      category: newCategory
    }
  });
});
const get_all_categories = catchError(async (req, res) => {
  const { industry_id } = req.params;
  console.log("Industry ID from params:", JSON.stringify(req.params));
  const dQuery = new dataQuery()
  dQuery.include=[
    {
      model: Files,
      as: "image",
      attributes: ["name", "key", "type"]
    }
  ]
  industry_id && (dQuery.where = { industry_id });
  const features = new ApiFeatures(Category, req.query,dQuery)
    .filtration()
    .sort()
    .pagination();
  const categories = await features.execute();
  if(categories.data.length === 0){
    return res.status(404).json({
      message: req.t("http-messages:CATEGORIES_NOT_FOUND")
    });
  }
  res.status(200).json({
    message: req.t("http-messages:CATEGORY_FETCHED"),
    data: categories
  });
});
const get_single_category = catchError(async (req, res) => {
  const category = await Category.findByPk(req.params.id, {
    include: [
      {
        model: Files,
        as: "image",
      }
    ]
  });
  if (!category) {
    return res.status(404).json({
      message: req.t("http-messages:CATEGORY_NOT_FOUND")
    });
  }
  res.status(200).json({
    message: req.t("http-messages:CATEGORY_FETCHED"),
    data: category
  });
});

const get_category_subcategories = catchError(async (req, res) => {
  const dQuery = new dataQuery()
  dQuery.include=[
    {
      model: Files,
      as: "image",
      attributes: ["name", "key", "type"]
    }
  ]
  dQuery.where = { parent_id: req.params.id };
  const features = new ApiFeatures(Category, req.query,dQuery)
    .filtration()
    .sort()
    .pagination();
  const subcategories = await features.execute();
  if(subcategories.data.length === 0){
    return res.status(404).json({
      message: req.t("http-messages:SUBCATEGORIES_NOT_FOUND")
    });
  }
  res.status(200).json({
    message: req.t("http-messages:SUBCATEGORIES_FETCHED"),
    data: subcategories
  });
})

const update_category = catchError(async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) {
    return res.status(404).json({
      message: req.t("http-messages:CATEGORY_NOT_FOUND")
    });
  }
  const { name_en, name_ar, description_en, description_ar, parent_id, industry_id,image_id } = req.body;
  category.name_en = name_en || category.name_en;
  category.name_ar = name_ar || category.name_ar;
  category.description_en = description_en || category.description_en;
  category.description_ar = description_ar || category.description_ar;
  category.parent_id = parent_id !== undefined ? parent_id : category.parent_id;
  category.industry_id = industry_id !== undefined ? industry_id : category.industry_id;
  category.image_id = image_id !== undefined ? image_id : category.image_id;
  await category.save();
  res.status(200).json({
    message: req.t("http-messages:CATEGORY_UPDATED"),
    data: category
  });
});

const delete_category = catchError(async (req, res) => {
  const {forced} = req.body;
  const category = await Category.findByPk(req.params.id);
  if (!category) {
    return res.status(404).json({
      message: req.t("http-messages:CATEGORY_NOT_FOUND")
    });
  }
  if(forced){
    await category.destroy({ force: true });
    return res.status(200).json({
      message: req.t("http-messages:CATEGORY_DELETED")
    });
  }
  const sub_categories= await Category.findAll({ where: { parent_id: category.id } });
  if(sub_categories.length > 0){
    return res.status(400).json({
      message: req.t("CATEGORY.DELETE_WITH_SUBCATEGORIES_ERROR")
    });
  }
  const productCount = await category.countProducts();
  if(productCount > 0){
    return res.status(400).json({
      message: req.t("CATEGORY.DELETE_WITH_PRODUCTS_ERROR")
    });
  }
  await category.destroy();
  res.status(200).json({
    message: req.t("http-messages:CATEGORY_DELETED")
  });
});

module.exports = {
  add_category_or_subcategory,
  get_all_categories,
  get_single_category,
  get_category_subcategories,
  update_category,
  delete_category
};