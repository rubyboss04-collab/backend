const express = require('express');
const { auth, authorize } = require('../middleware/auth');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const router = express.Router();

// Register Customer
router.post('/register/customer', async (req, res) => {
  try {
    const {
      title, surname, middleName, firstName,
      phoneNumber, email, password, location
    } = req.body;

    const userExists = await User.findOne({ 
      $or: [{ email }, { phoneNumber }] 
    });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email or phone number'
      });
    }

    const user = await User.create({
      title,
      surname,
      middleName,
      firstName,
      phoneNumber,
      email,
      password,
      location,
      role: 'customer'
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: `${user.firstName} ${user.surname}`,
        email: user.email,
        role: user.role,
        location: user.location
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Register Vendor
router.post('/register/vendor', async (req, res) => {
  try {
    const {
      title, surname, middleName, firstName, phoneNumber,
      email, password, companyName, location, businessType
    } = req.body;

    const userExists = await User.findOne({ 
      $or: [{ email }, { phoneNumber }] 
    });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email or phone number'
      });
    }

    const user = await User.create({
      title,
      surname,
      middleName,
      firstName,
      phoneNumber,
      email,
      password,
      companyName,
      location,
      businessType,
      role: 'vendor'
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: `${user.firstName} ${user.surname}`,
        email: user.email,
        role: user.role,
        companyName: user.companyName,
        businessType: user.businessType
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Register Service Provider
router.post('/register/service-provider', async (req, res) => {
  try {
    const {
      title, surname, middleName, firstName, phoneNumber,
      email, password, companyName, location, serviceType
    } = req.body;

    const userExists = await User.findOne({ 
      $or: [{ email }, { phoneNumber }] 
    });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email or phone number'
      });
    }

    const user = await User.create({
      title,
      surname,
      middleName,
      firstName,
      phoneNumber,
      email,
      password,
      companyName,
      location,
      serviceType,
      role: 'service_provider'
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: `${user.firstName} ${user.surname}`,
        email: user.email,
        role: user.role,
        companyName: user.companyName,
        serviceType: user.serviceType
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.correctPassword(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: `${user.firstName} ${user.surname}`,
        email: user.email,
        role: user.role,
        location: user.location
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get current user
router.get('/me', auth, async (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

module.exports = router;