import { pool } from '../config/database.js';

export const getUserProgress = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [progress] = await pool.query(
      `SELECT * FROM user_progress WHERE user_id = ? ORDER BY category`,
      [userId]
    );

    res.json({
      success: true,
      progress
    });

  } catch (error) {
    console.error('Get user progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching progress',
      error: error.message
    });
  }
};

export const getUserProgressByCategory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { category } = req.params;

    const validCategories = ['grammar', 'listening', 'reading', 'phonetics', 'speaking'];
    
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category'
      });
    }

    const [progress] = await pool.query(
      `SELECT * FROM user_progress WHERE user_id = ? AND category = ?`,
      [userId, category]
    );

    if (progress.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Progress not found for this category'
      });
    }

    res.json({
      success: true,
      progress: progress[0]
    });

  } catch (error) {
    console.error('Get user progress by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching progress',
      error: error.message
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Overall progress
    const [overallProgress] = await pool.query(
      `SELECT 
        SUM(total_points) as total_points,
        SUM(lessons_completed) as total_lessons_completed,
        SUM(exercises_completed) as total_exercises_completed,
        AVG(accuracy_percentage) as overall_accuracy
       FROM user_progress 
       WHERE user_id = ?`,
      [userId]
    );

    // Category breakdown
    const [categoryProgress] = await pool.query(
      `SELECT category, total_points, lessons_completed, exercises_completed, accuracy_percentage
       FROM user_progress 
       WHERE user_id = ?
       ORDER BY category`,
      [userId]
    );

    // Vocabulary stats
    const [vocabularyStats] = await pool.query(
      `SELECT 
        COUNT(*) as total_words,
        SUM(CASE WHEN status = 'learning' THEN 1 ELSE 0 END) as learning,
        SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END) as mastered
       FROM user_vocabulary 
       WHERE user_id = ?`,
      [userId]
    );

    // Recent activity (last 7 days)
    const [recentActivity] = await pool.query(
      `SELECT 
        DATE(attempted_at) as date,
        COUNT(*) as exercises_done,
        SUM(points_earned) as points_earned
       FROM user_exercises 
       WHERE user_id = ? AND attempted_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
       GROUP BY DATE(attempted_at)
       ORDER BY date DESC`,
      [userId]
    );

    // Learning streak
    const [streakData] = await pool.query(
      `SELECT DISTINCT DATE(attempted_at) as activity_date
       FROM user_exercises 
       WHERE user_id = ?
       ORDER BY activity_date DESC
       LIMIT 30`,
      [userId]
    );

    let currentStreak = 0;
    if (streakData.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      for (let i = 0; i < streakData.length; i++) {
        const activityDate = new Date(streakData[i].activity_date);
        const diffDays = Math.floor((today - activityDate) / (1000 * 60 * 60 * 24));
        
        if (diffDays === i) {
          currentStreak++;
        } else {
          break;
        }
      }
    }

    res.json({
      success: true,
      dashboard: {
        overall: overallProgress[0],
        byCategory: categoryProgress,
        vocabulary: vocabularyStats[0],
        recentActivity,
        learningStreak: currentStreak
      }
    });

  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message
    });
  }
};

export const updateLessonProgress = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { status, progressPercentage, timeSpentSeconds } = req.body;
    const userId = req.user.userId;

    // Validate status
    const validStatuses = ['not_started', 'in_progress', 'completed'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    // Check if record exists
    const [existing] = await pool.query(
      'SELECT id FROM user_lessons WHERE user_id = ? AND lesson_id = ?',
      [userId, lessonId]
    );

    if (existing.length === 0) {
      // Insert new record
      await pool.query(
        `INSERT INTO user_lessons 
        (user_id, lesson_id, status, progress_percentage, time_spent_seconds, completed_at) 
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          lessonId,
          status || 'in_progress',
          progressPercentage || 0,
          timeSpentSeconds || 0,
          status === 'completed' ? new Date() : null
        ]
      );
    } else {
      // Update existing record
      const updates = [];
      const values = [];

      if (status) {
        updates.push('status = ?');
        values.push(status);
        
        if (status === 'completed') {
          updates.push('completed_at = NOW()');
          updates.push('progress_percentage = 100');
        }
      }

      if (progressPercentage !== undefined) {
        updates.push('progress_percentage = ?');
        values.push(progressPercentage);
      }

      if (timeSpentSeconds !== undefined) {
        updates.push('time_spent_seconds = time_spent_seconds + ?');
        values.push(timeSpentSeconds);
      }

      if (updates.length > 0) {
        values.push(userId, lessonId);
        await pool.query(
          `UPDATE user_lessons SET ${updates.join(', ')} 
           WHERE user_id = ? AND lesson_id = ?`,
          values
        );
      }
    }

    // If lesson completed, update user_progress
    if (status === 'completed') {
      const [lessons] = await pool.query(
        'SELECT module_id FROM lessons WHERE id = ?',
        [lessonId]
      );

      if (lessons.length > 0) {
        const [modules] = await pool.query(
          'SELECT category FROM modules WHERE id = ?',
          [lessons[0].module_id]
        );

        if (modules.length > 0) {
          await pool.query(
            `UPDATE user_progress 
             SET lessons_completed = lessons_completed + 1 
             WHERE user_id = ? AND category = ?`,
            [userId, modules[0].category]
          );
        }
      }
    }

    res.json({
      success: true,
      message: 'Lesson progress updated successfully'
    });

  } catch (error) {
    console.error('Update lesson progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating lesson progress',
      error: error.message
    });
  }
};

export const getUserLessons = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status } = req.query;

    let query = `
      SELECT ul.*, l.title, l.lesson_type, l.duration_minutes, m.category, m.title as module_title
      FROM user_lessons ul
      JOIN lessons l ON ul.lesson_id = l.id
      JOIN modules m ON l.module_id = m.id
      WHERE ul.user_id = ?
    `;
    const params = [userId];

    if (status) {
      query += ' AND ul.status = ?';
      params.push(status);
    }

    query += ' ORDER BY ul.last_accessed DESC';

    const [lessons] = await pool.query(query, params);

    res.json({
      success: true,
      count: lessons.length,
      lessons
    });

  } catch (error) {
    console.error('Get user lessons error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user lessons',
      error: error.message
    });
  }
};

export const getWeeklyProgress = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [weeklyData] = await pool.query(
      `SELECT 
        DAYNAME(attempted_at) as day_name,
        DATE(attempted_at) as date,
        COUNT(*) as exercises_completed,
        SUM(points_earned) as points_earned,
        SUM(time_spent_seconds) as time_spent
       FROM user_exercises
       WHERE user_id = ? AND attempted_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
       GROUP BY DATE(attempted_at)
       ORDER BY date ASC`,
      [userId]
    );

    res.json({
      success: true,
      weeklyProgress: weeklyData
    });

  } catch (error) {
    console.error('Get weekly progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching weekly progress',
      error: error.message
    });
  }
};