const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Category = require('../models/Category');
const { asyncHandler } = require('../middleware/auth');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const payload = (u) => ({ token: sign(u._id), user: { id: u._id, name: u.name, email: u.email } });
const emailOk = (e) => /^\S+@\S+\.\S+$/.test(e || '');

const DEFAULTS = [
  ...['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health'].map((name) => ({ name, type: 'expense' })),
  ...['Salary', 'Freelance', 'Other'].map((name) => ({ name, type: 'income' })),
];

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim()) return res.status(400).json({ message: 'Name is required' });
  if (!emailOk(email)) return res.status(400).json({ message: 'Enter a valid email address' });
  if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'This email is already registered' });

  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  await Category.insertMany(DEFAULTS.map((c) => ({ ...c, user: user._id })));
  res.status(201).json(payload(user));
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!emailOk(email) || !password) return res.status(400).json({ message: 'Email and password are required' });
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Incorrect email or password' });
  res.json(payload(user));
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  if (!user) return res.status(401).json({ message: 'User not found' });
  res.json({ user: { id: user._id, name: user.name, email: user.email } });
});
