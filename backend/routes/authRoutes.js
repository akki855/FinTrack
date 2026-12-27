const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const auth = require('../controllers/authController');


router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Per-process limit for a single-server deployment.
function limit(max) {
  const attempts = new Map();
  setInterval(() => attempts.clear(), 600000).unref();
  return (req, res, next) => {
    const count = attempts.get(req.ip) || 0;
    if (count >= max) return res.status(429).json({ message: 'Too many attempts. Try again in 10 minutes.' });
    attempts.set(req.ip, count + 1);
    next();
  };
}

router.post('/register', limit(15), auth.registerUser);
router.post('/login', limit(30), auth.loginUser);
router.get('/getUser', protect, auth.getUserInfo);
router.post('/reset-password', limit(10), auth.resetPassword);
router.use('/assistant', require('./assistant'));
router.use('/monthlyReport', require('./monthlyReport'));
router.use('/budget', require('./budget'));
router.use('/notifications', require('./notifications'));
router.use('/transaction-actions', require('./transactionActions'));
router.use('/profile', require('./profile'));
router.use('/dues', require('./dues'));
router.use('/retention', require('./retention'));
module.exports = router;
