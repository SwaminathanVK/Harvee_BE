import express from 'express';
import { register, login, refreshToken, logout, getMe } from '../Controllers/authController.js';
import { upload } from '../Middlewares/upload.js';
import { auth } from '../Middlewares/auth.js';

const router = express.Router();

// register with optional profile image
router.post('/register', upload.single('profile_image'), register);
router.post('/login', login);
router.post('/refresh', refreshToken);
router.post('/logout', logout);

router.get('/me', auth, getMe);

export default router;