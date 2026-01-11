-- Create database
CREATE DATABASE IF NOT EXISTS english_learning_db;
USE english_learning_db;

-- Users table
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role ENUM('admin', 'student') DEFAULT 'student',
  profile_image VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Learning modules
CREATE TABLE modules (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  category ENUM('grammar', 'listening', 'reading', 'phonetics', 'vocabulary') NOT NULL,
  difficulty_level ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
  order_index INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Lessons
CREATE TABLE lessons (
  id INT PRIMARY KEY AUTO_INCREMENT,
  module_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  content TEXT,
  lesson_type ENUM('video', 'audio', 'text', 'interactive') NOT NULL,
  difficulty_level ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
  duration_minutes INT,
  order_index INT DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
);

-- Media library
CREATE TABLE media_library (
  id INT PRIMARY KEY AUTO_INCREMENT,
  lesson_id INT,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type ENUM('audio', 'video', 'pdf', 'image') NOT NULL,
  file_size BIGINT,
  mime_type VARCHAR(100),
  title VARCHAR(200),
  description TEXT,
  uploaded_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE SET NULL,
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

-- Vocabulary words
CREATE TABLE vocabulary (
  id INT PRIMARY KEY AUTO_INCREMENT,
  word VARCHAR(100) NOT NULL,
  translation VARCHAR(100) NOT NULL,
  pronunciation VARCHAR(100),
  audio_path VARCHAR(255),
  example_sentence TEXT,
  difficulty_level ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
  category VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User vocabulary progress
CREATE TABLE user_vocabulary (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  vocabulary_id INT NOT NULL,
  status ENUM('learning', 'mastered') DEFAULT 'learning',
  learned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_vocab (user_id, vocabulary_id)
);

-- Exercises/Quizzes
CREATE TABLE exercises (
  id INT PRIMARY KEY AUTO_INCREMENT,
  lesson_id INT,
  title VARCHAR(150) NOT NULL,
  exercise_type ENUM('multiple_choice', 'fill_blank', 'dictation', 'reading_comprehension', 'speaking') NOT NULL,
  question_data JSON NOT NULL,
  correct_answer JSON NOT NULL,
  points INT DEFAULT 10,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

-- User exercise attempts
CREATE TABLE user_exercises (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  exercise_id INT NOT NULL,
  user_answer JSON,
  is_correct BOOLEAN,
  points_earned INT DEFAULT 0,
  time_spent_seconds INT,
  attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
);

-- User progress tracking
CREATE TABLE user_progress (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  category ENUM('grammar', 'listening', 'reading', 'phonetics', 'speaking') NOT NULL,
  total_points INT DEFAULT 0,
  lessons_completed INT DEFAULT 0,
  exercises_completed INT DEFAULT 0,
  accuracy_percentage DECIMAL(5,2) DEFAULT 0.00,
  last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_category (user_id, category)
);

-- User lesson progress
CREATE TABLE user_lessons (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  lesson_id INT NOT NULL,
  status ENUM('not_started', 'in_progress', 'completed') DEFAULT 'not_started',
  progress_percentage INT DEFAULT 0,
  time_spent_seconds INT DEFAULT 0,
  last_accessed TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_lesson (user_id, lesson_id)
);

-- Insert default admin user (password: admin123)
INSERT INTO users (username, email, password, full_name, role) VALUES 
('admin', 'admin@english-platform.com', '$2a$10$YourHashedPasswordHere', 'Administrator', 'admin');