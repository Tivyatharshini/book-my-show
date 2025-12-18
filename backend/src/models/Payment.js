const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'upi', 'netbanking', 'wallet', 'paypal'],
      required: true,
    },
    paymentGateway: {
      type: String,
      enum: ['stripe', 'razorpay', 'paypal'],
    },
    transactionId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    cardDetails: {
      last4Digits: String,
      cardBrand: String,
      cardholderName: String,
    },
    upiDetails: {
      upiId: String,
    },
    response: mongoose.Schema.Types.Mixed,
    errorMessage: String,
    retryCount: {
      type: Number,
      default: 0,
    },
    refund: {
      refundId: String,
      refundAmount: Number,
      refundStatus: String,
      refundDate: Date,
    },
  },
  {
    timestamps: true,
    indexes: [
      { bookingId: 1 },
      { userId: 1, createdAt: -1 },
      { transactionId: 1 },
      { status: 1 },
    ],
  }
);

module.exports = mongoose.model('Payment', paymentSchema);
