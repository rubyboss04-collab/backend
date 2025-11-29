const Joi = require('joi');

const registerCustomerSchema = Joi.object({
  title: Joi.string().valid('Mr', 'Mrs', 'Miss', 'Dr', 'Prof').required(),
  surname: Joi.string().min(2).max(50).required(),
  middleName: Joi.string().max(50).allow(''),
  firstName: Joi.string().min(2).max(50).required(),
  phoneNumber: Joi.string().pattern(/^[0-9]{11}$/).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  location: Joi.object({
    state: Joi.string().required(),
    city: Joi.string().required(),
    address: Joi.string().required()
  }).required()
});

const registerVendorSchema = registerCustomerSchema.keys({
  companyName: Joi.string().min(2).max(100).required(),
  businessType: Joi.string().valid(
    'electronics', 'phones', 'computing', 'jewelry', 'watches',
    'fashion', 'kitchen', 'home_decor', 'beauty', 'toys',
    'food_items', 'plumbing', 'roofing', 'electricals'
  ).required()
});

const registerServiceProviderSchema = registerCustomerSchema.keys({
  companyName: Joi.string().min(2).max(100).required(),
  serviceType: Joi.string().valid(
    'house_cleaning', 'fashion_design', 'furniture_design', 'makeup',
    'photography', 'interior_design', 'hotel_booking', 'equipment_hire',
    'fumigation', 'errand_services', 'transportation', 'food_order',
    'real_estate', 'medical', 'legal', 'provision_store', 'city_tour',
    'event_management'
  ).required()
});

module.exports = {
  registerCustomerSchema,
  registerVendorSchema,
  registerServiceProviderSchema
};