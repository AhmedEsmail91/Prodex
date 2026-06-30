const Joi = require('joi');
// TenderOffer ProtoType:
// [
//   "id",
//   "proposed_price",
//   "delivery_time_in_days",
//   "payment_terms",
//   "validity_in_days",
//   "message",
//   "tender_id",
//   "factory_id",
//   "notes"
// ]
const create_tender_offer_schema = Joi.object({
    proposed_price: Joi.number().positive().required(),
    delivery_time_in_days: Joi.number().positive().required(),
    payment_terms: Joi.string().max(200).required(),
    validity_in_days: Joi.number().positive().required(),
    message: Joi.string().max(200).required(),
    tender_id: Joi.string().uuid().required(),
    notes: Joi.string().max(200).optional()
});


const update_tender_offer_schema = Joi.object({
    id: Joi.string().uuid().required(),
    proposed_price: Joi.number().positive(),
    delivery_time_in_days: Joi.number().positive(),
    payment_terms: Joi.string().max(200),
    validity_in_days: Joi.number().positive(),
    message: Joi.string().max(200),
    notes: Joi.string().max(200)
});

const param_id_schema_val = Joi.object({
    tender_id: Joi.string().uuid().required(),
    offer_id: Joi.string().uuid().required(),
    forced:Joi.boolean().optional()
});
const action_schema_val = Joi.object({
    id: Joi.string().uuid().required(),
    status: Joi.string().valid('accepted', 'rejected').required()
});
module.exports = {
    create_tender_offer_schema,
    update_tender_offer_schema,
    param_id_schema_val,
    action_schema_val
};
