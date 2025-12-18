const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Movie title is required'],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
    },
    duration: {
      type: Number,
      required: [true, 'Duration is required'],
    },
    genre: [
      {
        type: String,
        enum: [
          'Action',
          'Comedy',
          'Drama',
          'Horror',
          'Romance',
          'Sci-Fi',
          'Thriller',
          'Animation',
          'Adventure',
          'Mystery',
        ],
      },
    ],
    language: [
      {
        type: String,
        enum: ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam'],
      },
    ],
    format: [
      {
        type: String,
        enum: ['2D', '3D', 'IMAX', '4K'],
      },
    ],
    releaseDate: {
      type: Date,
      required: true,
      index: true,
    },
    endDate: Date,
    rating: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    censorRating: {
      type: String,
      enum: ['U', 'UA', 'A', 'S'],
      required: true,
    },
    poster: {
      type: String,
      required: true,
    },
    backdrop: String,
    trailer: String,
    cast: [
      {
        name: String,
        role: String,
        image: String,
      },
    ],
    crew: [
      {
        name: String,
        role: String,
        image: String,
      },
    ],
    reviews: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        rating: Number,
        comment: String,
        createdAt: Date,
      },
    ],
    totalReviews: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['upcoming', 'now_showing', 'expired'],
      default: 'upcoming',
      index: true,
    },
    isPopular: {
      type: Boolean,
      default: false,
      index: true,
    },
    tags: [String],
  },
  {
    timestamps: true,
    indexes: [
      { title: 1 },
      { releaseDate: 1 },
      { status: 1 },
      { isPopular: 1 },
      { genre: 1 },
      { language: 1 },
      { createdAt: -1 },
    ],
  }
);

// Full-text search index
movieSchema.index({ title: 'text', description: 'text', genre: 'text' });

module.exports = mongoose.model('Movie', movieSchema);
