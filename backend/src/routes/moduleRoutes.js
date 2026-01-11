import express from 'express';
import {
  createModule,
  getAllModules,
  getModuleById,
  updateModule,
  deleteModule
} from '../controllers/moduleController.js';
import { authenticateToken, authorizeRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes (students can view)
router.get('/', authenticateToken, getAllModules);
router.get('/:id', authenticateToken, getModuleById);

// Admin only routes
router.post('/', authenticateToken, authorizeRole('admin'), createModule);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateModule);
router.delete('/:id', authenticateToken, authorizeRole('admin'), deleteModule);

export default router;