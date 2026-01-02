const express = require('express');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Register user
router.post('/register', [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], async (req, res) => {
  console.log('Register request body:', req.body); // Debug log
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Validation errors:', errors.array()); // Debug log
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { name, email, password } = req.body;
    console.log('Checking for existing user:', email); // Debug log
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('User already exists'); // Debug log
      return res.status(400).json({ error: 'User already exists' });
    }

    console.log('Creating new user'); // Debug log
    const user = new User({ name, email, password });
    console.log('Saving user'); // Debug log
    await user.save();
    console.log('User saved, generating token'); // Debug log

    const token = jwt.sign({ _id: user._id }, process.env.JWT_SECRET);
    console.log('Token generated'); // Debug log
    res.status(201).json({ user, token });
  } catch (error) {
    console.error('Registration error:', error); // Debug log
    res.status(500).json({ error: 'Server error' });
  }
});

// Login user
router.post('/login', [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').exists().withMessage('Password is required'),
], async (req, res) => {
  console.log('Login request body:', req.body); // Debug log
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Validation errors:', errors.array()); // Debug log
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      console.log('User not found for email:', email); // Debug log
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      console.log('Password mismatch for user:', email); // Debug log
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ _id: user._id }, process.env.JWT_SECRET);
    res.json({ user, token });
  } catch (error) {
    console.error('Login error:', error); // Debug log
    res.status(500).json({ error: 'Server error' });
  }
});

// Logout (client-side token removal, but for completeness)
router.post('/logout', auth, async (req, res) => {
  try {
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;