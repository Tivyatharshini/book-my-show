import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../context/authStore';

export const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    window.location.href = '/';
  };

  return (
    <nav className="sticky top-0 z-50 bg-gradient-to-r from-red-600 to-red-700 shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <span className="text-2xl font-bold text-white">🎬 BookMyShow</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-6">
            <Link
              to="/movies"
              className="text-white hover:text-gray-200 transition"
            >
              Movies
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/bookings"
                  className="text-white hover:text-gray-200 transition"
                >
                  My Bookings
                </Link>
                <Link
                  to="/profile"
                  className="text-white hover:text-gray-200 transition"
                >
                  Profile
                </Link>
              </>
            )}
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <span className="text-white text-sm">{user?.firstName}</span>
                <button
                  onClick={handleLogout}
                  className="bg-white text-red-600 px-4 py-2 rounded font-semibold hover:bg-gray-100 transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-white hover:text-gray-200 transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-white text-red-600 px-4 py-2 rounded font-semibold hover:bg-gray-100 transition"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
