const mongoose = require('mongoose');

const theaterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Theater name is required'],
      trim: true,
      index: true,
    },
    description: String,
    address: {
      street: {
        type: String,
        required: true,
      },
      city: {
        type: String,
        required: true,
        index: true,
      },
      state: {
        type: String,
        required: true,
      },
      postalCode: String,
      country: {
        type: String,
        default: 'India',
      },
      coordinates: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point',
        },
        coordinates: {
          type: [Number],
          required: true,
        },
      },
    },
    phone: String,
    email: String,
    website: String,
    amenities: [
      {
        type: String,
        enum: [
          'Parking',
          'Food Court',
          'Wheelchair Access',
          'Disabled Parking',
          'AC',
          'Recliner Seats',
          'Dolby Atmos',
          'Premium Recliners',
        ],
      },
    ],
    screens: [
      {
        screenId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Screen',
        },
      },
    ],
    chainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TheaterChain',
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    indexes: [
      { name: 1 },
      { 'address.city': 1 },
      { isActive: 1 },
      { 'address.coordinates': '2dsphere' },
    ],
  }
);

module.exports = mongoose.model('Theater', theaterSchema);
