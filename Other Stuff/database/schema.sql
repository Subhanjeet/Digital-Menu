-- ==========================================================
-- MENU SYSTEM DATABASE SCHEMA & INDIAN MENU DATA (50 ITEMS)
-- Includes Pure Veg & Non-Veg categories
-- Database Engine: MySQL 8.0+
-- Currency: ₹ (INR)
-- Theme Integration: Navy (#14356A), Royal Gold (#D4AF37)
-- Location: Other Stuff/database/schema.sql
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `menu_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `menu_db`;

DROP TABLE IF EXISTS `menu_items`;
DROP TABLE IF EXISTS `categories`;

-- Table: categories
CREATE TABLE `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `icon` VARCHAR(50) DEFAULT 'utensils',
  `display_order` INT DEFAULT 0,
  `is_active` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table: menu_items
CREATE TABLE `menu_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `currency` VARCHAR(10) DEFAULT '₹',
  `image_url` VARCHAR(255) DEFAULT NULL,
  `rating` DECIMAL(2, 1) DEFAULT 4.5,
  `prep_time` VARCHAR(20) DEFAULT '15-20 min',
  `calories` INT DEFAULT NULL,
  `is_spicy` BOOLEAN DEFAULT FALSE,
  `is_vegetarian` BOOLEAN DEFAULT FALSE,
  `is_chef_special` BOOLEAN DEFAULT FALSE,
  `is_available` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Data: Insert 9 Indian Categories (including Pure Veg & Non-Veg)
INSERT INTO `categories` (`id`, `slug`, `name`, `description`, `icon`, `display_order`) VALUES
(1, 'veg', 'Pure Veg', '100% vegetarian Indian curries, paneer & snacks', 'leaf', 1),
(2, 'non-veg', 'Non-Veg', 'Juicy chicken, mutton & tandoori specialties', 'flame', 2),
(3, 'starters', 'Starters', 'Crispy pakodas, kebabs & street style chats', 'cookie', 3),
(4, 'tandoor', 'Tandoor Grills', 'Clay oven charcoal roasted tikka & kebabs', 'flame', 4),
(5, 'curries', 'Curries', 'Rich North & South Indian gravies & dals', 'soup', 5),
(6, 'biryani', 'Biryani & Rice', 'Fragrant dum biryanis & seasoned basmati rice', 'wheat', 6),
(7, 'breads', 'Breads & Thalis', 'Butter naans, rotis & complete royal thalis', 'sandwich', 7),
(8, 'desserts', 'Desserts', 'Traditional Indian mithai, halwa & kulfis', 'ice-cream', 8),
(9, 'beverages', 'Drinks & Chai', 'Masala chai, Punjabi lassi & refreshing drinks', 'coffee', 9);
