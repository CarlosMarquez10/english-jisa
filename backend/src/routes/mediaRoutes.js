import express from 'express';
import {
  uploadMedia,
  uploadMultipleMedia,
  getAllMedia,
  getMediaById,
  updateMedia,
  deleteMedia,
  getMediaByType
} from '../controllers/mediaController.js';
import { authenticateToken, authorizeRole } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// All authenticated users can view media
router.get('/', authenticateToken, getAllMedia);
router.get('/type/:type', authenticateToken, getMediaByType);
router.get('/:id', authenticateToken, getMediaById);

// Admin only routes for uploading and managing media
router.post('/upload', authenticateToken, authorizeRole('admin'), upload.single('file'), uploadMedia);
router.post('/upload-multiple', authenticateToken, authorizeRole('admin'), upload.array('files', 10), uploadMultipleMedia);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateMedia);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteMedia);

export default router;