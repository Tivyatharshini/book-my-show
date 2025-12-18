const express = require('express');
const MovieController = require('../controllers/MovieController');
const { auth, optionalAuth } = require('../middleware/auth');
const { searchLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Public routes
router.get('/', MovieController.getAllMovies);
router.get('/search', searchLimiter, MovieController.searchMovies);
router.get('/genres', MovieController.getGenres);
router.get('/languages', MovieController.getLanguages);
router.get('/:movieId', MovieController.getMovieById);

// Protected routes
router.post('/:movieId/reviews', auth, MovieController.addMovieReview);

module.exports = router;
