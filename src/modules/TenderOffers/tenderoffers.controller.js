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
  Category,
  TenderAttachments,
  TenderOffers
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");


// TenderOffer ProtoType:
// [
//   "id",
//   "proposed_price",
//   "delivery_time_in_days",
//   "payment_terms",
//   "validity_in_days",
//   "message",
//   "tender_id",
//   "factory_id",
//   "notes"
// ]
const create_tender_offer = catchError(async (req, res, next) => {
  const {
    proposed_price,
    delivery_time_in_days,
    payment_terms,
    validity_in_days,
    message,
    notes
  } = req.body;
  // the routes will be like /tenders/:tender_id/offers via tender.routes.js we will merge the params from the parent route to this route
  const {tender_id}= req.params;
  const {sub, factory_id} = req.auth;
  
  // Validate tender existence
  const existingTender = await Tender.findByPk(tender_id);
  if (!existingTender) {
    return next(new AppError(req.t("TENDER.NOT_FOUND"), 404));
  }
  // check if already the factory has already made an offer for this tender
  const existing_offer = await TenderOffers.findOne({
    where: {
      tender_id,
      factory_id
    }
  });
  if (existing_offer) {
    return next(new AppError(req.t("TENDER_OFFER.ALREADY_EXISTS"), 400));
  }
  // Add your logic here
  const tender_offer_data = {
    proposed_price,
    delivery_time_in_days,
    payment_terms,
    validity_in_days,
    message,
    tender_id,
    factory_id,
    notes
  }
  let t_creation;
  
  try {
    t_creation = await TenderOffers.sequelize.transaction();
    
    const tender = await TenderOffers.create(tender_offer_data, {
      transaction: t_creation
    });
    
    await t_creation.commit();
    return res.status(201).json({
      success: true,
      message:req.t("http-messages:TENDER_OFFER_CREATED"),
      data: tender
    });
  } catch (err) {
    if (t_creation) await t_creation.rollback();
    console.error("Error creating tender offer:", err);
    return next(new AppError( req.t("TENDER_OFFER.CREATION_FAILED") , 500));
  }
});
const get_tender_offers_by_offer_id = catchError(async (req, res, next) => {
  const tender_offer=await TenderOffers.findByPk(req.params.offer_id);
  if(!tender_offer){
    return res.status(404).json({
      message: req.t("TENDER_OFFER.NOT_FOUND")
    });
  }
  return res.status(200).json({
    message: req.t("http-messages:TENDER_OFFER_FETCHED"),
    data: tender_offer
  });
});
const get_tender_offers = catchError(async (req, res, next) => {
  const dQuery=new dataQuery();
  // Add any necessary where conditions based on query parameters
  dQuery.where={tender_id:req.params.tender_id};
  const apiFeatures = new ApiFeatures(TenderOffers, req.query,dQuery)
    .sort()
    .search(['message','proposed_price'])
    .pagination();
  const tender_offers = await apiFeatures.execute();
  if(tender_offers.meta.totalResults === 0){
    return res.status(404).json({
      message: req.t("TENDER_OFFER.NOT_FOUND")
    });
  }
  return res.status(200).json({
    message: req.t("http-messages:TENDER_OFFERS_FETCHED"),
    data: tender_offers
  });
});
const update_tender_offer = catchError(async (req, res, next) => {
  const { offer_id } = req.params;
  const {factory_id}=req.auth;
  let existing_tender_offer = await TenderOffers.findOne({
    where: {
      factory_id,
      id: offer_id
    }
  });
  if (!existing_tender_offer) {
    return next(new AppError( req.t("TENDER_OFFER.NOT_FOUND"), 404));
  }
  const {
    proposed_price,
    delivery_time_in_days,
    payment_terms,
    validity_in_days,
    message,
    notes
  } = req.body;
  
  existing_tender_offer.proposed_price= proposed_price || existing_tender_offer.proposed_price;
  existing_tender_offer.delivery_time_in_days= delivery_time_in_days || existing_tender_offer.delivery_time_in_days;
  existing_tender_offer.payment_terms= payment_terms || existing_tender_offer.payment_terms;
  existing_tender_offer.validity_in_days= validity_in_days || existing_tender_offer.validity_in_days;
  existing_tender_offer.message= message || existing_tender_offer.message;
  existing_tender_offer.notes= notes || existing_tender_offer.notes;
  
  await existing_tender_offer.save();
    return res.status(200).json({
    message: req.t("http-messages:TENDER_OFFER_UPDATED"),
    data: existing_tender_offer
  });
});
const delete_tender_offer = catchError(async (req, res, next) => {
  const { offer_id } = req.params;
  const existing_tender_offer = await TenderOffers.findByPk(offer_id);
  if (!existing_tender_offer) {
    return next(new AppError(req.t("TENDER_OFFER.NOT_FOUND"), 404));
  }
  await existing_tender_offer.destroy();
  return res.status(200).json({
    message: req.t("http-messages:TENDER_OFFER_DELETED")
  });
});
const tender_offer_action=catchError(async (req, res, next) => {
  const {offer_id}=req.params;
  const {status}=req.body; // status can be 'accepted' or 'rejected'
  const tender_offer = await TenderOffers.findByPk(offer_id);
  if (!tender_offer) {
    return next(new AppError(req.t("TENDER_OFFER.NOT_FOUND"), 404));
  }
  tender_offer.status = status;
  await tender_offer.save();
  return res.status(200).json({
    message: req.t(`TENDER_OFFER.STATUS.${status.toUpperCase()}`)
  });
});
module.exports = {
  create_tender_offer,
  get_tender_offers,
  get_tender_offers_by_offer_id,
  update_tender_offer,
  delete_tender_offer,
  tender_offer_action
};