import create from 'zustand';
import { authService } from '../services/api.services';

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,

  // Initialize auth state from localStorage
  initAuth: () => {
    const token = localStorage.getItem('authToken');
    if (token) {
      set({ isAuthenticated: true });
    }
  },

  register: async (userData) => {
    set({ loading: true, error: null });
    try {
      const response = await authService.register(userData);
      localStorage.setItem('authToken', response.token);
      localStorage.setItem('refreshToken', response.refreshToken);
      set({
        user: response.user,
        isAuthenticated: true,
        loading: false,
      });
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      set({ error: message, loading: false });
      throw error;
    }
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await authService.login({ email, password });
      localStorage.setItem('authToken', response.token);
      localStorage.setItem('refreshToken', response.refreshToken);
      set({
        user: response.user,
        isAuthenticated: true,
        loading: false,
      });
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      set({ error: message, loading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('authToken');
      localStorage.removeItem('refreshToken');
      set({
        user: null,
        isAuthenticated: false,
      });
    }
  },

  updateProfile: async (data) => {
    set({ loading: true, error: null });
    try {
      const response = await authService.updateProfile(data);
      set({ user: response.user, loading: false });
      return response;
    } catch (error) {
      const message = error.response?.data?.message || 'Update failed';
      set({ error: message, loading: false });
      throw error;
    }
  },

  addAddress: async (addressData) => {
    try {
      const response = await authService.addAddress(addressData);
      set({ user: response.user });
      return response;
    } catch (error) {
      throw error;
    }
  },

  removeAddress: async (addressId) => {
    try {
      const response = await authService.removeAddress(addressId);
      set({ user: response.user });
      return response;
    } catch (error) {
      throw error;
    }
  },
}));
