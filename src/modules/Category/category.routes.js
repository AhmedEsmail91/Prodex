const express = require("express");
const validation = require("../../middlewares/validation");
// const authMiddleware = require("../../middlewares/auth");

const category_controller = require('./category.controller');
const category_val = require('./category.validation');
const { uploadArrayOfFiles, uploadFields } = require("../../services/multer/Uploadfile(s).js");
const productRouter = require("../Products/products.routes.js");

const categoryRouter = express.Router({ mergeParams: true });

/**
 * Route: /
 * Description: Create a new user or get all users
 * Methods: POST, GET
 */
categoryRouter.use("/:category_id/products", productRouter); // Mount the productRouter for handling product-related routes under /:category_id/products
categoryRouter.route('/')
    .post(
        validation(category_val.create_category_schema_val), // Validate request body
        category_controller.add_category_or_subcategory // Controller to handle user creation
    )
    .get(
        category_controller.get_all_categories // Controller to fetch all users
    );

/**
 * Route: /:id
 * Description: Get, update, or delete a user by ID
 * Methods: GET, PUT, DELETE
 */
categoryRouter.get('/:id/subcategories',
    validation(category_val.param_id_schema_val),
    category_controller.get_category_subcategories
);

categoryRouter.route('/subcategories/:id')
    .patch(
        validation(category_val.update_category_schema_val),
        category_controller.update_category
    );

categoryRouter.route('/:id')
    .post(
        validation(category_val.create_sub_categorySchemaVal), // Validate request body
        category_controller.add_category_or_subcategory // Controller to handle user creation
    )
    .get(
        validation(category_val.param_id_schema_val), // Validate ID parameter
        category_controller.get_single_category // Controller to fetch a single user
    )
    .patch(    
        uploadFields([{ name: 'image', maxCount: 1 }]), // Handle image upload (if any)
        validation(category_val.update_category_schema_val), // Validate request body
        category_controller.update_category // Controller to update user details
    )
    .delete(
        validation(category_val.delete_category_schema_val), // Validate ID parameter
        category_controller.delete_category // Controller to delete a user
    );

module.exports = categoryRouter;