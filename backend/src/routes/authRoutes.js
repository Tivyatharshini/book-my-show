const express = require('express');
const AuthController = require('../controllers/AuthController');
const { auth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Public routes
router.post('/register', authLimiter, AuthController.register);
router.post('/login', authLimiter, AuthController.login);

// Protected routes
router.get('/profile', auth, AuthController.getProfile);
router.put('/profile', auth, AuthController.updateProfile);
router.post('/address', auth, AuthController.addSavedAddress);
router.delete('/address/:addressId', auth, AuthController.removeSavedAddress);
router.post('/logout', auth, AuthController.logout);

module.exports = router;
