const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');

function newCode() {
  return crypto.randomBytes(16).toString('hex').toUpperCase().match(/.{4}/g).join('-');
}

function digest(code) {
  return crypto.createHash('sha256').update(code.replace(/[\s-]/g, '').toUpperCase()).digest('hex');
}

function profile({ _id, fullName, email, profileImageUrl, createdAt, updatedAt }) {
  return { _id, fullName, email, profileImageUrl, createdAt, updatedAt };
}

function session(res, user, recoveryCode, status = 200) {
  const token = jwt.sign({ id: user._id, version: user.sessionVersion ?? 0 },
    process.env.JWT_SECRET, { expiresIn: '24h' });
  return res.status(status).json({ id: user._id, user: profile(user), token, recoveryCode });
}

const validEmail = email => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.length <= 320;
const validPassword = value => typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72;
const invalid = res => res.status(400).json({ message: 'Use at least 8 characters and at most 72 UTF-8 bytes for the password.' });
const failure = res => res.status(500).json({ message: 'Could not complete the request. Please try again.' });

exports.registerUser = async (req, res) => {
  const { fullName, email, password, profileImageUrl } = req.body || {};
  if (typeof fullName !== 'string' || !fullName.trim() || !validEmail(email)) {
    return res.status(400).json({ message: 'Enter your name and email.' });
  }
  if (!validPassword(password)) return invalid(res);
  if (profileImageUrl != null && profileImageUrl !== '' && !require('../photo')(profileImageUrl)) return res.status(400).json({message:'Invalid image.'});
  try {
    const code = newCode();
    const user = await User.create({
      fullName: fullName.trim(), email: email.trim(), password, profileImageUrl,
      recoveryHash: digest(code)
    });
    return session(res, user, code, 201);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'User already exists' });
    return failure(res);
  }
};

exports.loginUser = async (req, res) => {
  const { email, password, replaceCode } = req.body || {};
  const deny = () => res.status(400).json({ message: 'Invalid email or password.' });
  if (!validEmail(email) || typeof password !== 'string' || !password) return deny();
  try {
    const user = await User.findOne({ email: email.trim() }).select('+recoveryHash');
    if (!user || !(await user.comparePassword(password))) return deny();
    let code;
    if (!user.recoveryHash || replaceCode === true) {
      code = newCode();
      const result = await User.updateOne({
        _id: user._id, password: user.password, recoveryHash: user.recoveryHash ?? null
      }, { $set: { recoveryHash: digest(code) } });
      if (!result.modifiedCount) return res.status(409).json({ message: 'Account changed. Sign in again.' });
    }
    return session(res, user, code);
  } catch { return failure(res); }
};

exports.getUserInfo = (req, res) => res.json(profile(req.user));

exports.resetPassword = async (req, res) => {
  const { email, code, password } = req.body || {};
  const deny = () => res.status(400).json({ message: 'Email or recovery code is incorrect, or the code was already used.' });
  if (!validPassword(password)) return invalid(res);
  if (!validEmail(email) || typeof code !== 'string' || code.length > 80 ||
      !/^[a-f0-9]{32}$/i.test(code.replace(/[\s-]/g, ''))) return deny();
  try {
    const filter = { email: email.trim(), recoveryHash: digest(code) };
    if (!(await User.exists(filter))) return deny();

    const hash = await bcrypt.hash(password, 10);
    const result = await User.updateOne(filter, {
      $set: { password: hash }, $unset: { recoveryHash: 1 }, $inc: { sessionVersion: 1 }
    });
    if (!result.modifiedCount) return deny();
    return res.json({ message: 'Password changed. Sign in with your new password.' });
  } catch { return failure(res); }
};
