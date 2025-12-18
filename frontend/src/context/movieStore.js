import create from 'zustand';
import { movieService, theaterService } from '../services/api.services';

export const useMovieStore = create((set) => ({
  movies: [],
  selectedMovie: null,
  genres: [],
  languages: [],
  loading: false,
  error: null,

  fetchMovies: async (params = {}) => {
    set({ loading: true, error: null });
    try {
      const response = await movieService.getAllMovies(params);
      set({ movies: response.movies, loading: false });
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch movies';
      set({ error: message, loading: false });
      throw error;
    }
  },

  getMovieById: async (movieId) => {
    set({ loading: true, error: null });
    try {
      const response = await movieService.getMovieById(movieId);
      set({ selectedMovie: response.movie, loading: false });
      return response.movie;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch movie';
      set({ error: message, loading: false });
      throw error;
    }
  },

  searchMovies: async (query, params = {}) => {
    set({ loading: true, error: null });
    try {
      const response = await movieService.searchMovies(query, params);
      set({ movies: response.movies, loading: false });
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Search failed';
      set({ error: message, loading: false });
      throw error;
    }
  },

  fetchGenres: async () => {
    try {
      const response = await movieService.getGenres();
      set({ genres: response.genres });
      return response.genres;
    } catch (error) {
      console.error('Failed to fetch genres:', error);
    }
  },

  fetchLanguages: async () => {
    try {
      const response = await movieService.getLanguages();
      set({ languages: response.languages });
      return response.languages;
    } catch (error) {
      console.error('Failed to fetch languages:', error);
    }
  },

  addReview: async (movieId, reviewData) => {
    try {
      await movieService.addReview(movieId, reviewData);
      return { success: true };
    } catch (error) {
      throw error;
    }
  },
}));

export const useTheaterStore = create((set) => ({
  theaters: [],
  selectedTheater: null,
  shows: [],
  loading: false,
  error: null,

  fetchTheatersByMovie: async (params) => {
    set({ loading: true, error: null });
    try {
      const response = await theaterService.getTheatersByMovie(params);
      set({ theaters: response.theaters, loading: false });
      return response.theaters;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch theaters';
      set({ error: message, loading: false });
      throw error;
    }
  },

  getTheaterById: async (theaterId) => {
    set({ loading: true, error: null });
    try {
      const response = await theaterService.getTheaterById(theaterId);
      set({ selectedTheater: response.theater, loading: false });
      return response.theater;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch theater';
      set({ error: message, loading: false });
      throw error;
    }
  },

  fetchShowsByTheater: async (theaterId, params) => {
    set({ loading: true, error: null });
    try {
      const response = await theaterService.getShowsByTheater(theaterId, params);
      set({ shows: response.shows, loading: false });
      return response.shows;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch shows';
      set({ error: message, loading: false });
      throw error;
    }
  },

  fetchTheatersByCity: async (params) => {
    set({ loading: true, error: null });
    try {
      const response = await theaterService.getTheatersByCity(params);
      set({ theaters: response.theaters, loading: false });
      return response.theaters;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch theaters';
      set({ error: message, loading: false });
      throw error;
    }
  },
}));
