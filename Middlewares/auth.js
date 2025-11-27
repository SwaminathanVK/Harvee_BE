import jwt from 'jsonwebtoken';
import User from '../Model/User.js';
import dotenv from 'dotenv';
dotenv.config();

export const auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const token = header.split(' ')[1];

    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    const user = await User.findById(payload.id).select('-passwordHash -refreshTokens');

    if (!user) return res.status(401).json({ message: 'User not found' });
    req.user = user;

    next();
    
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};