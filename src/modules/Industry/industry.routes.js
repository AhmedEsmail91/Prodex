const express = require("express");
const validation = require("../../middlewares/validation");
// const authMiddleware = require("../../middlewares/auth");
const industryVal = require("./industry.validation");
const industry_controller = require('./industry.controller');
const {Auth} = require("../../middlewares/auth");
const { uploadSingleFile, uploadArrayOfFiles, uploadFields } = require("../../services/multer/Uploadfile(s).js");
const industry_router = express.Router();
const categoryRouter = require("../Category/category.routes.js");
/**
 * Route: /
 * Description: Create a new industry or get all industries
 * Methods: POST, GET
 */
industry_router.route('/')
    .get(
        industry_controller.getAllIndustries // Controller to fetch all industries
    )
    .post(
        // Auth.Authenticate, // Authenticate the user
        uploadFields([{ name: 'image', maxCount: 1 }]), // Handle logo upload
        validation(industryVal.createIndustrySchemaVal), // Validate request body
        industry_controller.createIndustry // Controller to create a new industry
    );

/**
 * Route: /:id
 * Description: Get, update, or delete an industry by ID
 * Methods: GET, PATCH, DELETE
 */
industry_router.use("/:industry_id/categories", categoryRouter); // Mount category routes under /industry/:id/categories
industry_router.route('/:id')
    .get(
        //authMiddleware.Authenticate, // Authenticate the user
        validation(industryVal.param_id_schema_val), // Validate ID parameter
        industry_controller.getSingleIndustry // Controller to fetch a single industry
    )
    .patch(
        //authMiddleware.Authenticate, // Authenticate the user
        validation(industryVal.updateIndustrySchemaVal), // Validate request body
        industry_controller.updateIndustry // Controller to update industry details
    )
    .delete(
        //authMiddleware.Authenticate, // Authenticate the user
        validation(industryVal.param_id_schema_val), // Validate ID parameter
        industry_controller.deleteIndustry // Controller to delete a industry
    );

module.exports = industry_router;