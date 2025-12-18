const express = require('express');
const TheaterController = require('../controllers/TheaterController');

const router = express.Router();

// Public routes
router.get('/movie', TheaterController.getTheatersByMovie);
router.get('/city-movie', TheaterController.getTheatersByCityAndMovie);
router.get('/:theaterId', TheaterController.getTheaterById);
router.get('/:theaterId/shows', TheaterController.getShowsByTheater);

module.exports = router;
