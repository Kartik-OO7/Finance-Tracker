const jwt = require('jsonwebtoken');

// Wraps async controllers so errors reach the error handler
exports.asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

exports.protect = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not authorized, token missing' });
  try {
    req.user = { id: jwt.verify(token, process.env.JWT_SECRET).id };
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, please log in again' });
  }
};
