import User from '../Model/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import asyncHandler from '../utils/asyncHandler.js';
dotenv.config();

const signAccess = (id) => jwt.sign({ id }, process.env.JWT_ACCESS_SECRET, { expiresIn: process.env.ACCESS_EXPIRES || '1h' });
const signRefresh = (id) => jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.REFRESH_EXPIRES || '7d' });

export const register = asyncHandler(async (req, res) => {
  try {
    const { name, email, phone, password, address, state, city, country, pincode } = req.body;
    if (!name || !email || !phone || !password || !state || !city || !country || !pincode) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const existing = await User.findOne({ $or: [{ email }, { phone }] });
    if (existing) return res.status(400).json({ message: 'Email or phone already used' });

    const passwordHash = await bcrypt.hash(password, 10);

    const profile_image = req.file ? `/uploads/${req.file.filename}` : undefined;

    const user = new User({ name, email, phone, passwordHash, address, state, city, country, pincode, profile_image });
    await user.save();

    const accessToken = signAccess(user._id);
    const refreshToken = signRefresh(user._id);

    // store refresh token in DB for rotation
    user.refreshTokens.push({ token: refreshToken, createdAt: new Date() });
    await user.save();

    res.status(201).json({
      user: user.toJSON(),
      tokens: { accessToken, refreshToken }
    });
  } catch (err) {
    throw err;
  }
});

export const login = asyncHandler(async (req, res) => {
  try {
    const { identifier, password } = req.body; // identifier = email or phone
    if (!identifier || !password) return res.status(400).json({ message: 'Missing fields' });

    const user = await User.findOne({ $or: [{ email: identifier }, { phone: identifier }] });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });

    const accessToken = signAccess(user._id);
    const refreshToken = signRefresh(user._id);
    user.refreshTokens.push({ token: refreshToken, createdAt: new Date() });
    await user.save();

    res.json({ user: user.toJSON(), tokens: { accessToken, refreshToken } });
  } catch (err) {
    throw err;
  }
});

export const refreshToken = asyncHandler(async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ message: 'No refresh token' });

    let payload;
    try {
      payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (e) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: 'User not found' });

    // Check if token exists in DB
    const tokenIndex = user.refreshTokens.findIndex(rt => rt.token === refreshToken);
    if (tokenIndex === -1) return res.status(401).json({ message: 'Token not recognized' });

    // rotate: remove old and add new refresh token
    user.refreshTokens.splice(tokenIndex, 1);
    const newRefresh = signRefresh(user._id);
    user.refreshTokens.push({ token: newRefresh, createdAt: new Date() });
    await user.save();

    const newAccess = signAccess(user._id);
    res.json({ accessToken: newAccess, refreshToken: newRefresh });
  } catch (err) {
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ message: 'No refresh token' });

    let payload;
    try {
      payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (e) {
      // still remove if present
      const maybeUser = await User.findOne({ 'refreshTokens.token': refreshToken });
      if (maybeUser) {
        maybeUser.refreshTokens = maybeUser.refreshTokens.filter(rt => rt.token !== refreshToken);
        await maybeUser.save();
      }
      return res.json({ message: 'Logged out' });
    }

    const user = await User.findById(payload.id);
    if (!user) return res.json({ message: 'Logged out' });
    user.refreshTokens = user.refreshTokens.filter(rt => rt.token !== refreshToken);
    await user.save();
    res.json({ message: 'Logged out' });
  } catch (err) {
    throw err;
  }
});

export const getMe = async (req, res) => {
    try {
      // auth middleware sets req.user (without passwordHash & refreshTokens if your middleware or model .select removes them)
      if (!req.user) return res.status(404).json({ message: 'User not found' });
      return res.json(req.user);
    } catch (err) {
      console.error('getMe error', err);
      return res.status(500).json({ message: 'Server error' });
    }
  };