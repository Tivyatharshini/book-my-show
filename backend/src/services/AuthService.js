const User = require('../models/User');
const { generateToken, generateRefreshToken } = require('../utils/jwt');
const { cacheSet, cacheGet, cacheDelete } = require('../../config/redis');

class AuthService {
  /**
   * User registration
   */
  static async register(userData) {
    try {
      const { email, phone, firstName, lastName, password } = userData;

      // Check if user exists
      const existingUser = await User.findOne({
        $or: [{ email }, { phone }],
      });

      if (existingUser) {
        throw new Error('User already exists with this email or phone');
      }

      // Create new user
      const user = new User({
        firstName,
        lastName,
        email,
        phone,
        password,
      });

      await user.save();

      const token = generateToken(user._id);
      const refreshToken = generateRefreshToken(user._id);

      // Cache user data
      await cacheSet(`user:${user._id}`, user.toJSON(), 3600);

      return {
        success: true,
        message: 'User registered successfully',
        user: user.toJSON(),
        token,
        refreshToken,
      };
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  /**
   * User login
   */
  static async login(email, password) {
    try {
      const user = await User.findOne({ email }).select('+password');

      if (!user) {
        throw new Error('Invalid email or password');
      }

      if (user.status !== 'active') {
        throw new Error('Account is inactive or suspended');
      }

      const isPasswordValid = await user.comparePassword(password);

      if (!isPasswordValid) {
        throw new Error('Invalid email or password');
      }

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      const token = generateToken(user._id);
      const refreshToken = generateRefreshToken(user._id);

      // Cache user data
      await cacheSet(`user:${user._id}`, user.toJSON(), 3600);

      return {
        success: true,
        message: 'Login successful',
        user: user.toJSON(),
        token,
        refreshToken,
      };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  /**
   * Get user profile
   */
  static async getProfile(userId) {
    try {
      const cacheKey = `user:${userId}`;
      let user = await cacheGet(cacheKey);

      if (user) {
        return { success: true, user };
      }

      user = await User.findById(userId);

      if (!user) {
        throw new Error('User not found');
      }

      // Cache user data
      await cacheSet(cacheKey, user.toJSON(), 3600);

      return { success: true, user: user.toJSON() };
    } catch (error) {
      console.error('Get profile error:', error);
      throw error;
    }
  }

  /**
   * Update user profile
   */
  static async updateProfile(userId, updateData) {
    try {
      const allowedFields = ['firstName', 'lastName', 'phone', 'avatar', 'preferences'];
      const updateBody = {};

      allowedFields.forEach((field) => {
        if (updateData[field] !== undefined) {
          updateBody[field] = updateData[field];
        }
      });

      const user = await User.findByIdAndUpdate(userId, updateBody, {
        new: true,
        runValidators: true,
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Invalidate cache
      await cacheDelete(`user:${userId}`);

      return { success: true, message: 'Profile updated', user: user.toJSON() };
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  }

  /**
   * Add saved address
   */
  static async addSavedAddress(userId, addressData) {
    try {
      const user = await User.findByIdAndUpdate(
        userId,
        {
          $push: { savedAddresses: addressData },
        },
        { new: true }
      );

      if (!user) {
        throw new Error('User not found');
      }

      // Invalidate cache
      await cacheDelete(`user:${userId}`);

      return { success: true, message: 'Address saved', user: user.toJSON() };
    } catch (error) {
      console.error('Add address error:', error);
      throw error;
    }
  }

  /**
   * Remove saved address
   */
  static async removeSavedAddress(userId, addressId) {
    try {
      const user = await User.findByIdAndUpdate(
        userId,
        {
          $pull: { savedAddresses: { _id: addressId } },
        },
        { new: true }
      );

      if (!user) {
        throw new Error('User not found');
      }

      // Invalidate cache
      await cacheDelete(`user:${userId}`);

      return { success: true, message: 'Address removed', user: user.toJSON() };
    } catch (error) {
      console.error('Remove address error:', error);
      throw error;
    }
  }

  /**
   * Logout (mainly for frontend to clear tokens)
   */
  static async logout(userId) {
    try {
      // Invalidate user cache
      await cacheDelete(`user:${userId}`);

      return { success: true, message: 'Logout successful' };
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }
}

module.exports = AuthService;
