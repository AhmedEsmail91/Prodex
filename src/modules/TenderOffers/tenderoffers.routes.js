const express = require("express");
const validation = require("../../middlewares/validation");
// const authMiddleware = require("../../middlewares/auth");
const {create_tender_offer,
  get_tender_offers,
  get_tender_offers_by_offer_id,
  update_tender_offer,
  delete_tender_offer,
  tender_offer_action} = require('./tenderoffers.controller');
const tender_offers_val = require('./tenderoffers.validation');
const { Auth } = require("../../middlewares/auth.js");

const tenderRouter = express.Router({mergeParams: true}); 
tenderRouter.use(Auth.Authenticate); // Apply authentication middleware to all routes in this router
/**
 * Route: /
 * Description: Create a new tender offer or get all tender offers
 * Methods: POST, GET
 */
tenderRouter.route('/')
    .post(
        validation(tender_offers_val.create_tender_offer_schema),
        create_tender_offer
    )
    .get(
        get_tender_offers
    );

/**
 * Route: /:offer_id
 * Description: Get, update, or delete a tender offer by ID
 * Methods: GET, PUT, DELETE
 */
tenderRouter.route('/:offer_id')
    .get(
        validation(tender_offers_val.param_id_schema_val),
        get_tender_offers_by_offer_id
    )
    .put(
        validation(tender_offers_val.update_tender_offer_schema),
        update_tender_offer
    )
    .patch(
        validation(tender_offers_val.action_schema_val),
        tender_offer_action
    )
    .delete(
        validation(tender_offers_val.param_id_schema_val),
        delete_tender_offer
    );

module.exports = tenderRouter;