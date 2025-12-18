const BookingService = require('../services/BookingService');
const { CustomError } = require('../middleware/errorHandler');

class BookingController {
  static async lockSeats(req, res, next) {
    try {
      const { showId, seats, duration = 600000 } = req.body;

      if (!showId || !seats || seats.length === 0) {
        throw new CustomError('Missing required fields', 400);
      }

      const result = await BookingService.lockSeats(showId, req.userId, seats, duration);

      if (!result.success) {
        throw new CustomError(result.message, 409);
      }

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async unlockSeats(req, res, next) {
    try {
      const { showId, seats } = req.body;

      if (!showId || !seats || seats.length === 0) {
        throw new CustomError('Missing required fields', 400);
      }

      const result = await BookingService.unlockSeats(showId, req.userId, seats);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async getAvailableSeats(req, res, next) {
    try {
      const { showId } = req.params;

      if (!showId) {
        throw new CustomError('Show ID is required', 400);
      }

      const result = await BookingService.getAvailableSeats(showId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async createBooking(req, res, next) {
    try {
      const { movieId, showId, theaterId, screenId, seats, totalAmount, discount, couponCode, convenienceFee, paymentMethod } = req.body;

      if (!showId || !movieId || !theaterId || !screenId || !seats || !paymentMethod) {
        throw new CustomError('Missing required fields', 400);
      }

      const bookingData = {
        userId: req.userId,
        movieId,
        showId,
        theaterId,
        screenId,
        seats,
        totalAmount,
        discount,
        couponCode,
        convenienceFee,
        paymentMethod,
      };

      const result = await BookingService.createBooking(bookingData);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async cancelBooking(req, res, next) {
    try {
      const { bookingId } = req.params;
      const { cancellationReason } = req.body;

      if (!bookingId) {
        throw new CustomError('Booking ID is required', 400);
      }

      const result = await BookingService.cancelBooking(bookingId, cancellationReason);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async getBookingDetails(req, res, next) {
    try {
      const { bookingId } = req.params;

      if (!bookingId) {
        throw new CustomError('Booking ID is required', 400);
      }

      const result = await BookingService.getBookingDetails(bookingId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async getUserBookings(req, res, next) {
    try {
      const { page = 1, limit = 10 } = req.query;

      const result = await BookingService.getUserBookings(
        req.userId,
        parseInt(page),
        parseInt(limit)
      );

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = BookingController;
