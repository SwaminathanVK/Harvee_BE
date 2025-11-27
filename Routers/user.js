import express from 'express';
import { auth } from '../Middlewares/auth.js';
import { adminOnly } from '../Middlewares/admin.js';
import { listUsers, getUser, updateUser, deleteUser } from '../Controllers/userController.js';
import { upload } from '../Middlewares/upload.js';

const router = express.Router();

router.get('/', auth, adminOnly, listUsers);
router.get('/:id', auth, getUser);
router.put('/:id', auth, upload.single('profile_image'), updateUser);
router.delete('/:id', auth, deleteUser); // controller checks admin

export default router;