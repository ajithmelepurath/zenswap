const Joi = require('joi');

const userSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required()
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$'))
    .message('Password must contain at least one uppercase, one lowercase, one number and one special character')
});

const listingSchema = Joi.object({
  title: Joi.string().min(5).max(100).required(),
  description: Joi.string().max(1000),
  price: Joi.number().min(0).required(),
  category: Joi.string().required(),
  condition: Joi.string().valid('new', 'like_new', 'good', 'fair', 'poor').required()
});

module.exports = { userSchema, listingSchema };
