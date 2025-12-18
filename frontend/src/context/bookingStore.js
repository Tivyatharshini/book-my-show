import create from 'zustand';
import { bookingService } from '../services/api.services';

export const useBookingStore = create((set, get) => ({
  bookingData: {
    movieId: null,
    showId: null,
    theaterId: null,
    screenId: null,
    seats: [],
    showDetails: null,
    movieDetails: null,
    theaterDetails: null,
  },
  
  lockedSeats: [],
  availableSeats: [],
  loading: false,
  error: null,
  seatLockExpiry: null,

  setMovieDetails: (movieId, movieDetails) =>
    set((state) => ({
      bookingData: {
        ...state.bookingData,
        movieId,
        movieDetails,
      },
    })),

  setShowDetails: (showId, theaterId, screenId, showDetails, theaterDetails) =>
    set((state) => ({
      bookingData: {
        ...state.bookingData,
        showId,
        theaterId,
        screenId,
        showDetails,
        theaterDetails,
      },
    })),

  setSeats: (seats) =>
    set((state) => ({
      bookingData: {
        ...state.bookingData,
        seats,
      },
    })),

  lockSeats: async (seats) => {
    set({ loading: true, error: null });
    try {
      const { bookingData } = get();
      const response = await bookingService.lockSeats({
        showId: bookingData.showId,
        seats,
        duration: 600000, // 10 minutes
      });

      set({
        lockedSeats: seats,
        seatLockExpiry: response.expiresAt,
        loading: false,
      });

      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to lock seats';
      set({ error: message, loading: false });
      throw error;
    }
  },

  unlockSeats: async () => {
    try {
      const { bookingData, lockedSeats } = get();
      await bookingService.unlockSeats({
        showId: bookingData.showId,
        seats: lockedSeats,
      });

      set({ lockedSeats: [], seatLockExpiry: null });
    } catch (error) {
      console.error('Failed to unlock seats:', error);
    }
  },

  fetchAvailableSeats: async () => {
    set({ loading: true, error: null });
    try {
      const { bookingData } = get();
      const response = await bookingService.getAvailableSeats(bookingData.showId);

      set({
        availableSeats: response.seats,
        loading: false,
      });

      return response.seats;
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch seats';
      set({ error: message, loading: false });
      throw error;
    }
  },

  createBooking: async (paymentData) => {
    set({ loading: true, error: null });
    try {
      const { bookingData } = get();
      const response = await bookingService.createBooking({
        movieId: bookingData.movieId,
        showId: bookingData.showId,
        theaterId: bookingData.theaterId,
        screenId: bookingData.screenId,
        seats: bookingData.seats,
        totalAmount: paymentData.totalAmount,
        discount: paymentData.discount || 0,
        couponCode: paymentData.couponCode,
        convenienceFee: paymentData.convenienceFee || 20,
        paymentMethod: paymentData.paymentMethod,
      });

      set({ loading: false });
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Booking failed';
      set({ error: message, loading: false });
      throw error;
    }
  },

  cancelBooking: async (bookingId, reason) => {
    set({ loading: true, error: null });
    try {
      const response = await bookingService.cancelBooking(bookingId, {
        cancellationReason: reason,
      });

      set({ loading: false });
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Cancellation failed';
      set({ error: message, loading: false });
      throw error;
    }
  },

  resetBooking: () =>
    set({
      bookingData: {
        movieId: null,
        showId: null,
        theaterId: null,
        screenId: null,
        seats: [],
        showDetails: null,
        movieDetails: null,
        theaterDetails: null,
      },
      lockedSeats: [],
      availableSeats: [],
      seatLockExpiry: null,
      error: null,
    }),
}));
