const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  Product,
  Category,
  Files,
  Factory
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
// relations:
// static associate(models) {
//   Product.belongsTo(models.Factory, {
//     foreignKey: 'factory_id',
//     as: 'factory'
//   });
//   Product.belongsTo(models.Category, {
//     foreignKey: 'category_id',
//     as: 'category'
//   });
//   Product.belongsToMany(models.Files, {
//     through: models.ProductAttachments,
//     foreignKey: 'product_id',
//     otherKey: 'file_id',
//     as: 'images'
//   });
// }
const add_product = catchError(async (req, res, next) => {
  const {
    title_en,
    title_ar,
    description_en,
    description_ar,
    category_id,
    moq, // minimum order quantity
    production_capacity,
    lead_time_in_days,
    images_ids
  } = req.body;
  const files= await Files.findAll({
    where: {
      id: images_ids}
  });
  if (files.length !== images_ids.length) {
    return next(new AppError(req.t("FILE.NOT_FOUND"), 404));
  }
  const {sub, factory_id} = req.auth;

  const t=await Product.sequelize.transaction();
  try {
    // handling files (attachments) if they exist in the request
    const product = await Product.create({
      title_en,
      title_ar,
      description_en,
      description_ar,
      category_id,
      moq,
      production_capacity,
      lead_time_in_days,
      factory_id
    }, {
      transaction: t
    });
    const images=await Files.findAll({
      where: {
        id: images_ids
      },
      transaction: t
    });
    if (images.length !== images_ids.length) {
      await t.rollback();
      return next(new AppError(req.t("FILE.NOT_FOUND"), 404));
    }
    await product.setImages(images_ids, {
      transaction: t
    });
    await t.commit();
    res.status(201).json({ message: req.t("http-messages:PRODUCT_CREATED"), data: product });
  } catch (error) {
    await t.rollback();
    throw error;
    res.status(500).json({ message: req.t("PRODUCT.CREATE_FAILED") });

  }
});
const get_products = catchError(async (req, res, next) => {
  const dQuery = new dataQuery();
  const { category_id } = req.params;
  const { factory_id } = req.query;
  factory_id && (dQuery.where = { factory_id });
  category_id && (dQuery.where = { ...dQuery.where, category_id });
  dQuery.include = [
    {
      model: Category,
      as: 'category'
    },
    {
      model: Files,
      as: 'images',
      through: { attributes: [] } // Exclude junction table attributes
    },
    {
      model: Factory,
      as: 'factory'
    }
  ];
  const features = new ApiFeatures(Product, req.query,dQuery)
    .filtration()
    .sort()
    .search(['title_en', 'title_ar','description_en', 'description_ar'])
    .pagination();
  const products = await features.execute();
  if (products.meta.totalResults < 1) {
    return next(new AppError(req.t("http-messages:PRODUCT_NOT_FOUND"), 404));
  }
  res.status(200).json({ message: req.t("http-messages:PRODUCT_FETCHED"), data: products });
})

const get_product_by_id = catchError(async (req, res, next) => {
  const product = await Product.findByPk(req.params.id, {
    include: [
      {
        model: Category,
        as: 'category'
      },
      {
        model: Files,
        as: 'images',
        through: { attributes: [] }
      },
      {
        model: Factory,
        as: 'factory'
      }
    ]
  });
  if (!product) {
    return next(new AppError(req.t("http-messages:PRODUCT_NOT_FOUND"), 404));
  }
  res.status(200).json({ message: req.t("http-messages:PRODUCT_FETCHED"), data: product });
});
const update_product = catchError(async (req, res, next) => {
  const { id } = req.params;
  const {
    title_en,
    title_ar,
    description_en,
    description_ar,
    category_id,
    moq, // minimum order quantity
    production_capacity,
    lead_time_in_days,
    images_ids
  } = req.body;
  const product = await Product.findByPk(id);
  if (!product) {
    return next(new AppError(req.t("http-messages:PRODUCT_NOT_FOUND"), 404));
  }
  const t = await Product.sequelize.transaction();
  try {
    const updateData = {};

    if (title_en !== undefined) updateData.title_en = title_en;
    if (title_ar !== undefined) updateData.title_ar = title_ar;
    if (description_en !== undefined) updateData.description_en = description_en;
    if (description_ar !== undefined) updateData.description_ar = description_ar;
    if (category_id !== undefined) updateData.category_id = category_id;
    if (moq !== undefined) updateData.moq = moq;
    if (production_capacity !== undefined) updateData.production_capacity = production_capacity;
    if (lead_time_in_days !== undefined) updateData.lead_time_in_days = lead_time_in_days;

    await product.update(updateData, { transaction: t });

    if (images_ids !== undefined) {
      await product.setImages(images_ids, { transaction: t });
    }

    await t.commit();
  } catch (error) {
    await t.rollback();
    throw error;
  }
  res.status(200).json({ message: req.t("http-messages:PRODUCT_UPDATED"), data: product });
});
const delete_product = catchError(async (req, res, next) => {
  const { id } = req.params;
  const product = await Product.findByPk(id);
  if (!product) {
    return next(new AppError(req.t("http-messages:PRODUCT_NOT_FOUND"), 404));
  }
  await product.destroy();
  res.status(200).json({ message: req.t("http-messages:PRODUCT_DELETED") });
});
module.exports= {
  add_product,
  get_products,
  get_product_by_id,
  update_product,
  delete_product
};