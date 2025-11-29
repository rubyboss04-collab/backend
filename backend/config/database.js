const mongoose = require('mongoose');

// Product indexes for better performance
Product.collection.createIndex({ category: 1, location: 1 });
Product.collection.createIndex({ 'location.city': 1 });
Product.collection.createIndex({ vendor: 1 });
Product.collection.createIndex({ createdAt: -1 });

// Service indexes
Service.collection.createIndex({ category: 1, location: 1 });
Service.collection.createIndex({ 'location.city': 1 });
Service.collection.createIndex({ provider: 1 });
Service.collection.createIndex({ createdAt: -1 });

// Order indexes
Order.collection.createIndex({ customer: 1 });
Order.collection.createIndex({ orderId: 1 });
Order.collection.createIndex({ createdAt: -1 });

// User indexes
User.collection.createIndex({ email: 1 });
User.collection.createIndex({ phoneNumber: 1 });
User.collection.createIndex({ role: 1 });