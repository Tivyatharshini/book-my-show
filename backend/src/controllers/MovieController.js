const Movie = require('../models/Movie');
const { CustomError } = require('../middleware/errorHandler');
const { cacheSet, cacheGet, cacheDelete } = require('../../config/redis');

class MovieController {
  static async getAllMovies(req, res, next) {
    try {
      const { page = 1, limit = 20, status = 'now_showing', genre, language } = req.query;
      const skip = (page - 1) * limit;

      const cacheKey = `movies:${status}:${genre || 'all'}:${language || 'all'}:${page}`;
      let cachedMovies = await cacheGet(cacheKey);

      if (cachedMovies) {
        return res.json(cachedMovies);
      }

      const filter = { status };
      if (genre) filter.genre = genre;
      if (language) filter.language = language;

      const movies = await Movie.find(filter)
        .sort({ isPopular: -1, releaseDate: -1 })
        .skip(skip)
        .limit(parseInt(limit));

      const total = await Movie.countDocuments(filter);

      const result = {
        success: true,
        movies,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      };

      // Cache for 1 hour
      await cacheSet(cacheKey, result, 3600);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async getMovieById(req, res, next) {
    try {
      const { movieId } = req.params;

      const cacheKey = `movie:${movieId}`;
      let cachedMovie = await cacheGet(cacheKey);

      if (cachedMovie) {
        return res.json({ success: true, movie: cachedMovie });
      }

      const movie = await Movie.findById(movieId);

      if (!movie) {
        throw new CustomError('Movie not found', 404);
      }

      // Cache for 1 hour
      await cacheSet(cacheKey, movie, 3600);

      res.json({ success: true, movie });
    } catch (error) {
      next(error);
    }
  }

  static async searchMovies(req, res, next) {
    try {
      const { q, page = 1, limit = 20 } = req.query;

      if (!q || q.length < 2) {
        throw new CustomError('Search query must be at least 2 characters', 400);
      }

      const skip = (page - 1) * limit;

      const movies = await Movie.find(
        { $text: { $search: q } },
        { score: { $meta: 'textScore' } }
      )
        .sort({ score: { $meta: 'textScore' } })
        .skip(skip)
        .limit(parseInt(limit));

      const total = await Movie.countDocuments({ $text: { $search: q } });

      res.json({
        success: true,
        movies,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async getGenres(req, res, next) {
    try {
      const cacheKey = 'genres';
      let genres = await cacheGet(cacheKey);

      if (genres) {
        return res.json({ success: true, genres });
      }

      genres = await Movie.distinct('genre');

      // Cache for 24 hours
      await cacheSet(cacheKey, genres, 86400);

      res.json({ success: true, genres });
    } catch (error) {
      next(error);
    }
  }

  static async getLanguages(req, res, next) {
    try {
      const cacheKey = 'languages';
      let languages = await cacheGet(cacheKey);

      if (languages) {
        return res.json({ success: true, languages });
      }

      languages = await Movie.distinct('language');

      // Cache for 24 hours
      await cacheSet(cacheKey, languages, 86400);

      res.json({ success: true, languages });
    } catch (error) {
      next(error);
    }
  }

  static async addMovieReview(req, res, next) {
    try {
      const { movieId } = req.params;
      const { rating, comment } = req.body;

      if (!rating || rating < 0 || rating > 10) {
        throw new CustomError('Rating must be between 0 and 10', 400);
      }

      const movie = await Movie.findByIdAndUpdate(
        movieId,
        {
          $push: {
            reviews: {
              userId: req.userId,
              rating,
              comment,
              createdAt: new Date(),
            },
          },
          $inc: { totalReviews: 1 },
        },
        { new: true }
      );

      if (!movie) {
        throw new CustomError('Movie not found', 404);
      }

      // Invalidate cache
      await cacheDelete(`movie:${movieId}`);

      res.json({ success: true, message: 'Review added', movie });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = MovieController;
