const express = require("express");
const validation = require("../../middlewares/validation");
// const authMiddleware = require("../../middlewares/auth");
const industryVal = require("./industry.validation");
const industry_controller = require('./industry.controller');
const {Auth} = require("../../middlewares/auth");
const industry_router = express.Router();

/**
 * Route: /
 * Description: Create a new industry or get all industries
 * Methods: POST, GET
 */
industry_router.route('/')
    .get(
        industry_controller.getAllIndustries // Controller to fetch all industries
    );

/**
 * Route: /:id
 * Description: Get, update, or delete an industry by ID
 * Methods: GET, PUT, DELETE
 */
industry_router.route('/:id')
    .get(
        //authMiddleware.Authenticate, // Authenticate the user
        validation(industryVal.paramIdSchemaVal), // Validate ID parameter
        industry_controller.getSingleIndustry // Controller to fetch a single industry
    )
    // .put(
    //     //authMiddleware.Authenticate, // Authenticate the user
    //     validation(industryVal.updateIndustrySchemaVal), // Validate request body
    //     industry_controller.updateIndustry // Controller to update industry details
    // )
    // .delete(
    //     //authMiddleware.Authenticate, // Authenticate the user
    //     validation(industryVal.paramIdSchemaVal), // Validate ID parameter
    //     industry_controller.deleteIndustry // Controller to delete a industry
    // );

module.exports = industry_router;