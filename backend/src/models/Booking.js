const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingNumber: {
      type: String,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    movieId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
      index: true,
    },
    showId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Show',
      required: true,
      index: true,
    },
    theaterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theater',
      required: true,
      index: true,
    },
    screenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: true,
    },
    seats: [
      {
        seatId: String,
        seatNumber: Number,
        row: String,
        seatType: String,
        price: Number,
      },
    ],
    numberOfTickets: Number,
    totalAmount: {
      type: Number,
      required: true,
    },
    discount: {
      type: Number,
      default: 0,
    },
    couponCode: String,
    convenienceFee: {
      type: Number,
      default: 0,
    },
    finalAmount: {
      type: Number,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'upi', 'netbanking', 'wallet', 'paypal'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    transactionId: String,
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'expired'],
      default: 'confirmed',
      index: true,
    },
    bookingDateTime: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expiryTime: Date,
    cancellationDateTime: Date,
    cancellationReason: String,
    refundAmount: Number,
    refundStatus: {
      type: String,
      enum: ['pending', 'processed', 'failed'],
      default: 'pending',
    },
    refundTransactionId: String,
    guestDetails: {
      email: String,
      phone: String,
      name: String,
    },
  },
  {
    timestamps: true,
    indexes: [
      { bookingNumber: 1 },
      { userId: 1, createdAt: -1 },
      { showId: 1 },
      { paymentStatus: 1 },
      { status: 1 },
      { bookingDateTime: -1 },
    ],
  }
);

// Pre-save hook to generate booking number
bookingSchema.pre('save', async function (next) {
  if (this.isNew && !this.bookingNumber) {
    const count = await this.constructor.countDocuments();
    this.bookingNumber = `BMS${Date.now()}${count + 1}`;
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
