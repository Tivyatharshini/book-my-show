import apiClient from './api';

export const movieService = {
  getAllMovies: (params) => apiClient.get('/movies', { params }),
  
  getMovieById: (movieId) => apiClient.get(`/movies/${movieId}`),
  
  searchMovies: (query, params) => 
    apiClient.get('/movies/search', { params: { q: query, ...params } }),
  
  getGenres: () => apiClient.get('/movies/genres'),
  
  getLanguages: () => apiClient.get('/movies/languages'),
  
  addReview: (movieId, data) => 
    apiClient.post(`/movies/${movieId}/reviews`, data),
};

export const theaterService = {
  getTheatersByMovie: (params) => 
    apiClient.get('/theaters/movie', { params }),
  
  getTheaterById: (theaterId) => 
    apiClient.get(`/theaters/${theaterId}`),
  
  getShowsByTheater: (theaterId, params) => 
    apiClient.get(`/theaters/${theaterId}/shows`, { params }),
  
  getTheatersByCity: (params) => 
    apiClient.get('/theaters/city-movie', { params }),
};

export const bookingService = {
  lockSeats: (data) => apiClient.post('/bookings/lock-seats', data),
  
  unlockSeats: (data) => apiClient.post('/bookings/unlock-seats', data),
  
  getAvailableSeats: (showId) => 
    apiClient.get(`/bookings/available-seats/${showId}`),
  
  createBooking: (data) => apiClient.post('/bookings', data),
  
  getBookingDetails: (bookingId) => 
    apiClient.get(`/bookings/${bookingId}`),
  
  getUserBookings: (params) => 
    apiClient.get('/bookings', { params }),
  
  cancelBooking: (bookingId, data) => 
    apiClient.delete(`/bookings/${bookingId}`, { data }),
};

export const authService = {
  register: (data) => apiClient.post('/auth/register', data),
  
  login: (data) => apiClient.post('/auth/login', data),
  
  getProfile: () => apiClient.get('/auth/profile'),
  
  updateProfile: (data) => apiClient.put('/auth/profile', data),
  
  addAddress: (data) => apiClient.post('/auth/address', data),
  
  removeAddress: (addressId) => 
    apiClient.delete(`/auth/address/${addressId}`),
  
  logout: () => apiClient.post('/auth/logout'),
};
