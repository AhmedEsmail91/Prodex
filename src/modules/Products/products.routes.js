const express = require("express");
const validation = require("../../middlewares/validation");
// const authMiddleware = require("../../middlewares/auth");

const product_controller = require('./products.controller');
const product_val = require('./products.validation');
const { Auth } = require("../../middlewares/auth.js");
const rqfRoutes = require("../RFQ/RFQ.routes.js");
const productRouter = express.Router({ mergeParams: true });

/**
 * Route: /
 * Description: Create a new product or get all products
 * Methods: POST, GET
 */
productRouter.use(Auth.Authenticate); // Apply authentication middleware to all routes in this router
productRouter.use(validation(product_val.provided_product_id), rqfRoutes); // Apply validation middleware to all routes in this router
productRouter.route('/')
    .post(
        //authMiddleware.Authenticate, // Authenticate the user
        validation(product_val.create_product_schema_val), // Validate request body
        product_controller.add_product // Controller to handle product creation
    )
    .get(
        //authMiddleware.Authenticate, // Authenticate the user
        product_controller.get_products // Controller to fetch all products
    );

/**
 * Route: /:id
 * Description: Get, update, or delete a product by ID
 * Methods: GET, PUT, DELETE
 */
productRouter.route('/:id')
    .get(
        //authMiddleware.Authenticate, // Authenticate the user
        validation(product_val.param_id_schema_val), // Validate ID parameter
        product_controller.get_product_by_id // Controller to fetch a single product
    )
    .patch(
        //authMiddleware.Authenticate, // Authenticate the user
        validation(product_val.update_product_schema_val), // Validate request body
        product_controller.update_product // Controller to update product details
    )
    .delete(
        //authMiddleware.Authenticate, // Authenticate the user
        validation(product_val.param_id_schema_val), // Validate ID parameter
        product_controller.delete_product // Controller to delete a product
    );

module.exports = productRouter;