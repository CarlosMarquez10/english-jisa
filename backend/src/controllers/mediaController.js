import { pool } from '../config/database.js';
import fs from 'fs';
import path from 'path';

export const uploadMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const { lessonId, title, description } = req.body;
    const userId = req.user.userId;

    // Determine file type
    let fileType;
    if (req.file.mimetype.startsWith('audio/')) {
      fileType = 'audio';
    } else if (req.file.mimetype.startsWith('video/')) {
      fileType = 'video';
    } else if (req.file.mimetype === 'application/pdf') {
      fileType = 'pdf';
    } else if (req.file.mimetype.startsWith('image/')) {
      fileType = 'image';
    }

    const [result] = await pool.query(
      `INSERT INTO media_library 
      (lesson_id, file_name, file_path, file_type, file_size, mime_type, title, description, uploaded_by) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        lessonId || null,
        req.file.originalname,
        req.file.path,
        fileType,
        req.file.size,
        req.file.mimetype,
        title || req.file.originalname,
        description || null,
        userId
      ]
    );

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      media: {
        id: result.insertId,
        fileName: req.file.originalname,
        filePath: req.file.path,
        fileType: fileType,
        fileSize: req.file.size
      }
    });

  } catch (error) {
    // Delete file if database insert fails
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    
    console.error('Upload media error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading file',
      error: error.message
    });
  }
};

export const uploadMultipleMedia = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    const { lessonId } = req.body;
    const userId = req.user.userId;
    const uploadedFiles = [];

    for (const file of req.files) {
      let fileType;
      if (file.mimetype.startsWith('audio/')) {
        fileType = 'audio';
      } else if (file.mimetype.startsWith('video/')) {
        fileType = 'video';
      } else if (file.mimetype === 'application/pdf') {
        fileType = 'pdf';
      } else if (file.mimetype.startsWith('image/')) {
        fileType = 'image';
      }

      const [result] = await pool.query(
        `INSERT INTO media_library 
        (lesson_id, file_name, file_path, file_type, file_size, mime_type, title, uploaded_by) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          lessonId || null,
          file.originalname,
          file.path,
          fileType,
          file.size,
          file.mimetype,
          file.originalname,
          userId
        ]
      );

      uploadedFiles.push({
        id: result.insertId,
        fileName: file.originalname,
        filePath: file.path,
        fileType: fileType
      });
    }

    res.status(201).json({
      success: true,
      message: `${uploadedFiles.length} files uploaded successfully`,
      media: uploadedFiles
    });

  } catch (error) {
    // Delete files if database insert fails
    if (req.files) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }

    console.error('Upload multiple media error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading files',
      error: error.message
    });
  }
};

export const getAllMedia = async (req, res) => {
  try {
    const { fileType, lessonId, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT ml.*, u.username as uploaded_by_username 
      FROM media_library ml 
      LEFT JOIN users u ON ml.uploaded_by = u.id 
      WHERE 1=1
    `;
    const params = [];

    if (fileType) {
      query += ' AND ml.file_type = ?';
      params.push(fileType);
    }

    if (lessonId) {
      query += ' AND ml.lesson_id = ?';
      params.push(lessonId);
    }

    query += ' ORDER BY ml.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [media] = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM media_library WHERE 1=1';
    const countParams = [];

    if (fileType) {
      countQuery += ' AND file_type = ?';
      countParams.push(fileType);
    }

    if (lessonId) {
      countQuery += ' AND lesson_id = ?';
      countParams.push(lessonId);
    }

    const [countResult] = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      total: countResult[0].total,
      count: media.length,
      media
    });

  } catch (error) {
    console.error('Get media error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching media',
      error: error.message
    });
  }
};

export const getMediaById = async (req, res) => {
  try {
    const { id } = req.params;

    const [media] = await pool.query(
      `SELECT ml.*, u.username as uploaded_by_username 
       FROM media_library ml 
       LEFT JOIN users u ON ml.uploaded_by = u.id 
       WHERE ml.id = ?`,
      [id]
    );

    if (media.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Media not found'
      });
    }

    res.json({
      success: true,
      media: media[0]
    });

  } catch (error) {
    console.error('Get media by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching media',
      error: error.message
    });
  }
};

export const updateMedia = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, lessonId } = req.body;

    const updates = [];
    const values = [];

    if (title) {
      updates.push('title = ?');
      values.push(title);
    }

    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }

    if (lessonId !== undefined) {
      updates.push('lesson_id = ?');
      values.push(lessonId);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);

    const [result] = await pool.query(
      `UPDATE media_library SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Media not found'
      });
    }

    res.json({
      success: true,
      message: 'Media updated successfully'
    });

  } catch (error) {
    console.error('Update media error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating media',
      error: error.message
    });
  }
};

export const deleteMedia = async (req, res) => {
  try {
    const { id } = req.params;

    // Get file path before deleting
    const [media] = await pool.query(
      'SELECT file_path FROM media_library WHERE id = ?',
      [id]
    );

    if (media.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Media not found'
      });
    }

    // Delete from database
    await pool.query('DELETE FROM media_library WHERE id = ?', [id]);

    // Delete physical file
    const filePath = media[0].file_path;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      success: true,
      message: 'Media deleted successfully'
    });

  } catch (error) {
    console.error('Delete media error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting media',
      error: error.message
    });
  }
};

export const getMediaByType = async (req, res) => {
  try {
    const { type } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const validTypes = ['audio', 'video', 'pdf', 'image'];
    
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid media type'
      });
    }

    const [media] = await pool.query(
      `SELECT ml.*, u.username as uploaded_by_username 
       FROM media_library ml 
       LEFT JOIN users u ON ml.uploaded_by = u.id 
       WHERE ml.file_type = ? 
       ORDER BY ml.created_at DESC 
       LIMIT ? OFFSET ?`,
      [type, parseInt(limit), parseInt(offset)]
    );

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM media_library WHERE file_type = ?',
      [type]
    );

    res.json({
      success: true,
      type,
      total: countResult[0].total,
      count: media.length,
      media
    });

  } catch (error) {
    console.error('Get media by type error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching media',
      error: error.message
    });
  }
};