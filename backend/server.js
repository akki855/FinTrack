require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('node:path');
const connectDB = require('./config/db');

const app = express();
app.disable('x-powered-by');
app.use(cors({
  // origin: process.env.CLIENT_URL || 'http://localhost:5173',

  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'https://fin-track-rust-zeta.vercel.app',
    'https://fin-track-akki855.vercel.app'
],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
const mongoose = require('mongoose');
function available(req, res, next) {
  if (!req.app.locals.checkDB || mongoose.connection.readyState === 1) return next();
  res.set({'Retry-After':'5', 'Cache-Control':'no-store'});
  return res.status(503).json({success:false, message:'Database reconnecting. Please try again shortly.'});
}
app.use('/api', available);
app.get('/api/health', (req, res) => {
    res.set('Cache-Control', 'no-store');

    res.status(200).json({
        success: true,
        message: 'FinTrack server is running'
    });
});
app.use(express.urlencoded({ extended: false }));
app.use('/api', (req,res,next) => {
  res.set('Cache-Control','no-store');
  next();
});
app.use('/api/v1/auth',require('./routes/authRoutes'));
app.use('/api/v1/income',require('./routes/incomeRoutes'));
app.use('/api/v1/expense',require('./routes/expenseRoutes'));
app.use('/api/v1/dashboard',require('./routes/dashboardRoutes'));

// Support existing profile URLs. New profile photos are small JPEG thumbnails.
app.use('/uploads',express.static(path.join(__dirname,'uploads'),{
  setHeaders(res) {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
  }
}));
app.use((err,req,res,next)=>{
  if (res.headersSent) return next(err);
  if (err.type==='entity.parse.failed') return res.status(400).json({message:'Invalid JSON payload.'});
  if (err.status===413) return res.status(413).json({message:'Request is too large.'});
  res.status(500).json({message:'Unable to process the request.'});
});

if (require.main === module) {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) throw Error('Set MONGODB_URI and JWT_SECRET in backend/.env.');
  const port = process.env.PORT || 8000;
  app.locals.checkDB = true;
  app.listen(port, '0.0.0.0', () => {
    console.log('FinTrack API listening on port '+port);
    void connectDB();
  });
}
module.exports=app;
