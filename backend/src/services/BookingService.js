const Show = require('../models/Show');
const Booking = require('../models/Booking');
const { getRedisClient, cacheSet, cacheGet, cacheDelete } = require('../../config/redis');
const mongoose = require('mongoose');

class BookingService {
  /**
   * Lock seats for a user with expiration
   * Implements optimistic locking for concurrent booking
   */
  static async lockSeats(showId, userId, seats, durationMs = 600000) {
    try {
      const redis = getRedisClient();
      const lockKey = `seat_lock:${showId}:${userId}`;
      const showSeatsKey = `show_seats:${showId}`;

      // Check if seats are available and not locked
      for (const seatId of seats) {
        const seatLockKey = `seat:${showId}:${seatId}`;
        const existingLock = await redis.get(seatLockKey);

        if (existingLock && existingLock !== userId) {
          return {
            success: false,
            message: `Seat ${seatId} is already locked by another user`,
            unavailableSeats: [seatId],
          };
        }
      }

      // Acquire locks for all seats
      const lockTimestamp = Date.now();
      const promises = seats.map((seatId) => {
        const seatLockKey = `seat:${showId}:${seatId}`;
        return redis.setEx(seatLockKey, Math.ceil(durationMs / 1000), userId);
      });

      await Promise.all(promises);

      // Store lock information in Redis
      await redis.setEx(
        lockKey,
        Math.ceil(durationMs / 1000),
        JSON.stringify({
          seats,
          timestamp: lockTimestamp,
          expiresAt: Date.now() + durationMs,
        })
      );

      // Invalidate seat availability cache
      await cacheDelete(showSeatsKey);

      return {
        success: true,
        message: 'Seats locked successfully',
        lockId: lockKey,
        expiresAt: Date.now() + durationMs,
      };
    } catch (error) {
      console.error('Seat lock error:', error);
      throw error;
    }
  }

  /**
   * Unlock seats (when user cancels booking)
   */
  static async unlockSeats(showId, userId, seats) {
    try {
      const redis = getRedisClient();

      for (const seatId of seats) {
        const seatLockKey = `seat:${showId}:${seatId}`;
        const lockOwner = await redis.get(seatLockKey);

        // Only unlock if the lock is owned by this user
        if (lockOwner === userId) {
          await redis.del(seatLockKey);
        }
      }

      // Clear user's lock key
      const lockKey = `seat_lock:${showId}:${userId}`;
      await redis.del(lockKey);

      // Invalidate cache
      await cacheDelete(`show_seats:${showId}`);

      return { success: true, message: 'Seats unlocked successfully' };
    } catch (error) {
      console.error('Seat unlock error:', error);
      throw error;
    }
  }

  /**
   * Get available seats with real-time locking info
   */
  static async getAvailableSeats(showId) {
    try {
      const cacheKey = `show_seats:${showId}`;
      let cachedSeats = await cacheGet(cacheKey);

      if (cachedSeats) {
        return { success: true, seats: cachedSeats };
      }

      const show = await Show.findById(showId);
      if (!show) {
        throw new Error('Show not found');
      }

      const redis = getRedisClient();
      const allSeats = show.seatLayout || [];
      const bookedSeatIds = show.bookedSeats.map((s) => s.seatId);

      // Get all locked seat information
      const lockedSeatsPattern = `seat:${showId}:*`;
      const lockedKeys = await redis.keys(lockedSeatsPattern);

      const lockedSeats = new Set();
      for (const key of lockedKeys) {
        lockedSeats.add(key.replace(`seat:${showId}:`, ''));
      }

      const seatsInfo = allSeats
        .filter((seat) => seat.isActive)
        .map((seat) => ({
          seatId: `${seat.row}${seat.seatNumber}`,
          row: seat.row,
          seatNumber: seat.seatNumber,
          seatType: seat.seatType,
          price: seat.price,
          status: bookedSeatIds.includes(`${seat.row}${seat.seatNumber}`)
            ? 'booked'
            : lockedSeats.has(`${seat.row}${seat.seatNumber}`)
            ? 'locked'
            : 'available',
        }));

      // Cache for 5 minutes
      await cacheSet(cacheKey, seatsInfo, 300);

      return { success: true, seats: seatsInfo };
    } catch (error) {
      console.error('Get available seats error:', error);
      throw error;
    }
  }

  /**
   * Create booking with transaction
   * Uses MongoDB transactions for consistency
   */
  static async createBooking(bookingData) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const {
        userId,
        movieId,
        showId,
        theaterId,
        screenId,
        seats,
        totalAmount,
        discount = 0,
        couponCode,
        convenienceFee = 0,
        paymentMethod,
      } = bookingData;

      const Show = require('../models/Show');
      const finalAmount = totalAmount - discount + convenienceFee;

      // Verify show exists
      const show = await Show.findById(showId).session(session);
      if (!show) {
        throw new Error('Show not found');
      }

      // Verify seats are not already booked
      const bookedSeatIds = show.bookedSeats.map((s) => s.seatId);
      const conflictingSeats = seats.filter((s) => bookedSeatIds.includes(s));

      if (conflictingSeats.length > 0) {
        throw new Error(`Seats ${conflictingSeats.join(', ')} are already booked`);
      }

      // Create booking
      const booking = new Booking({
        userId,
        movieId,
        showId,
        theaterId,
        screenId,
        seats: seats.map((seatId) => ({
          seatId,
          seatNumber: parseInt(seatId.substring(1)),
          row: seatId[0],
        })),
        numberOfTickets: seats.length,
        totalAmount,
        discount,
        couponCode,
        convenienceFee,
        finalAmount,
        paymentMethod,
        paymentStatus: 'pending',
        status: 'confirmed',
        expiryTime: new Date(Date.now() + 900000), // 15 minutes
      });

      await booking.save({ session });

      // Update show with booked seats
      const now = new Date();
      const bookedSeatsUpdate = seats.map((seatId) => ({
        seatId,
        bookingId: booking._id,
        bookedAt: now,
      }));

      await Show.findByIdAndUpdate(
        showId,
        {
          $push: {
            bookedSeats: { $each: bookedSeatsUpdate },
          },
          $inc: {
            availableSeats: -seats.length,
          },
        },
        { session }
      );

      await session.commitTransaction();

      // Invalidate seat cache
      await cacheDelete(`show_seats:${showId}`);
      await cacheDelete(`show:${showId}`);

      return {
        success: true,
        message: 'Booking created successfully',
        booking: booking.toObject(),
      };
    } catch (error) {
      await session.abortTransaction();
      console.error('Create booking error:', error);
      throw error;
    } finally {
      await session.endSession();
    }
  }

  /**
   * Cancel booking with refund
   */
  static async cancelBooking(bookingId, cancellationReason = 'User requested') {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const booking = await Booking.findById(bookingId).session(session);
      if (!booking) {
        throw new Error('Booking not found');
      }

      if (booking.status === 'cancelled') {
        throw new Error('Booking is already cancelled');
      }

      const show = await Show.findById(booking.showId).session(session);

      // Check if cancellation is allowed (before show time)
      const showDateTime = new Date(show.showDate);
      if (showDateTime < new Date()) {
        throw new Error('Cannot cancel booking for past shows');
      }

      // Update booking
      booking.status = 'cancelled';
      booking.cancellationDateTime = new Date();
      booking.cancellationReason = cancellationReason;
      booking.refundAmount = booking.finalAmount;
      booking.refundStatus = 'pending';

      await booking.save({ session });

      // Remove booked seats from show
      const seatIds = booking.seats.map((s) => s.seatId);
      await Show.findByIdAndUpdate(
        booking.showId,
        {
          $pull: {
            bookedSeats: {
              bookingId: booking._id,
            },
          },
          $inc: {
            availableSeats: seatIds.length,
          },
        },
        { session }
      );

      await session.commitTransaction();

      // Invalidate caches
      await cacheDelete(`show_seats:${booking.showId}`);
      await cacheDelete(`show:${booking.showId}`);
      await cacheDelete(`booking:${bookingId}`);

      return {
        success: true,
        message: 'Booking cancelled successfully',
        refundAmount: booking.refundAmount,
      };
    } catch (error) {
      await session.abortTransaction();
      console.error('Cancel booking error:', error);
      throw error;
    } finally {
      await session.endSession();
    }
  }

  /**
   * Get booking details
   */
  static async getBookingDetails(bookingId) {
    try {
      const cacheKey = `booking:${bookingId}`;
      let booking = await cacheGet(cacheKey);

      if (booking) {
        return { success: true, booking };
      }

      booking = await Booking.findById(bookingId)
        .populate('userId', 'firstName lastName email phone')
        .populate('movieId', 'title poster')
        .populate('showId', 'startTime language format')
        .populate('theaterId', 'name address');

      if (!booking) {
        throw new Error('Booking not found');
      }

      // Cache for 30 minutes
      await cacheSet(cacheKey, booking, 1800);

      return { success: true, booking };
    } catch (error) {
      console.error('Get booking details error:', error);
      throw error;
    }
  }

  /**
   * Get user bookings with pagination
   */
  static async getUserBookings(userId, page = 1, limit = 10) {
    try {
      const skip = (page - 1) * limit;

      const bookings = await Booking.find({ userId })
        .sort({ bookingDateTime: -1 })
        .skip(skip)
        .limit(limit)
        .populate('movieId', 'title poster')
        .populate('showId', 'startTime language format');

      const total = await Booking.countDocuments({ userId });

      return {
        success: true,
        bookings,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('Get user bookings error:', error);
      throw error;
    }
  }
}

module.exports = BookingService;
