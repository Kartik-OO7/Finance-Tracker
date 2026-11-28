const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: String, required: true }, // YYYY-MM
  amount: { type: Number, required: true, min: 0 },
});
schema.index({ user: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Budget', schema);
