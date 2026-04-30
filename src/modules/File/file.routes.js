const express = require("express");
// const authMiddleware = require("../../middlewares/auth");
const { paramIdSchemaVal } = require("./file.validation");
const fileController = require('./file.controller');
const validation = require("../../middlewares/validation.js");
const fileRouter = express.Router();
fileRouter.route('/')
    .get(
        validation(paramIdSchemaVal),
        fileController.getFileByKey // Controller to fetch a single user
    )


module.exports = fileRouter;