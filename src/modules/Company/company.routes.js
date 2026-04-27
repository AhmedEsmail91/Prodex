const express = require("express");
const validation = require("../../middlewares/validation");
const {Auth} = require("../../middlewares/auth");

const companyController = require('./company.controller');
const companyVal = require('./company.validation');
const { uploadSingleFile } = require("../../services/multer/Uploadfile(s).js");

const companyRouter = express.Router();

/**
 * Route: /
 * Description: Create a new company or get all companies
 * Methods: POST, GET
 */
companyRouter.route('/')
    .post(
        Auth.Authenticate, // Authenticate the user
        uploadSingleFile('logo', 'company/logos', 'image'), // Handle logo upload
        validation(companyVal.createCompanySchemaVal), // Validate request body
        companyController.addCompany // Controller to handle company creation
    )
    .get(
        Auth.Authenticate, // Authenticate the user
        companyController.getAllCompanies // Controller to fetch all companies
    );

/**
 * Route: /:id
 * Description: Get, update, or delete a company by ID
 * Methods: GET, PUT, DELETE
 */
// companyRouter.route('/:id')
//     .get(
//         //Auth.Authenticate, // Authenticate the user
//         validation(companyVal.paramIdSchemaVal), // Validate ID parameter
//         companyController.getSingleCompany // Controller to fetch a single company
//     )
//     .put(
//         //Auth.Authenticate, // Authenticate the user
//         validation(companyVal.updateCompanySchemaVal), // Validate request body
//         companyController.updateCompany // Controller to update company details
//     )
//     .delete(
//         //Auth.Authenticate, // Authenticate the user
//         validation(companyVal.paramIdSchemaVal), // Validate ID parameter
//         companyController.deleteCompany // Controller to delete a company
//     );

module.exports = companyRouter;