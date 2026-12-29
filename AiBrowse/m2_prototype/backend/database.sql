CREATE DATABASE IF NOT EXISTS VP;
USE VP;

-- start fresh if you re-run
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS tools;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS listings;

-- one table for the users
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_username (username),
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
);

-- one table for the prototype
CREATE TABLE tools (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  short_description VARCHAR(255),
  category ENUM(
    'academic_assistance',
    'productivity',
    'career_development',
    'mental_health',
    'creative_tools'
  ) NOT NULL DEFAULT 'academic_assistance',
  use_case VARCHAR(120),
  platform ENUM('web', 'api', 'desktop', 'mobile') DEFAULT 'web',
  features VARCHAR(255),
  website_url VARCHAR(255),
  image_url VARCHAR(255),
  thumbnail_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY ux_tools_name (name),
  UNIQUE KEY ux_tools_website (website_url),
  INDEX idx_tools_name (name),
  INDEX idx_tools_category (category)
);

CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tool_id INT NOT NULL,
  reviewText TEXT NOT NULL,
  rating INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_tool
    FOREIGN KEY (tool_id) REFERENCES tools(id)
    ON DELETE CASCADE
);

-- test users
INSERT INTO users(username, password_hash, first_name, last_name, email, role)
VALUES 
  ('testuser',
    '$2a$12$fS5PPytOEk7rL1qZGmxpd.C3exjWWiEqH0xdv36LFOsyYDSRhHPaK',
    'Test',
    'User',
    'test@gmail.com',
    'user'
  ),
  ('kenneth',
    '$2a$12$.FBD6hgEh9j4Fs8TlmwB7OzhGO/HFC9eha57LYtdRsN8BEhQNwovO',
    'Kenneth',
    'Luong',
    'kenneth@gmail.com',
    'admin'
  );

-- test tool
INSERT INTO tools(name, short_description, category, use_case, platform, features, website_url, image_url, thumbnail_url)
VALUES  
  ('ChatGPT',
    'Chatbot for research, conversations, brainstorming',
    'academic_assistance',
    'writing assistance',
    'web',
    'chatbot, tutoring, writing',
    'https://chat.openai.com',
    '/images/chatgpt.png',
    '/images/chatgpt.png'
  ),

  ('GrammarlyGO',
    'AI writing helper for grammar and clarity',
    'academic_assistance',
    'writing improvement',
    'web',
    'grammar correction, writing',
    'https://www.grammarly.com',
    '/images/grammarlygo.png',
    '/images/grammarlygo.png'
  ),

  ('Notion AI',
    'Organize tasks and generate content with AI',
    'productivity',
    'note-taking & summarization',
    'web',
    'summarization, content generation',
    'https://www.notion.so/product/ai',
    '/images/notion.png',
    '/images/notion.png'
  ),

  ('Hugging Face Spaces',
    'Try ML models and build simple demos',
    'career_development',
    'learning & experimentation',
    'web',
    'model hosting, code generation',
    'https://huggingface.co/spaces',
    '/images/hugging_face.png',
    '/images/hugging_face.png'
  ),

  ('Woebot',
    'Chatbot for mental health check-ins',
    'mental_health',
    'mental wellness',
    'mobile',
    'chatbot, mood tracking',
    'https://woebothealth.com',
    '/images/woebot.png',
    '/images/woebot.png'
  ),

  ('Sora 2.0',
    'AI video/image generator for creative projects',
    'creative_tools',
    'image generation',
    'web',
    'image generation, art creation',
    'https://openai.com/index/sora-2',
    '/images/sora.png',
    '/images/sora.png'
  );