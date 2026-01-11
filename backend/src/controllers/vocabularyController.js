import { pool } from '../config/database.js';

export const createVocabulary = async (req, res) => {
  try {
    const { word, translation, pronunciation, exampleSentence, difficultyLevel, category } = req.body;

    if (!word || !translation || !difficultyLevel) {
      return res.status(400).json({
        success: false,
        message: 'Word, translation, and difficulty level are required'
      });
    }

    const [result] = await pool.query(
      `INSERT INTO vocabulary 
      (word, translation, pronunciation, example_sentence, difficulty_level, category) 
      VALUES (?, ?, ?, ?, ?, ?)`,
      [word, translation, pronunciation, exampleSentence, difficultyLevel, category]
    );

    res.status(201).json({
      success: true,
      message: 'Vocabulary created successfully',
      vocabularyId: result.insertId
    });

  } catch (error) {
    console.error('Create vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating vocabulary',
      error: error.message
    });
  }
};

export const getAllVocabulary = async (req, res) => {
  try {
    const { difficultyLevel, category, search, limit = 50, offset = 0 } = req.query;

    let query = 'SELECT * FROM vocabulary WHERE 1=1';
    const params = [];

    if (difficultyLevel) {
      query += ' AND difficulty_level = ?';
      params.push(difficultyLevel);
    }

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (word LIKE ? OR translation LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [vocabulary] = await pool.query(query, params);

    res.json({
      success: true,
      count: vocabulary.length,
      vocabulary
    });

  } catch (error) {
    console.error('Get vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching vocabulary',
      error: error.message
    });
  }
};

export const getVocabularyById = async (req, res) => {
  try {
    const { id } = req.params;

    const [vocabulary] = await pool.query(
      'SELECT * FROM vocabulary WHERE id = ?',
      [id]
    );

    if (vocabulary.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vocabulary not found'
      });
    }

    res.json({
      success: true,
      vocabulary: vocabulary[0]
    });

  } catch (error) {
    console.error('Get vocabulary by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching vocabulary',
      error: error.message
    });
  }
};

export const updateVocabulary = async (req, res) => {
  try {
    const { id } = req.params;
    const { word, translation, pronunciation, exampleSentence, difficultyLevel, category, audioPath } = req.body;

    const updates = [];
    const values = [];

    if (word) {
      updates.push('word = ?');
      values.push(word);
    }

    if (translation) {
      updates.push('translation = ?');
      values.push(translation);
    }

    if (pronunciation !== undefined) {
      updates.push('pronunciation = ?');
      values.push(pronunciation);
    }

    if (exampleSentence !== undefined) {
      updates.push('example_sentence = ?');
      values.push(exampleSentence);
    }

    if (difficultyLevel) {
      updates.push('difficulty_level = ?');
      values.push(difficultyLevel);
    }

    if (category !== undefined) {
      updates.push('category = ?');
      values.push(category);
    }

    if (audioPath !== undefined) {
      updates.push('audio_path = ?');
      values.push(audioPath);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);

    const [result] = await pool.query(
      `UPDATE vocabulary SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vocabulary not found'
      });
    }

    res.json({
      success: true,
      message: 'Vocabulary updated successfully'
    });

  } catch (error) {
    console.error('Update vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating vocabulary',
      error: error.message
    });
  }
};

export const deleteVocabulary = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM vocabulary WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vocabulary not found'
      });
    }

    res.json({
      success: true,
      message: 'Vocabulary deleted successfully'
    });

  } catch (error) {
    console.error('Delete vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting vocabulary',
      error: error.message
    });
  }
};

// User Vocabulary Progress
export const addUserVocabulary = async (req, res) => {
  try {
    const { vocabularyId } = req.body;
    const userId = req.user.userId;

    if (!vocabularyId) {
      return res.status(400).json({
        success: false,
        message: 'Vocabulary ID is required'
      });
    }

    // Check if already exists
    const [existing] = await pool.query(
      'SELECT id FROM user_vocabulary WHERE user_id = ? AND vocabulary_id = ?',
      [userId, vocabularyId]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Vocabulary already added'
      });
    }

    await pool.query(
      'INSERT INTO user_vocabulary (user_id, vocabulary_id, status) VALUES (?, ?, ?)',
      [userId, vocabularyId, 'learning']
    );

    res.status(201).json({
      success: true,
      message: 'Vocabulary added to learning list'
    });

  } catch (error) {
    console.error('Add user vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding vocabulary',
      error: error.message
    });
  }
};

export const getUserVocabulary = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status } = req.query;

    let query = `
      SELECT v.*, uv.status, uv.learned_at 
      FROM user_vocabulary uv 
      JOIN vocabulary v ON uv.vocabulary_id = v.id 
      WHERE uv.user_id = ?
    `;
    const params = [userId];

    if (status) {
      query += ' AND uv.status = ?';
      params.push(status);
    }

    query += ' ORDER BY uv.learned_at DESC';

    const [vocabulary] = await pool.query(query, params);

    res.json({
      success: true,
      count: vocabulary.length,
      vocabulary
    });

  } catch (error) {
    console.error('Get user vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user vocabulary',
      error: error.message
    });
  }
};

export const updateUserVocabularyStatus = async (req, res) => {
  try {
    const { vocabularyId } = req.params;
    const { status } = req.body;
    const userId = req.user.userId;

    if (!status || !['learning', 'mastered'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Valid status is required (learning or mastered)'
      });
    }

    const [result] = await pool.query(
      'UPDATE user_vocabulary SET status = ? WHERE user_id = ? AND vocabulary_id = ?',
      [status, userId, vocabularyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User vocabulary not found'
      });
    }

    res.json({
      success: true,
      message: 'Vocabulary status updated'
    });

  } catch (error) {
    console.error('Update user vocabulary status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating vocabulary status',
      error: error.message
    });
  }
};

export const getVocabularyStats = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [stats] = await pool.query(
      `SELECT 
        COUNT(*) as total_words,
        SUM(CASE WHEN status = 'learning' THEN 1 ELSE 0 END) as learning,
        SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END) as mastered
       FROM user_vocabulary 
       WHERE user_id = ?`,
      [userId]
    );

    res.json({
      success: true,
      stats: stats[0]
    });

  } catch (error) {
    console.error('Get vocabulary stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching vocabulary stats',
      error: error.message
    });
  }
};