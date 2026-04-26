const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  Industry,
  AccessToken,
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
const getAllIndustries = catchError(async (req, res, next) => {
  const dQuery=new dataQuery();
  dQuery.include=[
    {
      model: Industry.sequelize.models.Files,
      as: 'image',
      attributes: ['id', 'name', 'type', 'url']
    }
  ];
  const features = new ApiFeatures(Industry, req.query,dQuery)
    .filtration()
    .sort()
    .pagination();
  const industries = await features.execute();
  res.status(200).json({ message: req.t("http-messages:INDUSTRY_FETCHED"), data: industries });
});
const getSingleIndustry = catchError(async (req, res, next) => {
  const { id } = req.params;
  const industry = await Industry.findOne({
    where: { id },
    include: [
      {
        model: Industry.sequelize.models.Files,
        as: 'image',
        attributes: ['id', 'name', 'type', 'url']
      }
    ]
  });
  if (!industry) {
    return next(new AppError(req.t("http-messages:ERROR.INDUSTRY_NOT_FOUND"), 404));
  }
  res.status(200).json({ message: req.t("http-messages:INDUSTRY_FETCHED"), data: industry });
});
module.exports = {
  getAllIndustries,
  getSingleIndustry
}

