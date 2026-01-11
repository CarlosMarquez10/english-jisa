import express from 'express';
import {
  getAllUsers,
  getUserById,
  updateUser,
  changePassword,
  deleteUser,
  uploadProfileImage
} from '../controllers/userController.js';
import { authenticateToken, authorizeRole } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Admin only routes
router.get('/', authenticateToken, authorizeRole('admin'), getAllUsers);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteUser);

// Authenticated users
router.get('/:id', authenticateToken, getUserById);
router.put('/:id', authenticateToken, updateUser);
router.put('/:id/password', authenticateToken, changePassword);
router.post('/profile-image', authenticateToken, upload.single('image'), uploadProfileImage);

export default router;