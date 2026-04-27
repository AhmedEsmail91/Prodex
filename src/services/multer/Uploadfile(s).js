const multer = require("multer");
const path = require("path");

const fileUpload = (type) => {
  const storage = multer.memoryStorage(); // ✅ no local saving

  const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith(type)) {
      cb(null, true);
    } else {
      cb(new Error(`Only ${type} allowed`), false);
    }
  };

  return multer({ storage, fileFilter });
};

const uploadSingleFile = (fieldName, type = "image") => {
  return fileUpload(type).single(fieldName);
};

const uploadArrayOfFiles = (fieldName, type = "image") => {
  return fileUpload(type).array(fieldName, 30);
};

const uploadFields = (fields, type = "image") => {
  return fileUpload(type).fields(fields);
};

module.exports = {
  uploadSingleFile,
  uploadArrayOfFiles,
  uploadFields,
};