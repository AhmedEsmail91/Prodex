const express = require("express");
// const authMiddleware = require("../../middlewares/auth");
const { param_id_schema_val,request_upload_schema } = require("./file.validation");
const fileController = require('./file.controller');
const validation = require("../../middlewares/validation.js");
const fileRouter = express.Router();
fileRouter.route('/:file_id')
    .get(
        validation(param_id_schema_val),
        fileController.get_file // Controller to fetch a single user
    )

fileRouter.post(
    "/request-upload",
    validation(request_upload_schema),
    fileController.request_upload
);

fileRouter.post(
    "/:file_id/complete",
    validation(param_id_schema_val),
    fileController.complete_upload
);

module.exports = fileRouter;