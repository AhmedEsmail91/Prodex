const express = require("express");
// const authMiddleware = require("../../middlewares/auth");
const { param_id_schema_val } = require("./file.validation");
const fileController = require('./file.controller');
const validation = require("../../middlewares/validation.js");
const fileRouter = express.Router();
fileRouter.route('/')
    .get(
        validation(param_id_schema_val),
        fileController.getFileByKey // Controller to fetch a single user
    )


module.exports = fileRouter;