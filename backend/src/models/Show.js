const mongoose = require('mongoose');

const showSchema = new mongoose.Schema(
  {
    movieId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
      index: true,
    },
    screenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: true,
      index: true,
    },
    theaterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theater',
      required: true,
      index: true,
    },
    showDate: {
      type: Date,
      required: true,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: String,
    language: {
      type: String,
      enum: ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam'],
      required: true,
    },
    format: {
      type: String,
      enum: ['2D', '3D', 'IMAX', '4K'],
      required: true,
    },
    pricePerCategory: {
      normal: Number,
      premium: Number,
      vip: Number,
      recliner: Number,
    },
    totalSeats: Number,
    availableSeats: Number,
    bookedSeats: [
      {
        seatId: String,
        bookingId: mongoose.Schema.Types.ObjectId,
        bookedAt: Date,
      },
    ],
    lockedSeats: [
      {
        seatId: String,
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        lockedAt: Date,
        expiresAt: Date,
      },
    ],
    status: {
      type: String,
      enum: ['scheduled', 'live', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    cancellationReason: String,
    cancellationDate: Date,
  },
  {
    timestamps: true,
    indexes: [
      { movieId: 1, showDate: 1 },
      { theaterId: 1, showDate: 1 },
      { 'showDate': 1, 'status': 1 },
      { createdAt: -1 },
    ],
  }
);

module.exports = mongoose.model('Show', showSchema);
