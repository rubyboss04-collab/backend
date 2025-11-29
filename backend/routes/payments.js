const express = require('express');
const { auth } = require('../middleware/auth');
const MonnifyPayment = require('../payment/monnify');
const Order = require('../models/Order');
const router = express.Router();

// Initialize payment
router.post('/initialize', auth, async (req, res) => {
  try {
    const { orderId, redirectUrl } = req.body;

    const order = await Order.findById(orderId).populate('customer');
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to pay for this order'
      });
    }

    const transactionData = {
      amount: order.totalAmount,
      customerName: `${order.customer.firstName} ${order.customer.surname}`,
      customerEmail: order.customer.email,
      paymentDescription: `Payment for order ${order.orderId}`,
      orderId: order.orderId,
      redirectUrl
    };

    const paymentData = await MonnifyPayment.initializeTransaction(transactionData);

    res.json({
      success: true,
      paymentData
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Verify payment
router.get('/verify/:transactionReference', auth, async (req, res) => {
  try {
    const transaction = await MonnifyPayment.verifyTransaction(req.params.transactionReference);

    res.json({
      success: true,
      transaction
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Webhook endpoint
router.post('/webhook', express.json(), async (req, res) => {
  try {
    const signature = req.headers['monnify-signature'];
    
    if (!MonnifyPayment.verifyWebhookSignature(req.body, signature)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid signature'
      });
    }

    await MonnifyPayment.processWebhook(req.body);

    res.json({
      success: true,
      message: 'Webhook processed successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Withdraw funds
router.post('/withdraw', auth, async (req, res) => {
  try {
    const { amount, bankCode, accountNumber, accountName } = req.body;
    const user = await User.findById(req.user._id);

    if (!user.canWithdraw()) {
      return res.status(400).json({
        success: false,
        message: 'Withdrawal not allowed. Please wait 48 hours after password change.'
      });
    }

    if (user.wallet.balance < amount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance'
      });
    }

    // Implement bank transfer logic here
    // This would integrate with Monnify's transfer API

    user.wallet.balance -= amount;
    await user.save();

    res.json({
      success: true,
      message: 'Withdrawal request submitted successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;