const Category = require('../models/Category');
const { asyncHandler } = require('../middleware/auth');

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.list = asyncHandler(async (req, res) => {
  res.json(await Category.find({ user: req.user.id }).sort({ type: 1, name: 1 }));
});

exports.create = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const type = req.body.type === 'income' ? 'income' : 'expense';
  if (!name) return res.status(400).json({ message: 'Category name is required' });
  if (name.length > 30) return res.status(400).json({ message: 'Category name is too long (max 30 characters)' });
  const exists = await Category.findOne({ user: req.user.id, type, name: new RegExp(`^${escapeRe(name)}$`, 'i') });
  if (exists) return res.status(409).json({ message: 'You already have this category' });
  res.status(201).json(await Category.create({ user: req.user.id, name, type }));
});

exports.remove = asyncHandler(async (req, res) => {
  const cat = await Category.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!cat) return res.status(404).json({ message: 'Category not found' });
  res.json({ message: 'Category deleted' });
});
