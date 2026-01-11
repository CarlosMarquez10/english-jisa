import { pool } from '../config/database.js';

export const createLesson = async (req, res) => {
  try {
    const { moduleId, title, content, lessonType, difficultyLevel, durationMinutes, orderIndex } = req.body;

    if (!moduleId || !title || !lessonType || !difficultyLevel) {
      return res.status(400).json({
        success: false,
        message: 'Module ID, title, lesson type, and difficulty level are required'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO lessons (module_id, title, content, lesson_type, difficulty_level, duration_minutes, order_index) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [moduleId, title, content, lessonType, difficultyLevel, durationMinutes, orderIndex || 0]
    );

    res.status(201).json({
      success: true,
      message: 'Lesson created successfully',
      lessonId: result.insertId
    });

  } catch (error) {
    console.error('Create lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating lesson',
      error: error.message
    });
  }
};

export const getLessonById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const [lessons] = await pool.query(
      'SELECT * FROM lessons WHERE id = ?',
      [id]
    );

    if (lessons.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    // Get media files
    const [media] = await pool.query(
      'SELECT * FROM media_library WHERE lesson_id = ?',
      [id]
    );

    // Get exercises
    const [exercises] = await pool.query(
      'SELECT id, title, exercise_type, points FROM exercises WHERE lesson_id = ?',
      [id]
    );

    // Get user progress
    const [progress] = await pool.query(
      'SELECT status, progress_percentage, time_spent_seconds FROM user_lessons WHERE user_id = ? AND lesson_id = ?',
      [userId, id]
    );

    res.json({
      success: true,
      lesson: {
        ...lessons[0],
        media,
        exercises,
        userProgress: progress[0] || null
      }
    });

  } catch (error) {
    console.error('Get lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching lesson',
      error: error.message
    });
  }
};

export const updateLesson = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, lessonType, difficultyLevel, durationMinutes, orderIndex, isActive } = req.body;

    const updates = [];
    const values = [];

    if (title) {
      updates.push('title = ?');
      values.push(title);
    }

    if (content !== undefined) {
      updates.push('content = ?');
      values.push(content);
    }

    if (lessonType) {
      updates.push('lesson_type = ?');
      values.push(lessonType);
    }

    if (difficultyLevel) {
      updates.push('difficulty_level = ?');
      values.push(difficultyLevel);
    }

    if (durationMinutes !== undefined) {
      updates.push('duration_minutes = ?');
      values.push(durationMinutes);
    }

    if (orderIndex !== undefined) {
      updates.push('order_index = ?');
      values.push(orderIndex);
    }

    if (isActive !== undefined) {
      updates.push('is_active = ?');
      values.push(isActive);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);

    const [result] = await pool.query(
      `UPDATE lessons SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    res.json({
      success: true,
      message: 'Lesson updated successfully'
    });

  } catch (error) {
    console.error('Update lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating lesson',
      error: error.message
    });
  }
};

export const deleteLesson = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM lessons WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    res.json({
      success: true,
      message: 'Lesson deleted successfully'
    });

  } catch (error) {
    console.error('Delete lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting lesson',
      error: error.message
    });
  }
};