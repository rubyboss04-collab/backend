const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const Service = require('../models/Service');
const { upload, uploadToCloudinary } = require('../middleware/upload');
const router = express.Router();

// Get all services with filtering
router.get('/', async (req, res) => {
  try {
    const {
      category,
      location,
      minPrice,
      maxPrice,
      search,
      page = 1,
      limit = 20
    } = req.query;

    let query = { isActive: true };

    // Category filter
    if (category) {
      query.category = category;
    }

    // Location filter
    if (location) {
      query['location.city'] = new RegExp(location, 'i');
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query['pricing.amount'] = {};
      if (minPrice) query['pricing.amount'].$gte = Number(minPrice);
      if (maxPrice) query['pricing.amount'].$lte = Number(maxPrice);
    }

    // Search filter
    if (search) {
      query.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') }
      ];
    }

    const services = await Service.find(query)
      .populate('provider', 'firstName surname companyName location phoneNumber serviceType')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Service.countDocuments(query);

    res.json({
      success: true,
      count: services.length,
      total,
      pages: Math.ceil(total / limit),
      services
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get services by category
router.get('/category/:category', async (req, res) => {
  try {
    const { location, page = 1, limit = 20 } = req.query;
    
    let query = { 
      category: req.params.category,
      isActive: true 
    };

    if (location) {
      query['location.city'] = new RegExp(location, 'i');
    }

    const services = await Service.find(query)
      .populate('provider', 'firstName surname companyName location phoneNumber')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Service.countDocuments(query);

    res.json({
      success: true,
      category: req.params.category,
      count: services.length,
      total,
      pages: Math.ceil(total / limit),
      services
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Create service (Service Provider only)
router.post('/', auth, authorize('service_provider'), upload.array('images', 5), async (req, res) => {
  try {
    const serviceData = { 
      ...req.body, 
      provider: req.user._id,
      location: {
        state: req.user.location.state,
        city: req.user.location.city,
        areas: req.body.areas ? JSON.parse(req.body.areas) : []
      }
    };
    
    // Handle image uploads
    if (req.files && req.files.length > 0) {
      const imageUrls = [];
      for (const file of req.files) {
        const imageUrl = await uploadToCloudinary(file.path);
        imageUrls.push(imageUrl);
      }
      serviceData.images = imageUrls;
    }

    // Parse specifications if provided
    if (serviceData.specifications) {
      serviceData.specifications = JSON.parse(serviceData.specifications);
    }

    const service = await Service.create(serviceData);

    res.status(201).json({
      success: true,
      service
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;