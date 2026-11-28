const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const { asyncHandler } = require('../middleware/auth');

const valid = (m) => /^\d{4}-\d{2}$/.test(m || '');

const status = async (userId, month) => {
  const [y, m] = month.split('-').map(Number);
  const range = { $gte: new Date(Date.UTC(y, m - 1, 1)), $lt: new Date(Date.UTC(y, m, 1)) };
  const [budget, spentRows] = await Promise.all([
    Budget.findOne({ user: userId, month }),
    Transaction.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId), type: 'expense', date: range } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);
  const amount = budget?.amount || 0;
  const spent = spentRows[0]?.total || 0;
  return { month, amount, spent, remaining: amount - spent };
};

exports.get = asyncHandler(async (req, res) => {
  const month = valid(req.query.month) ? req.query.month : new Date().toISOString().slice(0, 7);
  res.json(await status(req.user.id, month));
});

exports.set = asyncHandler(async (req, res) => {
  const { month } = req.body;
  const amount = Number(req.body.amount);
  if (!valid(month)) return res.status(400).json({ message: 'A valid month is required' });
  if (!(amount >= 0)) return res.status(400).json({ message: 'Budget must be 0 or more' });
  await Budget.findOneAndUpdate({ user: req.user.id, month }, { amount }, { upsert: true, new: true });
  res.json(await status(req.user.id, month));
});
