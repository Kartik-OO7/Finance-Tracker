const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const { asyncHandler } = require('../middleware/auth');

const monthRange = (month) => {
  const [y, m] = month.split('-').map(Number);
  return { $gte: new Date(Date.UTC(y, m - 1, 1)), $lt: new Date(Date.UTC(y, m, 1)) };
};

const clean = (b) => {
  const title = String(b.title || '').trim();
  const amount = Number(b.amount);
  const category = String(b.category || '').trim();
  const date = new Date(b.date);
  let error = null;
  if (!title) error = 'Title is required';
  else if (!(amount > 0)) error = 'Amount must be greater than 0';
  else if (!['income', 'expense'].includes(b.type)) error = 'Type must be income or expense';
  else if (!category) error = 'Category is required';
  else if (isNaN(date)) error = 'A valid date is required';
  return { error, data: { title, amount, type: b.type, category, date } };
};

exports.list = asyncHandler(async (req, res) => {
  const { type, category, month, from, to } = req.query;
  const q = { user: req.user.id };
  if (type) q.type = type;
  if (category) q.category = category;
  if (month) q.date = monthRange(month);
  if (from || to) q.date = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
  res.json(await Transaction.find(q).sort({ date: -1, createdAt: -1 }));
});

exports.create = asyncHandler(async (req, res) => {
  const { error, data } = clean(req.body);
  if (error) return res.status(400).json({ message: error });
  res.status(201).json(await Transaction.create({ ...data, user: req.user.id }));
});

exports.update = asyncHandler(async (req, res) => {
  const { error, data } = clean(req.body);
  if (error) return res.status(400).json({ message: error });
  const tx = await Transaction.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, data, { new: true });
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });
  res.json(tx);
});

exports.remove = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!tx) return res.status(404).json({ message: 'Transaction not found' });
  res.json({ message: 'Transaction deleted' });
});

// Dashboard data: always calculated fresh from the user's transactions
exports.summary = asyncHandler(async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : new Date().toISOString().slice(0, 7);
  const user = new mongoose.Types.ObjectId(req.user.id);
  const sum = (match, _id) => Transaction.aggregate([{ $match: match }, { $group: { _id, total: { $sum: '$amount' } } }]);
  const pick = (rows, key) => rows.find((r) => r._id === key)?.total || 0;

  const [y, m] = month.split('-').map(Number);
  const range = monthRange(month);
  const [all, monthly, cats, trendRows, recent] = await Promise.all([
    sum({ user }, '$type'),
    sum({ user, date: range }, '$type'),
    sum({ user, type: 'expense', date: range }, '$category'),
    sum({ user, date: { $gte: new Date(Date.UTC(y, m - 6, 1)), $lt: range.$lt } }, { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, t: '$type' }),
    Transaction.find({ user }).sort({ date: -1, createdAt: -1 }).limit(5),
  ]);

  const trend = [];
  for (let i = 5; i >= 0; i--) {
    const key = new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7);
    const get = (t) => trendRows.find((r) => r._id.m === key && r._id.t === t)?.total || 0;
    trend.push({ month: key, income: get('income'), expense: get('expense') });
  }

  const income = pick(all, 'income');
  const expense = pick(all, 'expense');
  res.json({
    month,
    balance: income - expense,
    income,
    expense,
    monthIncome: pick(monthly, 'income'),
    monthExpense: pick(monthly, 'expense'),
    byCategory: cats.map((c) => ({ category: c._id, total: c.total })).sort((a, b) => b.total - a.total),
    trend,
    recent,
  });
});
