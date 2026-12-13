const User = require('../models/User');
const { verifyToken } = require('../utils/auth');

const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    const payload = token && verifyToken(token);

    if (!payload) {
      return res.status(401).json({ message: 'Please sign in to continue.' });
    }

    const user = await User.findById(payload.userId).select('tokenVersion');
    if (!user || (user.tokenVersion || 0) !== payload.tokenVersion) {
      return res.status(401).json({ message: 'Please sign in to continue.' });
    }

    req.userId = user.id;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = authenticate;
