const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const schema = new mongoose.Schema({
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  profileImageUrl: { type: String, default: null },
  recoveryHash: { type: String, select: false },
  sessionVersion: { type: Number, default: 0 }
}, { timestamps: true });

schema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10);
});

schema.methods.comparePassword = function (value) {
  return bcrypt.compare(value, this.password);
};

module.exports = mongoose.model('User', schema);
