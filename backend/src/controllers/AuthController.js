const AuthService = require('../services/AuthService');
const { CustomError } = require('../middleware/errorHandler');

class AuthController {
  static async register(req, res, next) {
    try {
      const { email, phone, firstName, lastName, password, confirmPassword } = req.body;

      // Validation
      if (!email || !firstName || !lastName || !password) {
        throw new CustomError('Missing required fields', 400);
      }

      if (password !== confirmPassword) {
        throw new CustomError('Passwords do not match', 400);
      }

      if (password.length < 6) {
        throw new CustomError('Password must be at least 6 characters', 400);
      }

      const result = await AuthService.register({
        email,
        phone,
        firstName,
        lastName,
        password,
      });

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw new CustomError('Email and password are required', 400);
      }

      const result = await AuthService.login(email, password);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const result = await AuthService.getProfile(req.userId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const result = await AuthService.updateProfile(req.userId, req.body);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async addSavedAddress(req, res, next) {
    try {
      const result = await AuthService.addSavedAddress(req.userId, req.body);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async removeSavedAddress(req, res, next) {
    try {
      const { addressId } = req.params;
      const result = await AuthService.removeSavedAddress(req.userId, addressId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async logout(req, res, next) {
    try {
      const result = await AuthService.logout(req.userId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;
