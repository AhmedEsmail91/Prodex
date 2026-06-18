const express = require("express");
const validation = require("../../middlewares/validation");
// const authMiddleware = require("../../middlewares/auth");

const tender_controller = require('./tender.controller');
const tenderVal = require('./tender.validation');
const { uploadFields } = require("../../services/multer/Uploadfile(s).js");
const { Auth } = require("../../middlewares/auth.js");
const tenderOffersRoutes=require('../TenderOffers/tenderoffers.routes.js');
const tenderRouter = express.Router();
tenderRouter.use(Auth.Authenticate); // Apply authentication middleware to all routes in this router
/**
 * Route: /
 * Description: Create a new tender or get all tenders
 * Methods: POST, GET
 */
tenderRouter.use("/:tender_id/offers", tenderOffersRoutes); // Mount category routes under /industry/:id/categories

tenderRouter.route('/me')
    .get(
        tender_controller.get_user_tenders
    );
tenderRouter.route('/')
    .post(
        uploadFields([{ name: "attachments", maxCount: 10 }],type="image"), // Allow any file type for attachments
        validation(tenderVal.create_tender_schema),
        tender_controller.create_tender
    )
    .get(
        tender_controller.get_tenders
    );

/**
 * Route: /:id
 * Description: Get, update, or delete a tender by ID
 * Methods: GET, PUT, DELETE
 */
tenderRouter.route('/:id')
    .get(
        validation(tenderVal.param_id_schema_val),
        tender_controller.get_tender_by_id
    )
    .patch(
        uploadFields([{ name: "attachments", maxCount: 10 }]),
        validation(tenderVal.update_tender_schema),
        tender_controller.update_tender
    )
    .delete(
        validation(tenderVal.param_id_schema_val),
        tender_controller.delete_tender
    );

module.exports = tenderRouter;