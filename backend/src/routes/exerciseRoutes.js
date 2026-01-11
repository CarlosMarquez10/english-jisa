import express from 'express';
import {
  createExercise,
  getAllExercises,
  getExerciseById,
  updateExercise,
  deleteExercise,
  submitExercise,
  getUserExerciseHistory
} from '../controllers/exerciseController.js';
import { authenticateToken, authorizeRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// All authenticated users
router.get('/', authenticateToken, getAllExercises);
router.get('/history', authenticateToken, getUserExerciseHistory);
router.get('/:id', authenticateToken, getExerciseById);
router.post('/:exerciseId/submit', authenticateToken, submitExercise);

// Admin only
router.post('/', authenticateToken, authorizeRole('admin'), createExercise);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateExercise);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteExercise);

export default router;