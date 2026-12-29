const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  const deny = () => res.status(401).json({ message: 'Please sign in again.' });
  const token = req.headers.authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return deny();
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!claims || !claims.id) return deny();
  } catch { return deny(); }
  try {
    const user = await User.findById(claims.id).select('-password');
    if (!user || (claims.version ?? 0) !== (user.sessionVersion ?? 0)) return deny();
    req.user = user;
  } catch (err) {
    if (err.name === 'CastError') return deny();
    console.error('Session lookup failed', err.name);
    return res.status(503).json({message:'Session lookup unavailable. Please retry.'});
  }
  return next();
};
