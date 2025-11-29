const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    enum: ['Mr', 'Mrs', 'Miss', 'Dr', 'Prof']
  },
  surname: {
    type: String,
    required: true,
    trim: true
  },
  middleName: {
    type: String,
    trim: true
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  phoneNumber: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['customer', 'vendor', 'service_provider', 'admin'],
    required: true
  },
  location: {
    state: { type: String, required: true },
    city: { type: String, required: true },
    address: { type: String, required: true }
  },
  // Vendor specific fields
  companyName: {
    type: String,
    required: function() { return this.role === 'vendor'; }
  },
  businessType: {
    type: String,
    enum: [
      'electronics', 'phones', 'computing', 'jewelry', 'watches', 
      'fashion', 'kitchen', 'home_decor', 'beauty', 'toys', 
      'food_items', 'plumbing', 'roofing', 'electricals'
    ],
    required: function() { return this.role === 'vendor'; }
  },
  // Service provider specific fields
  serviceType: {
    type: String,
    enum: [
      'house_cleaning', 'fashion_design', 'furniture_design', 'makeup',
      'photography', 'interior_design', 'hotel_booking', 'equipment_hire',
      'fumigation', 'errand_services', 'transportation', 'food_order',
      'real_estate', 'medical', 'legal', 'provision_store', 'city_tour',
      'event_management'
    ],
    required: function() { return this.role === 'service_provider'; }
  },
  profileImage: {
    type: String,
    default: ''
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastPasswordChange: {
    type: Date,
    default: Date.now
  },
  wallet: {
    balance: { type: Number, default: 0 },
    pendingBalance: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Update lastPasswordChange when password is modified
userSchema.pre('save', function(next) {
  if (this.isModified('password')) {
    this.lastPasswordChange = Date.now();
  }
  next();
});

// Method to check password
userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

// Check if user can withdraw (48 hours after password change)
userSchema.methods.canWithdraw = function() {
  const hoursSincePasswordChange = (Date.now() - this.lastPasswordChange) / (1000 * 60 * 60);
  return hoursSincePasswordChange >= 48;
};

module.exports = mongoose.model('User', userSchema);