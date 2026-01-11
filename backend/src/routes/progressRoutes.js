import express from 'express';
import {
  getUserProgress,
  getUserProgressByCategory,
  getDashboardStats,
  updateLessonProgress,
  getUserLessons,
  getWeeklyProgress
} from '../controllers/progressController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticateToken, getUserProgress);
router.get('/dashboard', authenticateToken, getDashboardStats);
router.get('/weekly', authenticateToken, getWeeklyProgress);
router.get('/category/:category', authenticateToken, getUserProgressByCategory);
router.get('/lessons', authenticateToken, getUserLessons);
router.put('/lesson/:lessonId', authenticateToken, updateLessonProgress);

export default router;