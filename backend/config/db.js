const mongoose = require('mongoose');

// Mongoose reconnects after an established connection drops. Initial
// connection failures need a separate retry loop.
async function connectDB(driver = mongoose, wait = ms => new Promise(resolve => setTimeout(resolve, ms))) {
  const db = driver.connection;
  db.on('connected', () => console.log('MongoDB connected'));
  db.on('disconnected', () => console.warn('MongoDB disconnected'));
  db.on('error', err => console.error('MongoDB error', err.name));
  let delay = 2000;
  for (;;) {
    try {
      await driver.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        heartbeatFrequencyMS: 5000
      });
      return;
    } catch (err) {
      console.warn('MongoDB startup failure', err.name, 'retry in ms', delay);
      await wait(delay);
      delay = Math.min(delay * 2, 30000);
    }
  }
}

module.exports = connectDB;
