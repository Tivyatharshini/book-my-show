const express = require('express');
const BookingController = require('../controllers/BookingController');
const { auth } = require('../middleware/auth');
const { bookingLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// All booking routes require authentication
router.use(auth);

// Seat management
router.post('/lock-seats', bookingLimiter, BookingController.lockSeats);
router.post('/unlock-seats', bookingLimiter, BookingController.unlockSeats);
router.get('/available-seats/:showId', BookingController.getAvailableSeats);

// Booking management
router.post('/', bookingLimiter, BookingController.createBooking);
router.delete('/:bookingId', BookingController.cancelBooking);
router.get('/:bookingId', BookingController.getBookingDetails);
router.get('/', BookingController.getUserBookings);

module.exports = router;
