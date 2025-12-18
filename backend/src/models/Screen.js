const mongoose = require('mongoose');

const screenSchema = new mongoose.Schema(
  {
    screenNumber: {
      type: Number,
      required: true,
    },
    theaterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Theater',
      required: true,
      index: true,
    },
    screenName: {
      type: String,
      required: true,
    },
    capacity: {
      type: Number,
      required: true,
    },
    format: {
      type: String,
      enum: ['2D', '3D', 'IMAX', '4K'],
      default: '2D',
    },
    totalSeats: {
      type: Number,
      required: true,
    },
    seatLayout: [
      {
        row: String,
        seatNumber: Number,
        seatType: {
          type: String,
          enum: ['Normal', 'Premium', 'VIP', 'Recliner'],
          default: 'Normal',
        },
        price: Number,
        isActive: {
          type: Boolean,
          default: true,
        },
      },
    ],
    amenities: [String],
  },
  {
    timestamps: true,
    indexes: [{ theaterId: 1 }, { screenNumber: 1 }],
  }
);

module.exports = mongoose.model('Screen', screenSchema);
