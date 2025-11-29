const express = require('express');
const { auth } = require('../middleware/auth');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Service = require('../models/Service');
const router = express.Router();

// Create order
router.post('/', auth, async (req, res) => {
  try {
    const { items, deliveryAddress, groupShipping, schedule } = req.body;

    let totalAmount = 0;
    let platformFee = 0;
    const orderItems = [];

    // Process each item
    for (const item of items) {
      if (item.type === 'product') {
        const product = await Product.findById(item.itemId);
        if (!product) {
          return res.status(404).json({
            success: false,
            message: `Product not found: ${item.itemId}`
          });
        }

        if (product.inventory.quantity < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for ${product.name}`
          });
        }

        const itemTotal = product.price * item.quantity;
        const itemCommission = product.originalPrice * product.commission * item.quantity;
        
        totalAmount += itemTotal;
        platformFee += itemCommission;

        orderItems.push({
          type: 'product',
          itemId: product._id,
          quantity: item.quantity,
          price: product.price,
          originalPrice: product.originalPrice
        });

        // Update inventory
        product.inventory.quantity -= item.quantity;
        await product.save();

      } else if (item.type === 'service') {
        const service = await Service.findById(item.itemId);
        if (!service) {
          return res.status(404).json({
            success: false,
            message: `Service not found: ${item.itemId}`
          });
        }

        const itemTotal = service.pricing.amount;
        const itemCommission = service.pricing.originalAmount * service.pricing.commission;
        
        totalAmount += itemTotal;
        platformFee += itemCommission;

        orderItems.push({
          type: 'service',
          itemId: service._id,
          quantity: 1,
          price: service.pricing.amount,
          originalPrice: service.pricing.originalAmount
        });
      }
    }

    // Add shipping cost if applicable
    let shippingCost = 0;
    if (items.some(item => item.type === 'product')) {
      // Calculate shipping based on vendor locations and delivery address
      // This would be more complex in reality
      shippingCost = 1500; // Default shipping cost
    }

    totalAmount += shippingCost;

    const order = await Order.create({
      customer: req.user._id,
      items: orderItems,
      totalAmount,
      platformFee,
      deliveryAddress,
      shipping: {
        cost: shippingCost,
        method: groupShipping ? 'group' : 'standard'
      },
      groupShipping,
      schedule
    });

    res.status(201).json({
      success: true,
      order
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Get user orders
router.get('/my-orders', auth, async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate('items.itemId')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get vendor/service provider orders
router.get('/my-sales', auth, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'vendor') {
      const products = await Product.find({ vendor: req.user._id });
      const productIds = products.map(p => p._id);
      query = { 'items.itemId': { $in: productIds }, 'items.type': 'product' };
    } else if (req.user.role === 'service_provider') {
      const services = await Service.find({ provider: req.user._id });
      const serviceIds = services.map(s => s._id);
      query = { 'items.itemId': { $in: serviceIds }, 'items.type': 'service' };
    }

    const orders = await Order.find(query)
      .populate('customer', 'firstName surname phoneNumber email')
      .populate('items.itemId')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;