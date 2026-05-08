const Joi = require('joi');


const param_id_schema_val = Joi.object({
    key: Joi.string().required(),
});

module.exports = {
    param_id_schema_val
};
