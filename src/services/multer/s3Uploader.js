const { PutObjectCommand } = require("@aws-sdk/client-s3");
const s3 = require("../../../config/s3"); // your S3Client file
const {Files} = require("../../../database/models"); // Sequelize model for files
const uploadToS3 = async (file, folderPath = "",fileExt="") => {
  if(!fileExt){
    fileExt = file.originalname.split(".").pop();
  }
  const key = `${folderPath}/${Date.now()}-${Math.round(
    Math.random() * 1e9
  )}.${fileExt}`;
    await Files.create({
        name: file.originalname,
        key: key,
        type: file.mimetype
    })
  

  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    })
  );

  return key; // save this in DB
};
const { GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const getFileUrl = async (key) => {
  const command = new GetObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: key,
  });

  return await getSignedUrl(s3, command, {
    expiresIn: 60 * 60, // 1 hour
  });
};

module.exports = {uploadToS3, getFileUrl};