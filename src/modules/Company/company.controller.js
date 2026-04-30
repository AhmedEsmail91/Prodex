const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  User,
  AccessToken,
  UserProfiles,
  Company,
  CompanyReviews,
  UserAuthProvider,
  Role,
  Op,
  Files,
  Permission
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
const crypto = require("crypto");
const { send } = require("process");
const { sendEmailWithInitialPassword } = require("../../services/emails/sender-config/sendEmail.js");
const { uploadToS3, getFileUrl } = require("../../services/multer/s3Uploader.js");
const companyRouter = require("./company.routes.js");

// Add Company
const addCompany = catchError(async (req, res, next) => {
  const {
    f_name,
    l_name,
    email,
    phone,
    password,
    role,
    industry_id,
    company_size,
    country,
    coordinates
  } = req.body;
  const existed_user = await User.findOne({
    where: {
      email
    }
  });
  if (existed_user) {
    return next(new AppError(req.t("USER.ALREADY_EXISTS"), 400));
  }
  const existedCompany = await Company.findOne({
    where: {
      contact_email: email
    }
  });
  if (existedCompany) {
    return next(new AppError(req.t("COMPANY.EMAIL_ALREADY_EXISTS"), 400));
  }
  // get the role_id based on the provided role name
  const role_data = await Role.findOne({
    where: {
      name_en: role
    }
  });
  if (role_data === null) {
    return next(new AppError(req.t("ROLE.NOT_FOUND"), 404));
  }
  const role_id = role_data.id;
  // create the user based on the role and the provided data and setting the email_verified and the phone_verified to false by default
  const initial_password = crypto.randomBytes(16).toString("base64url"); 
  const new_user = await User.create({
    f_name,
    l_name,
    email,
    phone,
    password: initial_password,
    role_id,
    image: req.file ? req.file.filename : null,
    status: "inactive",
  });

  // get the logo if found in the request and save on s3 it to the company logos folder and save the filename to the database
  if (req.file) {
    const key=await uploadToS3(req.file, 'company/logos');
    console.log("Uploaded file to S3 with key:", key);
    const name=req.file.originalname;
    const { id } = await Files.create({
      name,
      key,
      type: "image"
    },{returning: true});
    logo_file_id = id;
  }
  const user_profile = await UserProfiles.create({
    user_id: new_user.id,
    country,
    chat_preferences: {},
    notifications_preferences: {}
  });
  
  await new_user.update({ password: initial_password });
  const auth_data = await UserAuthProvider.create({
    user_id: new_user.id,
    provider: "local",
    provider_uid: new_user.id,
    email_verified: true,
    phone_verified: true
  });
  const new_company = await Company.create({
    user_id: new_user.id,
    industry_id,
    company_size,
    contact_email: new_user.email,
    contact_phone: new_user.phone,
    coordinates,
    logo_file_id: req.file ? logo_file_id : null
  });
  sendEmailWithInitialPassword(new_user.email, 
    `${new_user.f_name} ${new_user.l_name}`, 
    initial_password, 
    `${process.env.CURRENT_DOMAIN}/auth/sign-in`)
  
  res.status(201).json({
    message: req.t("http-messages:COMPANY_CREATED"),
    company: {new_user, new_company}
  });
});

// Get All Companies with filters (paginated, sortable, etc.)
const getAllCompanies = catchError(async (req, res, next) => {
  const dQuery = new dataQuery();

  dQuery.include = [
    {
      model: CompanyReviews,
      as: "reviews",
      required: false,
      include: [
        {
          model: User,
          as: "rater",
          attributes: ["id", "f_name", "l_name"]
        }
      ]
    },
    {
      model: Files,
      as: "logo",
      // required: false
    }
  ];
    
  const features = new ApiFeatures(Company, req.query, dQuery)
    .search()
    .sort()
    .fields()
    .pagination();

  let { data, meta } = await features.execute();
  if (data.length < 1) {
    return res.status(404).json({
      message: "No companies found",
      data: [],
      meta,
    });
  }

  res.status(200).json({
    message: "success",
    data,
    meta,
  });
});
// Get Single User
const getSingleUser = catchError(async (req, res) => {
  const User = await userModel.findByPk(req.params.id);
  if (!User) {
    return next(new AppError("User not found", 404));
  }
  res.status(200).json({
    message: "success",
    User
  });
});

// Update User
const updateUser = catchError(async (req, res, next) => {
  if (req.file) {
    req.body.image = req.file.filename;
  }

  const [updatedCount, [updatedUser]] = await userModel.update(req.body, {
    where: {
      id: req.params.id
    },
    returning: true,
  });

  if (updatedCount === 0) {
    return next(new AppError("User not found", 404));
  }

  res.status(200).json({
    message: "success",
    User: updatedUser
  });
});

// Delete User
const deleteUser = catchError(async (req, res, next) => {
  const deletedUser = await userModel.destroy({
    where: {
      id: req.params.id
    }
  });
  const tokens = await AccessToken.findOne({
    where: {
      user_id: req.params.id
    }
  });
  if (tokens) {
    await tokens.destroy();
  }
  if (!deletedUser) {
    return next(new AppError("User not found", 404));
  }
  res.status(200).json({
    message: "success",
    User: deletedUser
  });
});

module.exports = {
  addCompany,
  getAllCompanies,
  getSingleUser,
  updateUser,
  deleteUser,
};