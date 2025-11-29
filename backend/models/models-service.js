const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  title: {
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
      'house_cleaning', 'fashion_design', 'furniture_design', 'makeup',
      'photography', 'interior_design', 'hotel_booking', 'equipment_hire',
      'fumigation', 'errand_services', 'transportation', 'food_order',
      'real_estate', 'medical', 'legal', 'provision_store', 'city_tour',
      'event_management'
    ]
  },
  provider: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  location: {
    state: { type: String, required: true },
    city: { type: String, required: true },
    areas: [{ type: String }] // Specific areas served
  },
  pricing: {
    type: {
      type: String,
      enum: ['fixed', 'hourly', 'daily', 'custom'],
      required: true
    },
    amount: { type: Number, required: true },
    originalAmount: { type: Number, required: true },
    commission: { type: Number, default: 0.10 }
  },
  availability: {
    days: [{ type: String, enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] }],
    startTime: String,
    endTime: String,
    isAvailable: { type: Boolean, default: true }
  },
  images: [String],
  requirements: [String], // What customer needs to provide
  duration: String, // Estimated time to complete
  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // Category-specific fields
  specifications: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Calculate price with commission
serviceSchema.pre('save', function(next) {
  this.pricing.originalAmount = this.pricing.amount;
  this.pricing.amount = Math.round(this.pricing.amount * (1 + this.pricing.commission));
  next();
});

module.exports = mongoose.model('Service', serviceSchema);