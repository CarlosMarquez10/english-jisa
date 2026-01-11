import { pool } from '../config/database.js';

export const createModule = async (req, res) => {
  try {
    const { title, description, category, difficultyLevel, orderIndex } = req.body;

    if (!title || !category || !difficultyLevel) {
      return res.status(400).json({
        success: false,
        message: 'Title, category, and difficulty level are required'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO modules (title, description, category, difficulty_level, order_index) VALUES (?, ?, ?, ?, ?)',
      [title, description, category, difficultyLevel, orderIndex || 0]
    );

    res.status(201).json({
      success: true,
      message: 'Module created successfully',
      moduleId: result.insertId
    });

  } catch (error) {
    console.error('Create module error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating module',
      error: error.message
    });
  }
};

export const getAllModules = async (req, res) => {
  try {
    const { category, difficultyLevel, isActive } = req.query;

    let query = 'SELECT * FROM modules WHERE 1=1';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (difficultyLevel) {
      query += ' AND difficulty_level = ?';
      params.push(difficultyLevel);
    }

    if (isActive !== undefined) {
      query += ' AND is_active = ?';
      params.push(isActive === 'true' ? 1 : 0);
    }

    query += ' ORDER BY order_index ASC, created_at DESC';

    const [modules] = await pool.query(query, params);

    res.json({
      success: true,
      count: modules.length,
      modules
    });

  } catch (error) {
    console.error('Get modules error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching modules',
      error: error.message
    });
  }
};

export const getModuleById = async (req, res) => {
  try {
    const { id } = req.params;

    const [modules] = await pool.query(
      'SELECT * FROM modules WHERE id = ?',
      [id]
    );

    if (modules.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Module not found'
      });
    }

    // Get lessons for this module
    const [lessons] = await pool.query(
      'SELECT * FROM lessons WHERE module_id = ? ORDER BY order_index ASC',
      [id]
    );

    res.json({
      success: true,
      module: {
        ...modules[0],
        lessons
      }
    });

  } catch (error) {
    console.error('Get module error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching module',
      error: error.message
    });
  }
};

export const updateModule = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category, difficultyLevel, orderIndex, isActive } = req.body;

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

    if (category) {
      updates.push('category = ?');
      values.push(category);
    }

    if (difficultyLevel) {
      updates.push('difficulty_level = ?');
      values.push(difficultyLevel);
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
      `UPDATE modules SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Module not found'
      });
    }

    res.json({
      success: true,
      message: 'Module updated successfully'
    });

  } catch (error) {
    console.error('Update module error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating module',
      error: error.message
    });
  }
};

export const deleteModule = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM modules WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Module not found'
      });
    }

    res.json({
      success: true,
      message: 'Module deleted successfully'
    });

  } catch (error) {
    console.error('Delete module error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting module',
      error: error.message
    });
  }
};