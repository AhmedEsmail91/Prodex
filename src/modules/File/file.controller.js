const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  User: userModel,
  AccessToken,
  Role,
  Files,
  Permission
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
const { getFileUrl } = require("../../services/multer/s3Uploader.js");


const getFileByKey = catchError(async (req, res, next) => {

  const file = await Files.findOne({where: {key: req.body.key}});
  if (!file) {
    return next(new AppError("File not found", 404));
  }
  const url = await getFileUrl(file.key);
  if(!url){
    res.status(500).json({
      message: req.t("FILE.FETCH_ERROR")
    });
    return next(new AppError(req.t("FILE.FETCH_ERROR"), 500));
  }
  res.status(200).json({
    message: req.t("http-messages:FILE_FETCHED"),
    url
  });
});
module.exports = {
  getFileByKey
};
