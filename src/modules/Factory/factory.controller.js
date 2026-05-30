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
  UserProfiles,
  Industry,
  Certificate,
  sequelize
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
const { sendEmailWithInitialPassword } = require("../../services/emails/sender-config/sendEmail.js");
const { uploadToS3, getFileUrl } = require("../../services/multer/s3Uploader.js");

// helper function to handle file uploads and create file records in DB for Factory.
const handleFactoryFiles = async (files, t) => {
  const galleryFiles = files?.gallery || [];
  const logoFiles = files?.logo || [];
  const bannerFiles = files?.banner || [];
  let gallery_file_ids = [];
  let logo_file_record = null;
  let banner_file_record = null;
  // Upload Gallery Files
  if (galleryFiles.length) {
    for (const file of galleryFiles) {
      const file_key = await uploadToS3(file, "/factories/s/gallery");

      const fileRecord = await Files.create(
        {
          name: file.originalname,
          key: file_key,
          type: file.mimetype,
        },
        { transaction: t }
      );
      gallery_file_ids.push(fileRecord.id);
    }
  }

  // Upload Logo File
  if (logoFiles.length) {
    const logoFile = logoFiles[0];
    const logo_file_key = await uploadToS3(logoFile, "/factories/s/logo");
    logo_file_record = await Files.create(
      {
        name: logoFile.originalname,
        key: logo_file_key,
        type: logoFile.mimetype,
      },
      { transaction: t }
    );
  }

  // Upload Banner File
  if (bannerFiles.length) {
    const bannerFile = bannerFiles[0];
    const banner_file_key = await uploadToS3(bannerFile, "/factories/s/banner");
    banner_file_record = await Files.create(
      {
        name: bannerFile.originalname,
        key: banner_file_key,
        type: bannerFile.mimetype,
      },
      { transaction: t }
    );
  }

  return { gallery_file_ids, logo_file_record, banner_file_record };
};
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
  } = req.body;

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

  // // ===========================
  // // 4) Prepare files
  // // ===========================
  // const galleryFiles = req.files?.gallery || [];
  // const logoFiles = req.files?.logo || [];
  // const bannerFiles = req.files?.banner || [];

  // // only accept single file for logo/banner
  // const logoFile = logoFiles.length ? logoFiles[0] : null;
  // const bannerFile = bannerFiles.length ? bannerFiles[0] : null;

  // ===========================
  // 5) Transaction
  // ===========================
  const t = await Factory.sequelize.transaction();

  try {
    const { gallery_file_ids, logo_file_record, banner_file_record } = await handleFactoryFiles(req.files, t);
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
    await UserAuthProvider.create(
      {
        user_id: user.id,
        provider: "local",
        provider_uid: user.id.toString(),
        email_verified: true,
        phone_verified: true,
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
        profile_pic_file_id: logo_file_record ? logo_file_record.id : null,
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
        logo_file_id: logo_file_record ? logo_file_record.id : null,
        banner_file_id: banner_file_record ? banner_file_record.id : null,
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
  const updatableFields = ['name_en', 'name_ar', 'info_en', 'info_ar', 'address', 'coordinates', 'contact_email', 'contact_phone', 'industry_id', 'web_url'];
  if(req.files){
    const { gallery_file_ids, logo_file_record, banner_file_record } = await handleFactoryFiles(req.files);
    if(logo_file_record){
      factory.logo_file_id = logo_file_record.id;
    }
    if(banner_file_record){
      factory.banner_file_id = banner_file_record.id;
    }
    if(gallery_file_ids.length){
      await factory.addGallery_images(gallery_file_ids);
    }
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
module.exports = {
  add_factory,
  get_factory_by_id,
  get_all_factories,
  update_factory,
  delete_factory
}