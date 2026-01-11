import express from 'express';
import {
  createLesson,
  getLessonById,
  updateLesson,
  deleteLesson
} from '../controllers/lessonController.js';
import { authenticateToken, authorizeRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Student can view lessons
router.get('/:id', authenticateToken, getLessonById);

// Admin only routes
router.post('/', authenticateToken, authorizeRole('admin'), createLesson);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateLesson);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteLesson);

export default router;