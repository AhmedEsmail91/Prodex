const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const crypto = require("crypto");
const {
  User,
  AccessTokens,
  Role,
  Permission,
  UserAuthProvider,
  Factory,
  Files,
  FactoryGallery,
  FactoryLegalPapers,
  UserProfiles,
  Industry,
  Certificate,
  sequelize
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
const { sendEmailWithInitialPassword } = require("../../services/emails/sender-config/sendEmail.js");


//TODO: create user, user auth provider, user profile, factory, factory legal papers, factory certificates.

//? Factory Fields Prototype:

// required fields:
// name_en,
// name_ar,
// info_en,
// info_ar,
// user_id,
// address,
// coordinates,
// contact_email,
// contact_phone

// optional fields:
// web_url,

// files:
// gallery,
// logo_file_id,
// banner,

//? attached fields for other entities:
// f_name, l_name--> factory name can be used as f_name and l_name can be empty.
// !IMPORTANT
// user: {f_name, l_name, email=contact_email, phone=contact_phone, role_id=factory_role_id},
// user.auth_provider: {provider="local", provider_uid=user_id, email_verified=true, phone_verified=true},
// user.profile: {country, profile_pic_file_id=logo_file_id, chat_preference, notifications_preference}

// optional-entity:
// factory.certificates: [title, description, attachment=certificates_file_id, releasedAt=date]

const add_factory = catchError(async (req, res, next) => {
  const {
    name_en,
    name_ar,
    info_en,
    info_ar,
    address,
    coordinates,
    contact_email,
    contact_phone,
    industry_id,
    web_url,
    country,
    gallery_file_ids,
    logo_file_id,
    banner_file_id
  } = req.body;
  const file_ids = [
    ...(gallery_file_ids || []),
    logo_file_id,
    banner_file_id,
  ].filter(Boolean);

  const files = await Files.findAll({
    where: { id: file_ids },
  });

  if (files.length !== new Set(file_ids).size) {
    return next(new AppError(req.t("FILE.NOT_FOUND"), 404));
  }
  // ===========================
  // 1) Validation using Joi
  // ===========================
  
  // ===========================
  // 2) Check user phone already exists
  // ===========================
  const found_user = await User.findOne({
    where: { phone: contact_phone },
  });

  if (found_user) {
    return next(new AppError(req.t("USED_ALREADY.PHONE_ALREADY_USED"), 400));
  }

  // ===========================
  // 3) Get Factory Role
  // ===========================
  const role = await Role.findOne({
    where: { name_en: "factory" },
  });

  if (!role) {
    return next(new AppError(req.t("ROLE.NOT_FOUND"), 404));
  }
  // ===========================
  // 5) Transaction
  // ===========================
  const t = await Factory.sequelize.transaction();

  try {
    
    // ---------------------------
    // Create User
    // ---------------------------
    const initial_password = crypto.randomBytes(16).toString("base64url");
    const user = await User.create(
      {
        f_name: name_en,
        l_name: "",
        email: contact_email,
        phone: contact_phone,
        password: initial_password,
        role_id: role.id,
      },
      { transaction: t }
    );

    // ---------------------------
    // Create Auth Provider
    // ---------------------------
    // users must verify email/phone via OTP on first sign-in; pre-verified
    // accounts from an unauthenticated endpoint were a security hole
    await UserAuthProvider.create(
      {
        user_id: user.id,
        provider: "local",
        provider_uid: user.id.toString(),
        email_verified: false,
        phone_verified: false,
      },
      { transaction: t }
    );

    // ---------------------------
    // Create User Profile
    // ---------------------------
    await UserProfiles.create(
      {
        user_id: user.id,
        country,
        profile_pic_file_id: logo_file_id || null,
      },
      { transaction: t }
    );

    // ---------------------------
    // Check Industry Existence
    // ---------------------------
    if (industry_id) {
      const industry = await Industry.findByPk(industry_id);
      if (!industry) {
        await t.rollback();
        return next(new AppError(req.t("INDUSTRY.NOT_FOUND"), 404));
      }
    }
    // ---------------------------
    // Create Factory
    // ---------------------------
    const factory = await Factory.create(
      {
        user_id: user.id,
        name_en,
        name_ar,
        info_en,
        info_ar,
        address,
        coordinates,
        industry_id,
        contact_email,
        contact_phone,
        logo_file_id: logo_file_id || null,
        banner_file_id: banner_file_id || null,
        web_url,
      },
      { transaction: t }
    );

    // ---------------------------
    // Add Gallery Images (belongsToMany)
    // ---------------------------
    if (gallery_file_ids.length) {
      await factory.addGallery_images(gallery_file_ids, { transaction: t });
    }

    // ---------------------------
    // Commit Transaction
    // ---------------------------
    await t.commit();

    // ---------------------------
    // send initial Password Email
    // ---------------------------
    await sendEmailWithInitialPassword(
      user.email,
      `${user.f_name} ${user.l_name}`,
      initial_password,`${process.env.CURRENT_DOMAIN}/auth/sign-in`);
    // ---------------------------
    // Return Response
    // ---------------------------
    return res.status(201).json({
      message: req.t("http-messages:FACTORY_CREATED"),
      data: factory,
    });
    
  } catch (err) {
    await t.rollback();

    console.error("Error adding factory:", err);

    return next(new AppError(req.t("FACTORY.CREATION_FAILED"), 500));
  }
});
const get_factory_by_id=catchError(async (req,res,next)=>{
  const {id} = req.params;
  const factory = await Factory.findByPk(id,{
    include:[
      { model: Files, as: "logo" },
      { model: Files, as: "banner_image" },
      { model: Files, as: "gallery_images" },
      {
        model: Industry,
        as: 'industry',
      },
      {
        model: User,
        as: 'user',
        attributes: ['id', 'f_name', 'l_name', 'email', 'phone'],
        include: [
          {
            model: UserAuthProvider,
            as: 'auth_provider'
          },
          {
            model: UserProfiles,
            as: 'profile',
            include: [
              {
                model: Files,
                as: 'profile_pic'
              }
            ]
          }
        ]
      }
    ]
  });
  if(!factory){
    return next(new AppError(req.t('FACTORY.NOT_FOUND'),404));
  }
  res.status(200).json({
    message: req.t('http-messages:FACTORY_FETCHED'),
    data: factory
  });
});
// GET /api/v1/factories?status=active&page=1&limit=10&sort=-createdAt&search=abc
const get_all_factories=catchError(async (req,res,next)=>{
  const dQuery=new dataQuery();
  const {status}  = req.query||{status:null};
  dQuery.include=[
    { model: Files, as: "logo" },
    { model: Files, as: "banner_image" },
    { model: Files, as: "gallery_images" },
    {
      model: Industry,
      as: 'industry', // alias for industry association
    },
    {
      model: User,
      as: 'user', // alias for user association
      attributes: ['id', 'f_name', 'l_name', 'email', 'phone'],
      include: [
        {
          model: UserAuthProvider,
          as: 'auth_provider' // alias for auth_provider association
        },
        {
          model: UserProfiles,
          as: 'profile', // alias for profile association
          include: [
            {
              model: Files,
              as: 'profile_pic'
            }
          ]
        }
      ]
    }
  ];
  
  status && (dQuery.where = {
    status: status
  });

  const apiFeatures = new ApiFeatures(Factory, req.query, dQuery)
    .filtration()
    .sort()
    .pagination()
    .search(['name_en', 'name_ar','info_en','info_ar','address','contact_email','contact_phone']);
  
  const factories = await apiFeatures.execute();
  if(factories.data.length === 0){
    return next(new AppError(req.t('FACTORY.NO_FACTORIES_FOUND'), 404));
  }
  res.status(200).json({
    message: req.t('http-messages:FACTORIES_FETCHED'),
    data: factories
  });
});
// patching for factory data only, not for user data, user should update his data from profile update route.
const update_factory=catchError(async (req,res,next)=>{
  const {id} = req.params;
  const factory = await Factory.findByPk(id);
  if(!factory){
    return next(new AppError(req.t('FACTORY.NOT_FOUND'),404));
  }
  const updatableFields = [
    'name_en',
    'name_ar',
    'info_en',
    'info_ar', 
    'address', 
    'coordinates', 
    'contact_email', 
    'contact_phone', 
    'industry_id', 
    'web_url'
  ];
  
  const { gallery_file_ids, logo_file_id, banner_file_id } = req.body;
  // check if the provided file IDs exist in the Files table
  const file_ids = [
    ...(gallery_file_ids || []),
    logo_file_id,
    banner_file_id,
  ].filter(Boolean);
  const files = await Files.findAll({
    where: { id: file_ids },
  });
  if (files.length !== new Set(file_ids).size) {
    return next(new AppError(req.t("FILE.NOT_FOUND"), 404));
  }
  if(logo_file_id){
    factory.logo_file_id = logo_file_id;
  }
  if(banner_file_id){
    factory.banner_file_id = banner_file_id;
  }
  if(gallery_file_ids && gallery_file_ids.length){
    await factory.addGallery_images(gallery_file_ids);
  }
  
  updatableFields.forEach(field => {
    if (req.body[field] !== undefined) {
      factory[field] = req.body[field];
    }
  });
  await factory.save();
  res.status(200).json({
    message: req.t('http-messages:FACTORY_UPDATED'),
    data: factory
  });
});
const delete_factory=catchError(async (req,res,next)=>{
  const {id} = req.params;
  const factory = await Factory.findByPk(id);
  if(!factory){
    return next(new AppError(req.t('FACTORY.NOT_FOUND'),404));
  }
  await factory.destroy();
  res.status(200).json({
    message: req.t('http-messages:FACTORY_DELETED'),
    data: factory
  });
});
/**
 * Factory approval workflow — step 1: the owner submits legal documents.
 * Records FactoryLegalPapers rows and stamps documents_submitted_at, which
 * moves the factory into the pending-review state.
 */
const submit_legal_papers = catchError(async (req, res, next) => {
  const { id } = req.params;
  const { papers } = req.body;

  const factory = await Factory.findByPk(id);
  if (!factory) {
    return next(new AppError(req.t('FACTORY.NOT_FOUND'), 404));
  }
  if (factory.user_id !== req.auth.user_id) {
    return next(new AppError(req.t('AUTH.ACCESS_DENIED'), 403));
  }

  const file_ids = papers.map((p) => p.file_id);
  const files = await Files.findAll({ where: { id: file_ids } });
  if (files.length !== new Set(file_ids).size) {
    return next(new AppError(req.t('FILE.NOT_FOUND'), 404));
  }

  await sequelize.transaction(async (t) => {
    await FactoryLegalPapers.bulkCreate(
      papers.map((p) => ({ factory_id: factory.id, file_id: p.file_id, title: p.title || null })),
      { transaction: t }
    );
    await factory.update(
      {
        documents_submitted_at: factory.documents_submitted_at || new Date(),
        // resubmission after rejection re-enters review
        status: factory.status === 'rejected' ? 'pending' : factory.status,
        rejection_reason: factory.status === 'rejected' ? null : factory.rejection_reason,
      },
      { transaction: t }
    );
  });

  return res.status(200).json({
    message: req.t('FACTORY.DOCUMENTS_SUBMITTED'),
    data: { factory_id: factory.id, status: factory.status, documents_submitted_at: factory.documents_submitted_at },
  });
});

/**
 * Factory approval workflow — step 2: admin review.
 * Approving sets status 'verified'; rejecting sets 'rejected' with a reason.
 * Only verified factories can activate the factory role.
 */
const review_factory = catchError(async (req, res, next) => {
  const { id } = req.params;
  const { action, reason } = req.body;

  const factory = await Factory.findByPk(id);
  if (!factory) {
    return next(new AppError(req.t('FACTORY.NOT_FOUND'), 404));
  }
  if (!factory.documents_submitted_at) {
    return next(new AppError(req.t('FACTORY.DOCUMENTS_REQUIRED'), 400));
  }

  await factory.update({
    status: action === 'approve' ? 'verified' : 'rejected',
    reviewed_at: new Date(),
    rejection_reason: action === 'reject' ? reason : null,
  });

  return res.status(200).json({
    message: req.t('FACTORY.REVIEWED'),
    data: { factory_id: factory.id, status: factory.status, reviewed_at: factory.reviewed_at },
  });
});

module.exports = {
  add_factory,
  get_factory_by_id,
  get_all_factories,
  update_factory,
  delete_factory,
  submit_legal_papers,
  review_factory
}