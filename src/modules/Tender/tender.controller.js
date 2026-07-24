const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  AccessToken,
  Role,
  Permission,
  Files,
  Tender,
  Factory,
  User,
  UserFCMTokens,
  Company,
  Category,
  TenderAttachments,
  TenderOffers
} = require("../../../database/models/index.js")
const{Op}=require("sequelize");
const FCMService=require("../../services/firebase/notification.service.js");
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
    quantity,
    category_id,
    detailed_requirements,
    deadline,
    e_d_t,
    budget,
    status,
    attachments_ids
  } = req.body;
  if (attachments_ids !== undefined) {
    const files= await Files.findAll({
      where: {
        id: attachments_ids}
    });
    if (files.length !== attachments_ids.length) {
      return next(new AppError(req.t("FILE.NOT_FOUND"), 404));
    }
  }
  const {sub, company_id} = req.auth;
  // handling files (attachments) if they exist in the request
  
  const existingCategory= await Category.findOne({ where: { id: category_id } });
  if (!existingCategory) {
    return next(new AppError( req.t("CATEGORY.NOT_FOUND"), 404));
  }
  
  // Add your logic here
  const tenderData = {
    title,
    created_by: sub,
    industry_id: existingCategory.industry_id,
    company_id,
    description,
    number_of_bids:0,
    views:0,
    quantity,
    category_id,
    detailed_requirements,
    deadline,
    e_d_t,
    budget,
    published_at: status === 'active' ? new Date() : null,
    status
  }
  let t_creation;
  
  try {
    t_creation = await Tender.sequelize.transaction();
    
    const tender = await Tender.create(tenderData,
    {transaction: t_creation},
    {returning: true});

    await TenderAttachments.bulkCreate(
      (attachments_ids || []).map(fileId => ({
        tender_id: tender.id,
        file_id: fileId
      })), { transaction: t_creation }
    );
    
    
    const title_en= process.env.TITLE_EN_NEW_TENDER || "New Tender in Your Industry";
    const body_en= process.env.BODY_EN_NEW_TENDER || "A new tender has been created in your industry. Check it out now!";
    const title_ar= process.env.TITLE_AR_NEW_TENDER || "مناقصة جديدة في صناعتك";
    const body_ar= process.env.BODY_AR_NEW_TENDER || "تم إنشاء مناقصة جديدة في صناعتك. تحقق منها";
    // notify the users who are in the same industry about the new tender.
    const fcm_tokens=await User.findAll({
      include:[
        {
          model:Factory,
          as: 'factory',
          where: { industry_id: existingCategory.industry_id },
          required: true
        },
        {
        model:UserFCMTokens,
        as: 'fcm_tokens',
        where: {
          token: {
            [Op.ne]: null
          }
        },
        required: true,
      }
      ]
    })
    // tokens= fcm_tokens.reduce((acc, user) => {
    //   const tokens = user.fcm_tokens.map(tokenObj => tokenObj.token);
    //   acc.push(...tokens);
    //   return acc;
    // }, []);
    await t_creation.commit();

    // console
    return res.status(201).json({
      success: true,
      message:req.t("http-messages:TENDER_CREATED"),
      data: tender,
    });
  } catch (err) {
    if (t_creation) await t_creation.rollback();
    console.error("Error creating tender or attachments:", err);
    return next(new AppError( req.t("TENDER.CREATION_FAILED") , 500));
  }
});

const get_tenders = catchError(async (req, res, next) => {
  const dQuery=new dataQuery();
  // minimal: combine possible filters into a single where object
  if(req.query.category_id){
    dQuery.where = { category_id: req.query.category_id };
  }
  if(req.query.industry_id){
    dQuery.where = { industry_id: req.query.industry_id };
  }

  dQuery.include=[
    {
      model:Files,
      as: 'files',
      through: { attributes: [] }
    }
  ]
  const apiFeatures = new ApiFeatures(Tender, req.query,dQuery)
    .sort()
    .search(['title', 'description'])
    .pagination();
  const tenders = await apiFeatures.execute();
  if(tenders.meta.totalResults === 0){
    return res.status(404).json({
      message: req.t("TENDER.NOT_FOUND")
    });
  }
  return res.status(200).json({
    message: req.t("http-messages:TENDERS_FETCHED"),
    data: tenders
  });
});

const get_user_tenders = catchError(async (req, res, next) => {
  const dQuery=new dataQuery();
  dQuery.where = { created_by: req.auth.sub };
  dQuery.include=[
    {
      model:Files,
      as: 'files',
      through: { attributes: [] }
    }
  ]
  const apiFeatures = new ApiFeatures(Tender, req.query,dQuery)
    .sort()
    .pagination();
  const results = await apiFeatures.execute();
  if(results.meta.totalResults === 0){
    return res.status(404).json({
      message: req.t("TENDER.NOT_FOUND")
    });
  }
  return res.status(200).json({
    message: req.t("http-messages:TENDERS_FETCHED"),
    data: results
  });
});

const get_tender_by_id = catchError(async (req, res, next) => {
  const { id } = req.params;
  const existingTender = await Tender.findByPk(id, {
    include: [
      {
        model:Files,
        as: 'files',
        through: { attributes: [] }
      }
    ]
  });
  if (!existingTender) {
    return next(new AppError( req.t("TENDER.NOT_FOUND"), 404));
  }
  return res.status(200).json({
    message: req.t("http-messages:TENDER_FETCHED"),
    data: existingTender
  });
});


const update_tender = catchError(async (req, res, next) => {
  const { id } = req.params;
  let existing_tender = await Tender.findByPk(id);
  if (!existing_tender) {
    return next(new AppError( req.t("TENDER.NOT_FOUND"), 404));
  }
  const {
    title,
    description,
    quantity,
    category_id,
    detailed_requirements,
    deadline,
    e_d_t,
    budget,
    status,
    attachments_ids
  } = req.body;
  if(attachments_ids !== undefined) {
    const files= await Files.findAll({
      where: {
        id: attachments_ids}
    });
    if (files.length !== attachments_ids.length) {
      return next(new AppError(req.t("FILE.NOT_FOUND"), 404));
    }
  }
  if(category_id){
    const existingCategory= await Category.findOne({ where: { id: category_id } });
    if (!existingCategory) {
      return next(new AppError( req.t("CATEGORY.NOT_FOUND"), 404));
    }
    existing_tender.industry_id = existingCategory.industry_id;
    existing_tender.category_id = existingCategory.id;
  }
  existing_tender.title= title || existing_tender.title;
  existing_tender.description= description || existing_tender.description;
  existing_tender.quantity= quantity !== undefined ? quantity : existing_tender.quantity;
  existing_tender.detailed_requirements= detailed_requirements || existing_tender.detailed_requirements;
  existing_tender.deadline= deadline || existing_tender.deadline;
  existing_tender.e_d_t= e_d_t || existing_tender.e_d_t;
  existing_tender.budget= budget !== undefined ? budget : existing_tender.budget;
  existing_tender.status= status || existing_tender.status;
  if (attachments_ids !== undefined) {
    // If attachments_ids are provided, replace existing attachments with the new ones
    await TenderAttachments.destroy({ where: { tender_id: existing_tender.id } });

    if (Array.isArray(attachments_ids) && attachments_ids.length > 0) {
      await TenderAttachments.bulkCreate(
        attachments_ids.map((fileId) => ({
          tender_id: existing_tender.id,
          file_id: fileId
        }))
      );
    }
  }
  await existing_tender.save();
    return res.status(200).json({
    message: req.t("http-messages:TENDER_UPDATED"),
    data: existing_tender
  });
});
const delete_tender = catchError(async (req, res, next) => {
  const { id } = req.params;
  const existing_tender = await Tender.findByPk(id, {
    include: [
      {
        model: TenderOffers,
        as: 'offers'
      }
    ]
  });
  if (!existing_tender) {
    return next(new AppError(req.t("TENDER.NOT_FOUND"), 404));
  }
  if (!req.body.forced) {
    if (existing_tender.status === 'active' || existing_tender.number_of_bids > 0 || existing_tender.rfqs.length > 0) {
      return next(new AppError(req.t("TENDER.DELETE_FORBIDDEN"), 400));
    }
  }
  await existing_tender.destroy();
  return res.status(200).json({
    message: req.t("http-messages:TENDER_DELETED")
  });
});
module.exports = {
  create_tender,
  get_tenders,
  get_user_tenders,
  get_tender_by_id,
  update_tender,
  delete_tender
};