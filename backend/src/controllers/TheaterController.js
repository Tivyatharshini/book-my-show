const Theater = require('../models/Theater');
const Show = require('../models/Show');
const { CustomError } = require('../middleware/errorHandler');
const { cacheSet, cacheGet, cacheDelete } = require('../../config/redis');

class TheaterController {
  static async getTheatersByMovie(req, res, next) {
    try {
      const { movieId, date, city } = req.query;

      if (!movieId || !date) {
        throw new CustomError('Movie ID and date are required', 400);
      }

      const cacheKey = `theaters:${movieId}:${date}:${city || 'all'}`;
      let cachedTheaters = await cacheGet(cacheKey);

      if (cachedTheaters) {
        return res.json(cachedTheaters);
      }

      const showDate = new Date(date);
      const startOfDay = new Date(showDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(showDate.setHours(23, 59, 59, 999));

      const filter = {
        movieId,
        showDate: { $gte: startOfDay, $lte: endOfDay },
        status: { $ne: 'cancelled' },
      };

      const shows = await Show.find(filter)
        .populate('theaterId')
        .populate('screenId');

      // Group shows by theater
      const theaterMap = new Map();
      shows.forEach((show) => {
        const theaterId = show.theaterId._id.toString();
        if (!theaterMap.has(theaterId)) {
          theaterMap.set(theaterId, {
            theater: show.theaterId,
            shows: [],
          });
        }
        theaterMap.get(theaterId).shows.push(show);
      });

      const result = Array.from(theaterMap.values()).map((item) => ({
        ...item.theater.toObject(),
        shows: item.shows,
      }));

      const response = {
        success: true,
        theaters: result,
        count: result.length,
      };

      // Cache for 30 minutes
      await cacheSet(cacheKey, response, 1800);

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  static async getTheaterById(req, res, next) {
    try {
      const { theaterId } = req.params;

      const cacheKey = `theater:${theaterId}`;
      let cachedTheater = await cacheGet(cacheKey);

      if (cachedTheater) {
        return res.json({ success: true, theater: cachedTheater });
      }

      const theater = await Theater.findById(theaterId).populate('screens');

      if (!theater) {
        throw new CustomError('Theater not found', 404);
      }

      // Cache for 1 hour
      await cacheSet(cacheKey, theater, 3600);

      res.json({ success: true, theater });
    } catch (error) {
      next(error);
    }
  }

  static async getShowsByTheater(req, res, next) {
    try {
      const { theaterId, movieId, date } = req.query;

      if (!theaterId) {
        throw new CustomError('Theater ID is required', 400);
      }

      const cacheKey = `shows:${theaterId}:${movieId || 'all'}:${date || 'all'}`;
      let cachedShows = await cacheGet(cacheKey);

      if (cachedShows) {
        return res.json(cachedShows);
      }

      const filter = { theaterId };

      if (movieId) filter.movieId = movieId;

      if (date) {
        const showDate = new Date(date);
        const startOfDay = new Date(showDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(showDate.setHours(23, 59, 59, 999));
        filter.showDate = { $gte: startOfDay, $lte: endOfDay };
      }

      filter.status = { $ne: 'cancelled' };

      const shows = await Show.find(filter)
        .populate('movieId')
        .populate('screenId')
        .sort({ startTime: 1 });

      const response = {
        success: true,
        shows,
        count: shows.length,
      };

      // Cache for 30 minutes
      await cacheSet(cacheKey, response, 1800);

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  static async getTheatersByCityAndMovie(req, res, next) {
    try {
      const { city, movieId, date } = req.query;

      if (!city || !movieId || !date) {
        throw new CustomError('City, movie ID, and date are required', 400);
      }

      const cacheKey = `theaters:city:${city}:${movieId}:${date}`;
      let cachedResult = await cacheGet(cacheKey);

      if (cachedResult) {
        return res.json(cachedResult);
      }

      const showDate = new Date(date);
      const startOfDay = new Date(showDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(showDate.setHours(23, 59, 59, 999));

      const shows = await Show.find({
        movieId,
        showDate: { $gte: startOfDay, $lte: endOfDay },
        status: { $ne: 'cancelled' },
      })
        .populate({
          path: 'theaterId',
          match: { 'address.city': city },
        })
        .populate('screenId');

      // Filter out shows where theater is null (city didn't match)
      const filteredShows = shows.filter((s) => s.theaterId);

      // Group by theater
      const theaterMap = new Map();
      filteredShows.forEach((show) => {
        const theaterId = show.theaterId._id.toString();
        if (!theaterMap.has(theaterId)) {
          theaterMap.set(theaterId, {
            theater: show.theaterId,
            shows: [],
          });
        }
        theaterMap.get(theaterId).shows.push(show);
      });

      const result = Array.from(theaterMap.values()).map((item) => ({
        ...item.theater.toObject(),
        shows: item.shows,
      }));

      const response = {
        success: true,
        city,
        theaters: result,
        count: result.length,
      };

      // Cache for 30 minutes
      await cacheSet(cacheKey, response, 1800);

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = TheaterController;
