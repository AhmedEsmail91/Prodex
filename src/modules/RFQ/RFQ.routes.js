const express = require("express");
const validation = require("../../middlewares/validation");
const {Auth} = require("../../middlewares/auth");

const rqfRoutes = express.Router({ mergeParams: true });
const RFQ_controller = require('./RFQ.controller');
const { provided_product_id } = require("./RFQ.validation.js");
/**
 * Route: /
 * Description: Create a new user or get all users
 * Methods: POST, GET
 */
rqfRoutes.route('/')
    .post(
        Auth.Authenticate,
        RFQ_controller.create_request
    )
    .get(
        Auth.Authenticate, 
        RFQ_controller.get_product_rfqs
    );

/**
 * Route: /:rfq_id
 * Description: Get, update, or delete a user by ID
 * Methods: GET, PUT, DELETE
 */
rqfRoutes.route('/:rfq_id')
    .get(
        Auth.Authenticate, 
        RFQ_controller.get_rfq
    )
    .patch(
        Auth.Authenticate, 
        
    )
    .delete(
        Auth.Authenticate, 
        
        
    );

module.exports = rqfRoutes;