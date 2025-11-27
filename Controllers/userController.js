import User from '../Model/User.js';
import asyncHandler from '../utils/asyncHandler.js';

// GET /api/users - admin only - with basic filtering
export const listUsers = asyncHandler(async (req, res) => {

  const { q, state, city, page = 1, limit = 20 } = req.query;

  const filter = {};

  if (q) filter.$or = [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }];
  if (state) filter.state = state;
  if (city) filter.city = city;
  
  const skip = (Number(page) - 1) * Number(limit);
  const users = await User.find(filter).select('-passwordHash -refreshTokens').skip(skip).limit(Number(limit)).sort({ createdAt: -1 });
  const total = await User.countDocuments(filter);
  res.json({ total, page: Number(page), limit: Number(limit), users });
});

// GET /api/users/:id
export const getUser = asyncHandler(async (req, res) => {

  const { id } = req.params;

  const user = await User.findById(id).select('-passwordHash -refreshTokens');

  if (!user) return res.status(404).json({ message: 'User not found' });

  // owner or admin can view
  if (req.user.role !== 'admin' && req.user._id.toString() !== id) return res.status(403).json({ message: 'Forbidden' });
  res.json(user);

});

// PUT /api/users/:id
export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const allowed = ['name','email','phone','address','state','city','country','pincode','role'];
  const updates = {};
  for (const k of allowed) if (req.body[k] !== undefined) updates[k] = req.body[k];
  if (req.file) updates.profile_image = `/uploads/${req.file.filename}`;

  // only admin can update role; only owner or admin can update profile
  if (updates.role && req.user.role !== 'admin') delete updates.role;

  const user = await User.findById(id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (req.user.role !== 'admin' && req.user._id.toString() !== id) return res.status(403).json({ message: 'Forbidden' });

  Object.assign(user, updates);
  await user.save();
  res.json(user.toJSON());
});

// DELETE /api/users/:id
export const deleteUser = asyncHandler(async (req, res) => {

  const { id } = req.params;

  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
  const user = await User.findById(id);

  if (!user) return res.status(404).json({ message: 'User not found' });
  await user.remove();
  res.json({ message: 'User deleted' });
});