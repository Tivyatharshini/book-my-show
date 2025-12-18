const { verifyToken } = require('../utils/jwt');

const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No authentication token provided',
      });
    }

    const decoded = verifyToken(token);
    req.userId = decoded.userId;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: error.message || 'Authentication failed',
    });
  }
};

const adminAuth = async (req, res, next) => {
  try {
    auth(req, res, async () => {
      const User = require('../models/User');
      const user = await User.findById(req.userId);

      if (!user || user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required',
        });
      }

      next();
    });
  } catch (error) {
    res.status(403).json({
      success: false,
      message: 'Authorization failed',
    });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (token) {
      try {
        const decoded = verifyToken(token);
        req.userId = decoded.userId;
        req.user = decoded;
      } catch (error) {
        // Token is invalid, but optional so continue
      }
    }

    next();
  } catch (error) {
    next();
  }
};

module.exports = { auth, adminAuth, optionalAuth };
