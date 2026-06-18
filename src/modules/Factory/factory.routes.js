const express = require("express");
// const authMiddleware = require("../../middlewares/auth");
const factory_controller = require("./factory.controller");
const { uploadFields } = require("../../services/multer/Uploadfile(s).js");
const  validation  = require("../../middlewares/validation");
const {create_factory_schema, update_factory_schema, id_params_schema} = require("./factory.validation");
const factory_router = express.Router();

/**
 * Route: /
 * Description: Create a new user or get all users
 * Methods: POST, GET
 */
factory_router.use("/:factory_id/products", require("../Products/products.routes.js")); // Mount product routes under /factory/:id/products
factory_router.route('/')
    .post(
        uploadFields([
            { name: 'logo', maxCount: 1 },
            { name: 'banner', maxCount: 1 },
            { name: 'gallery', maxCount: 20 }
        ]),
        validation(create_factory_schema), // Validation middleware for user creation
        factory_controller.add_factory // Controller to handle user creation
    )
    .get(
        factory_controller.get_all_factories // Controller to fetch all users
    );

/**
 * Route: /:id
 * Description: Get, update, or delete a user by ID
 * Methods: GET, PUT, DELETE
 */
factory_router.route('/:id')
    .get(
        validation(id_params_schema), // Validation middleware for ID parameter
        factory_controller.get_factory_by_id // Controller to fetch a single user
    )
    .patch(
        uploadFields([
            { name: 'logo', maxCount: 1 },
            { name: 'banner', maxCount: 1 },
            { name: 'gallery', maxCount: 20 }
        ]),
        validation(update_factory_schema), // Validation middleware for user updates
        factory_controller.update_factory // Controller to update user details
    )
    .delete(
        validation(id_params_schema), // Validation middleware for ID parameter
        factory_controller.delete_factory // Controller to delete a user
    );

module.exports = factory_router;