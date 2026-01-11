import { pool } from '../config/database.js';

export const createExercise = async (req, res) => {
  try {
    const { lessonId, title, exerciseType, questionData, correctAnswer, points } = req.body;

    if (!title || !exerciseType || !questionData || !correctAnswer) {
      return res.status(400).json({
        success: false,
        message: 'Title, exercise type, question data, and correct answer are required'
      });
    }

    // Validate exercise type
    const validTypes = ['multiple_choice', 'fill_blank', 'dictation', 'reading_comprehension', 'speaking'];
    if (!validTypes.includes(exerciseType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid exercise type'
      });
    }

    const [result] = await pool.query(
      `INSERT INTO exercises 
      (lesson_id, title, exercise_type, question_data, correct_answer, points) 
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        lessonId || null,
        title,
        exerciseType,
        JSON.stringify(questionData),
        JSON.stringify(correctAnswer),
        points || 10
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Exercise created successfully',
      exerciseId: result.insertId
    });

  } catch (error) {
    console.error('Create exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating exercise',
      error: error.message
    });
  }
};

export const getAllExercises = async (req, res) => {
  try {
    const { lessonId, exerciseType, limit = 50, offset = 0 } = req.query;

    let query = 'SELECT * FROM exercises WHERE 1=1';
    const params = [];

    if (lessonId) {
      query += ' AND lesson_id = ?';
      params.push(lessonId);
    }

    if (exerciseType) {
      query += ' AND exercise_type = ?';
      params.push(exerciseType);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [exercises] = await pool.query(query, params);

    // Parse JSON fields
    const parsedExercises = exercises.map(ex => ({
      ...ex,
      question_data: JSON.parse(ex.question_data),
      correct_answer: JSON.parse(ex.correct_answer)
    }));

    res.json({
      success: true,
      count: parsedExercises.length,
      exercises: parsedExercises
    });

  } catch (error) {
    console.error('Get exercises error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exercises',
      error: error.message
    });
  }
};

export const getExerciseById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const [exercises] = await pool.query(
      'SELECT * FROM exercises WHERE id = ?',
      [id]
    );

    if (exercises.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }

    // Get user's previous attempts
    const [attempts] = await pool.query(
      `SELECT id, is_correct, points_earned, time_spent_seconds, attempted_at 
       FROM user_exercises 
       WHERE user_id = ? AND exercise_id = ? 
       ORDER BY attempted_at DESC 
       LIMIT 5`,
      [userId, id]
    );

    const exercise = {
      ...exercises[0],
      question_data: JSON.parse(exercises[0].question_data),
      // Don't send correct answer to student
      correct_answer: req.user.role === 'admin' ? JSON.parse(exercises[0].correct_answer) : undefined,
      previousAttempts: attempts
    };

    res.json({
      success: true,
      exercise
    });

  } catch (error) {
    console.error('Get exercise by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exercise',
      error: error.message
    });
  }
};

export const updateExercise = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, exerciseType, questionData, correctAnswer, points } = req.body;

    const updates = [];
    const values = [];

    if (title) {
      updates.push('title = ?');
      values.push(title);
    }

    if (exerciseType) {
      updates.push('exercise_type = ?');
      values.push(exerciseType);
    }

    if (questionData) {
      updates.push('question_data = ?');
      values.push(JSON.stringify(questionData));
    }

    if (correctAnswer) {
      updates.push('correct_answer = ?');
      values.push(JSON.stringify(correctAnswer));
    }

    if (points !== undefined) {
      updates.push('points = ?');
      values.push(points);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);

    const [result] = await pool.query(
      `UPDATE exercises SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }

    res.json({
      success: true,
      message: 'Exercise updated successfully'
    });

  } catch (error) {
    console.error('Update exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating exercise',
      error: error.message
    });
  }
};

export const deleteExercise = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM exercises WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }

    res.json({
      success: true,
      message: 'Exercise deleted successfully'
    });

  } catch (error) {
    console.error('Delete exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting exercise',
      error: error.message
    });
  }
};

// Submit Exercise Answer
export const submitExercise = async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    const { exerciseId } = req.params;
    const { userAnswer, timeSpentSeconds } = req.body;
    const userId = req.user.userId;

    if (!userAnswer) {
      return res.status(400).json({
        success: false,
        message: 'User answer is required'
      });
    }

    // Get exercise with correct answer
    const [exercises] = await connection.query(
      'SELECT * FROM exercises WHERE id = ?',
      [exerciseId]
    );

    if (exercises.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }

    const exercise = exercises[0];
    const correctAnswer = JSON.parse(exercise.correct_answer);
    
    // Check answer correctness
    let isCorrect = false;
    let pointsEarned = 0;

    if (exercise.exercise_type === 'multiple_choice') {
      isCorrect = userAnswer === correctAnswer.answer;
    } else if (exercise.exercise_type === 'fill_blank') {
      // Case-insensitive comparison for fill in the blank
      isCorrect = userAnswer.toLowerCase().trim() === correctAnswer.answer.toLowerCase().trim();
    } else if (exercise.exercise_type === 'dictation') {
      // Calculate similarity for dictation (you can implement more sophisticated checking)
      const similarity = calculateSimilarity(userAnswer.toLowerCase(), correctAnswer.text.toLowerCase());
      isCorrect = similarity >= 0.8; // 80% similarity threshold
    } else if (exercise.exercise_type === 'reading_comprehension') {
      // For reading comprehension, compare answers array
      isCorrect = JSON.stringify(userAnswer) === JSON.stringify(correctAnswer.answers);
    }

    if (isCorrect) {
      pointsEarned = exercise.points;
    }

    // Save user attempt
    const [attemptResult] = await connection.query(
      `INSERT INTO user_exercises 
      (user_id, exercise_id, user_answer, is_correct, points_earned, time_spent_seconds) 
      VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, exerciseId, JSON.stringify(userAnswer), isCorrect, pointsEarned, timeSpentSeconds || 0]
    );

    // Update user progress
    if (exercise.lesson_id) {
      const [lessons] = await connection.query(
        'SELECT module_id FROM lessons WHERE id = ?',
        [exercise.lesson_id]
      );

      if (lessons.length > 0) {
        const [modules] = await connection.query(
          'SELECT category FROM modules WHERE id = ?',
          [lessons[0].module_id]
        );

        if (modules.length > 0) {
          const category = modules[0].category;
          
          // Update or insert user progress
          await connection.query(
            `INSERT INTO user_progress (user_id, category, total_points, exercises_completed) 
             VALUES (?, ?, ?, 1)
             ON DUPLICATE KEY UPDATE 
             total_points = total_points + ?,
             exercises_completed = exercises_completed + 1`,
            [userId, category, pointsEarned, pointsEarned]
          );

          // Update accuracy percentage
          const [progressData] = await connection.query(
            `SELECT 
              (SELECT COUNT(*) FROM user_exercises ue 
               JOIN exercises e ON ue.exercise_id = e.id 
               JOIN lessons l ON e.lesson_id = l.id 
               JOIN modules m ON l.module_id = m.id 
               WHERE ue.user_id = ? AND m.category = ? AND ue.is_correct = 1) as correct_count,
              (SELECT COUNT(*) FROM user_exercises ue 
               JOIN exercises e ON ue.exercise_id = e.id 
               JOIN lessons l ON e.lesson_id = l.id 
               JOIN modules m ON l.module_id = m.id 
               WHERE ue.user_id = ? AND m.category = ?) as total_count`,
            [userId, category, userId, category]
          );

          if (progressData[0].total_count > 0) {
            const accuracy = (progressData[0].correct_count / progressData[0].total_count) * 100;
            await connection.query(
              'UPDATE user_progress SET accuracy_percentage = ? WHERE user_id = ? AND category = ?',
              [accuracy.toFixed(2), userId, category]
            );
          }
        }
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Exercise submitted successfully',
      result: {
        isCorrect,
        pointsEarned,
        correctAnswer: isCorrect ? undefined : correctAnswer,
        attemptId: attemptResult.insertId
      }
    });

  } catch (error) {
    await connection.rollback();
    console.error('Submit exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting exercise',
      error: error.message
    });
  } finally {
    connection.release();
  }
};

// Helper function to calculate string similarity
function calculateSimilarity(str1, str2) {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) {
    return 1.0;
  }
  
  const editDistance = getEditDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function getEditDistance(str1, str2) {
  const costs = [];
  for (let i = 0; i <= str1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= str2.length; j++) {
      if (i === 0) {
        costs[j] = j;
      } else if (j > 0) {
        let newValue = costs[j - 1];
        if (str1.charAt(i - 1) !== str2.charAt(j - 1)) {
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        }
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) {
      costs[str2.length] = lastValue;
    }
  }
  return costs[str2.length];
}

export const getUserExerciseHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 20, offset = 0 } = req.query;

    const [attempts] = await pool.query(
      `SELECT ue.*, e.title as exercise_title, e.exercise_type, e.points as max_points
       FROM user_exercises ue
       JOIN exercises e ON ue.exercise_id = e.id
       WHERE ue.user_id = ?
       ORDER BY ue.attempted_at DESC
       LIMIT ? OFFSET ?`,
      [userId, parseInt(limit), parseInt(offset)]
    );

    res.json({
      success: true,
      count: attempts.length,
      attempts
    });

  } catch (error) {
    console.error('Get user exercise history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exercise history',
      error: error.message
    });
  }
};