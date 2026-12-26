const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  const deny = () => res.status(401).json({ message: 'Please sign in again.' });
  const token = req.headers.authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return deny();
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(claims.id).select('-password');
    if (!user || (claims.version ?? 0) !== (user.sessionVersion ?? 0)) return deny();
    req.user = user;
  } catch { return deny(); }
  return next();
};
