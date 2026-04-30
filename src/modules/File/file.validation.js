const Joi = require('joi');


const paramIdSchemaVal = Joi.object({
    key: Joi.string().required(),
});

module.exports = {
    paramIdSchemaVal
};
