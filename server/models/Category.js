const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['income', 'expense'], default: 'expense' },
});
schema.index({ user: 1, name: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Category', schema);
