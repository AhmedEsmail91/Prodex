const express = require("express");
const validation = require("../../middlewares/validation");
const {Auth} = require("../../middlewares/auth");

const rqfRoutes = express.Router({ mergeParams: true });
const RFQ_controller = require('./RFQ.controller');
const {
    provided_product_id,
    create_rfq_val,
    provided_rfq_id_and_product_id,
    provided_product_id,
    update_rfq_val
} = require("./RFQ.validation.js");
/**
 * Route: /
 * Description: Create a new user or get all users
 * Methods: POST, GET
 */
rqfRoutes.route('/',validation(provided_product_id))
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
rqfRoutes.route('/:rfq_id',validation(provided_rfq_id_and_product_id))
    .get(
        Auth.Authenticate,
        RFQ_controller.get_rfq,
        
    )
    .patch(
        Auth.Authenticate, 
        validation(update_rfq_val),
        RFQ_controller.update_request,
        

    )
    .delete(
        Auth.Authenticate, 
        RFQ_controller.delete_request
        
    );

module.exports = rqfRoutes;