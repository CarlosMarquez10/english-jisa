import express from 'express';
import {
  createVocabulary,
  getAllVocabulary,
  getVocabularyById,
  updateVocabulary,
  deleteVocabulary,
  addUserVocabulary,
  getUserVocabulary,
  updateUserVocabularyStatus,
  getVocabularyStats
} from '../controllers/vocabularyController.js';
import { authenticateToken, authorizeRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// All authenticated users
router.get('/', authenticateToken, getAllVocabulary);
router.get('/stats', authenticateToken, getVocabularyStats);
router.get('/my-vocabulary', authenticateToken, getUserVocabulary);
router.get('/:id', authenticateToken, getVocabularyById);
router.post('/add', authenticateToken, addUserVocabulary);
router.put('/status/:vocabularyId', authenticateToken, updateUserVocabularyStatus);

// Admin only
router.post('/', authenticateToken, authorizeRole('admin'), createVocabulary);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateVocabulary);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteVocabulary);

export default router;