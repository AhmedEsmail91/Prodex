const Joi = require('joi');

// Existing schemas...

const create_rfq_val = Joi.object({
});

const update_rfq_val = Joi.object({
    
}).min(1); // At least one field is required for update

const provided_product_id = Joi.object({
    product_id: Joi.string().uuid().required(),
});
const provided_rfq_id_and_product_id = Joi.object({
    rfq_id: Joi.string().uuid().required(),
    product_id: Joi.string().uuid().required(),
});


module.exports = {
    create_rfq_val,
    update_rfq_val,
    provided_product_id,
    provided_rfq_id_and_product_id
};
