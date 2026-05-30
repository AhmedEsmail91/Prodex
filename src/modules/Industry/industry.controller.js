const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  Industry,
  Files,
  AccessToken,
  sequelize,
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
const { uploadToS3 } = require("../../services/multer/s3Uploader.js");

const getAllIndustries = catchError(async (req, res, next) => {
  const dQuery=new dataQuery();
  dQuery.include=[
    {
      model: Files,
      as: 'image'
    }
  ];
  const features = new ApiFeatures(Industry, req.query, dQuery)
    .filtration()
    .sort()
    .search(["name_en", "name_ar"])
    .pagination();
  const industries = await features.execute();
  if(industries.data.length < 1){
    return next(new AppError(req.t("NO_INDUSTRIES_FOUND"), 404));
  }
  res.status(200).json({ message: req.t("http-messages:INDUSTRY_FETCHED"), data: industries });
});
const getSingleIndustry = catchError(async (req, res, next) => {
  const { id } = req.params;
  const industry = await Industry.findOne({
    where: { id },
    include: [
      {
        model: Files,
        as: 'image',
      }
    ]
  });
  if (!industry) {
    return next(new AppError(req.t("INDUSTRY_NOT_FOUND"), 404));
  }
  res.status(200).json({ message: req.t("http-messages:INDUSTRY_FETCHED"), data: industry });
});
const createIndustry = catchError(async (req, res, next) => {
  const { name_en, name_ar, description_en, description_ar } = req.body;
  
  // get the logo if found in the request and save on s3 it to the company logos folder and save the filename to the database
  if (req.files && req.files.image && req.files.image.length > 0) {
    const key=await uploadToS3(req.files.image[0], 'industry/image');
    console.log("Uploaded file to S3 with key:", key);
    const name=req.files.image[0].originalname;
    const { id } = await Files.create({
      name,
      key,
      type: "image"
    },{returning: true});
    req.body.image_id = id;
  }

  const industry = await Industry.create({
    name_en,
    name_ar,
    description_en,
    description_ar,
    image_id: req.body.image_id
  }, { returning: true });
  res.status(201).json({ message: req.t("http-messages:INDUSTRY_CREATED"),data:industry });
});

const updateIndustry = catchError(async (req, res, next) => {
  const { id } = req.params;
  const { name_en, name_ar, description_en, description_ar } = req.body;

  const industry = await Industry.findOne({ where: { id } });
  if (!industry) {
    return next(new AppError(req.t("INDUSTRY_NOT_FOUND"), 404));
  }
  if(req.files && req.files.image && req.files.image.length > 0){
    const key=await uploadToS3(req.files.image[0], 'industry/image');
    console.log("Uploaded file to S3 with key:", key);
    const name=req.files.image[0].originalname;
    const fileRecord = await Files.create({
      name,
      key,
      type: "image"
    },{returning: true});
    req.body.image_id = fileRecord.id;
  }

  await industry.update({
    name_en,
    name_ar,
    description_en,
    description_ar,
    image_id: req?.body?.image_id|| null
  });

  res.status(200).json({ message: req.t("http-messages:INDUSTRY_UPDATED"), data: industry });
});

const deleteIndustry = catchError(async (req, res, next) => {
  const { id } = req.params;
  const industry = await Industry.findOne({ where: { id } });
  if (!industry) {
    return next(new AppError(req.t("INDUSTRY_NOT_FOUND"), 404));
  }
  await industry.destroy();
  res.status(200).json({ message: req.t("http-messages:INDUSTRY_DELETED"), data: industry });
});
module.exports = {
  getAllIndustries,
  getSingleIndustry,
  createIndustry,
  updateIndustry,
  deleteIndustry
}

