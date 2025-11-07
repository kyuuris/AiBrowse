-- make db and use it
CREATE DATABASE IF NOT EXISTS VP;
USE VP;

-- start fresh if you re-run
DROP TABLE IF EXISTS tools;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS listings;

-- one table for the users
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_username (username),
  INDEX idx_users_email (email)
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
  pricing ENUM('free', 'freemium', 'paid') DEFAULT 'freemium',
  platform ENUM('web', 'api', 'desktop', 'mobile') DEFAULT 'web',
  features VARCHAR(255),
  website_url VARCHAR(255),
  image_url VARCHAR(255),
  thumbnail_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tools_name (name),
  INDEX idx_tools_category (category)
);

CREATE TABLE listings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50),
  description TEXT,
  website VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tool_id INT,
  reviewText TEXT,
  rating INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tool_id) REFERENCES listings(id)
);


-- test users
INSERT INTO users(username, password_hash, first_name, last_name, email)
VALUES ('testuser',
	'$2b$10$w0mbaUHBb2upna4CROZQo.FJL8AEjdRGwHsyr/D0dJHD0YSEq5Jba',
	'Test',
	'User',
	'test@gmail.com'
	),
	('kenneth',
    '$2b$10$T83N6cd7E47XkYZ/ZuqIAeRhg/ZHYQyiG7Y/CCLAgwF8wAxG3G4wy',
    'Kenneth',
    'Luong',
    'kenneth@gmail.com'
	);

-- test tool
INSERT INTO tools(name, short_description, category, use_case, pricing, platform, features, website_url, image_url, thumbnail_url)
VALUES  ('ChatGPT',
	'Chatbot for research, conversations, brainstorming',
	'academic_assistance',
	'writing assistance',
	'freemium',
	'web',
	'chatbot, tutoring, writing',
	'https://chat.openai.com',
	'/images/chatgpt.png',
	'/images/chatgpt.png'),

	('GrammarlyGO',
	'AI writing helper for grammar and clarity',
	'academic_assistance',
	'writing improvement',
	'freemium',
	'web',
	'grammar correction, writing',
	'https://www.grammarly.com',
	'/images/grammarlygo.png',
	'/images/grammarlygo.png'),

	('Notion AI',
	'Organize tasks and generate content with AI',
	'productivity',
	'note-taking & summarization',
	'freemium',
	'web',
	'summarization, content generation',
	'https://www.notion.so/product/ai',
	'/images/notion.png',
	'/images/notion.png'),

	('Hugging Face Spaces',
	'Try ML models and build simple demos',
	'career_development',
	'learning & experimentation',
	'free',
	'web',
	'model hosting, code generation',
	'https://huggingface.co/spaces',
	'/images/hugging_face.png',
	'/images/hugging_face.png'),

	('Woebot',
	'Chatbot for mental health check-ins',
	'mental_health',
	'mental wellness',
	'free',
	'mobile',
	'chatbot, mood tracking',
	'https://woebothealth.com',
	'/images/woebot.png',
	'/images/woebot.png'),

	('Sora 2.0',
	'AI video/image generator for creative projects',
	'creative_tools',
	'image generation',
	'paid',
	'web',
	'image generation, art creation',
	'https://openai.com/index/sora-2',
	'/images/sora.png',
	'/images/sora.png');