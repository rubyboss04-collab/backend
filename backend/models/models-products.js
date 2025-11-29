const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: [
      'electronics', 'phones', 'computing', 'jewelry', 'watches',
      'fashion', 'kitchen', 'home_decor', 'beauty', 'toys',
      'food_items', 'plumbing', 'roofing', 'electricals'
    ]
  },
  subcategory: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  originalPrice: {
    type: Number,
    required: true
  },
  commission: {
    type: Number,
    default: 0.10
  },
  images: [{
    type: String,
    required: true
  }],
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  location: {
    state: { type: String, required: true },
    city: { type: String, required: true }
  },
  inventory: {
    quantity: { type: Number, required: true, min: 0 },
    sku: { type: String, unique: true }
  },
  specifications: {
    type: Map,
    of: String
  },
  shipping: {
    cost: { type: Number, default: 0 },
    freeShippingThreshold: { type: Number, default: 0 },
    estimatedDelivery: { type: String }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Calculate price with commission before saving
productSchema.pre('save', function(next) {
  this.originalPrice = this.price;
  this.price = Math.round(this.price * (1 + this.commission));
  next();
});

module.exports = mongoose.model('Product', productSchema);