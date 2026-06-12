const {
  catchError
} = require("../../../utils/errors/catchError.js")
const ApiFeatures = require("../../../utils/QueryBuilders/Sequelize_API_Fetchers.js")
const dataQuery = require("../../../utils/QueryBuilders/dataQuery.js")
const {
  Files,
} = require("../../../database/models/index.js")
const AppError = require("../../../utils/errors/AppError.js");
// S3 Client and helpers
const s3Client = require("../../../config/s3");
const { getFileUrl } = require("../../services/multer/s3Uploader.js");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const {PutObjectCommand, HeadObjectCommand} = require("@aws-sdk/client-s3");




const getFileByKey = catchError(async (req, res, next) => {

  const file = await Files.findOne({where: {key: req.body.key}});
  if (!file) {
    return next(new AppError(req.t("FILE.NOT_FOUND"), 404));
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

const request_upload = catchError(async (req, res, next) => {
  const {
    file_name,
    mime_type,
    size,
    folder
  } = req.body;
  const t = await Files.sequelize.transaction();

  try {
    const key =`${folder || "uploads"}/${Date.now()}-${file_name}`;

    const url =`https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    const file = await Files.create({
        name: file_name,
        key,
        mime_type: mime_type,
        size,
        url,
        status: "pending"
      },
      {
        transaction: t
      }
    );

    const command =
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: key,
        ContentType: mime_type
      });

    const upload_url =
      await getSignedUrl(
        s3Client,
        command,
        {
          expiresIn: 300
        }
      );
    await t.commit();
    return res.status(200).json({
      message: req.t(
        "http-messages:UPLOAD_URL_GENERATED"
      ),
      data: {
        file_id: file.id,
        upload_url,
        file_url: url,
        key
      }
    });
  } catch (error) {
    await t.rollback();
    throw error;
  }
});

const complete_upload = catchError(async (req, res, next) => {
    const { file_id } = req.params;

    const file = await Files.findByPk(file_id);

    if (!file) {
      return next(
        new AppError(
          req.t("http-messages:FILE_NOT_FOUND"),
          404
        )
      );
    }

    try {
      // Check if the file exists in S3 to confirm upload completion
      await s3Client.send(
        new HeadObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: file.key
        })
      );
    } catch (error) {
      return next(
        new AppError(
          req.t(
            "http-messages:FILE_UPLOAD_NOT_COMPLETED"
          ),
          400
        )
      );
    }
    // Update file status to "uploaded"
    await file.update({
      status: "uploaded"
    });

    return res.status(200).json({
      message: req.t(
        "http-messages:FILE_UPLOADED"
      ),
      data: file
    });
  }
);

const get_file = catchError(async (req, res, next) => {
    const { file_id } = req.params;

    const file = await Files.findByPk(file_id);

    if (!file) {
      return next(
        new AppError(
          req.t("FILE.NOT_FOUND"),
          404
        )
      );
    }

    return res.status(200).json({
      data: file
    });
  }
);


module.exports = {
  request_upload,
  complete_upload,
  get_file
};
