const axios = require('axios');
const crypto = require('crypto');

class MonnifyPayment {
  constructor() {
    this.baseUrl = process.env.MONNIEFY_BASE_URL;
    this.apiKey = process.env.MONNIEFY_API_KEY;
    this.secretKey = process.env.MONNIEFY_SECRET_KEY;
    this.contractCode = process.env.MONNIEFY_CONTRACT_CODE;
    this.accessToken = null;
  }

  // Generate access token
  async generateToken() {
    try {
      const credentials = Buffer.from(`${this.apiKey}:${this.secretKey}`).toString('base64');
      
      const response = await axios.post(
        `${this.baseUrl}/api/v1/auth/login`,
        {},
        {
          headers: {
            'Authorization': `Basic ${credentials}`,
            'Content-Type': 'application/json'
          }
        }
      );

      this.accessToken = response.data.responseBody.accessToken;
      return this.accessToken;
    } catch (error) {
      throw new Error(`Token generation failed: ${error.response?.data?.message || error.message}`);
    }
  }

  // Initialize transaction
  async initializeTransaction(transactionData) {
    try {
      if (!this.accessToken) {
        await this.generateToken();
      }

      const {
        amount,
        customerName,
        customerEmail,
        paymentDescription,
        orderId,
        redirectUrl
      } = transactionData;

      const requestBody = {
        amount: amount,
        customerName: customerName,
        customerEmail: customerEmail,
        paymentDescription: paymentDescription,
        currencyCode: 'NGN',
        contractCode: this.contractCode,
        redirectUrl: redirectUrl || `${process.env.CLIENT_URL}/payment/success`,
        paymentReference: orderId,
        metadata: {
          orderId: orderId,
          platform: 'Amison Sphere'
        }
      };

      const response = await axios.post(
        `${this.baseUrl}/api/v1/merchant/transactions/init-transaction`,
        requestBody,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.responseBody;
    } catch (error) {
      throw new Error(`Transaction initialization failed: ${error.response?.data?.message || error.message}`);
    }
  }

  // Verify transaction
  async verifyTransaction(transactionReference) {
    try {
      if (!this.accessToken) {
        await this.generateToken();
      }

      const response = await axios.get(
        `${this.baseUrl}/api/v2/transactions/${encodeURIComponent(transactionReference)}`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.responseBody;
    } catch (error) {
      throw new Error(`Transaction verification failed: ${error.response?.data?.message || error.message}`);
    }
  }

  // Webhook signature verification
  verifyWebhookSignature(payload, signature) {
    const computedSignature = crypto
      .createHmac('sha512', this.secretKey)
      .update(JSON.stringify(payload))
      .digest('hex');

    return computedSignature === signature;
  }

  // Process webhook
  async processWebhook(webhookData) {
    try {
      const { eventType, eventData } = webhookData;
      
      if (eventType === 'SUCCESSFUL_TRANSACTION') {
        const { paymentReference, amountPaid, paidOn } = eventData;
        
        // Update order status in database
        const order = await Order.findOne({ orderId: paymentReference });
        if (order) {
          order.payment.status = 'completed';
          order.payment.paidAt = new Date(paidOn);
          order.payment.transactionId = paymentReference;
          await order.save();

          // Distribute funds to vendors/service providers
          await this.distributeFunds(order);
        }

        return { success: true, message: 'Payment processed successfully' };
      }

      return { success: false, message: 'Unhandled webhook event' };
    } catch (error) {
      throw new Error(`Webhook processing failed: ${error.message}`);
    }
  }

  // Distribute funds after successful payment
  async distributeFunds(order) {
    try {
      for (const item of order.items) {
        let seller;
        
        if (item.type === 'product') {
          const product = await Product.findById(item.itemId).populate('vendor');
          seller = product.vendor;
        } else if (item.type === 'service') {
          const service = await Service.findById(item.itemId).populate('provider');
          seller = service.provider;
        }

        if (seller) {
          const netEarnings = item.originalPrice * item.quantity;
          seller.wallet.pendingBalance += netEarnings;
          await seller.save();
        }
      }
    } catch (error) {
      console.error('Fund distribution error:', error);
      throw error;
    }
  }
}

module.exports = new MonnifyPayment();