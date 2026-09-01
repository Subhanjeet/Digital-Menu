-- ==========================================================
-- MENU SYSTEM DATABASE SCHEMA & INDIAN MENU DATA (50 ITEMS)
-- Database Engine: MySQL 8.0+
-- Currency: ₹ (INR)
-- Theme Integration: Navy (#14356A), Accent Orange (#FF6600)
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `menu_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `menu_db`;

DROP TABLE IF EXISTS `menu_items`;
DROP TABLE IF EXISTS `categories`;

-- ----------------------------------------------------------
-- Table: categories
-- ----------------------------------------------------------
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

-- ----------------------------------------------------------
-- Table: menu_items
-- ----------------------------------------------------------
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

-- ----------------------------------------------------------
-- Seed Data: Insert 7 Indian Categories
-- ----------------------------------------------------------
INSERT INTO `categories` (`id`, `slug`, `name`, `description`, `icon`, `display_order`) VALUES
(1, 'starters', 'Starters', 'Crispy pakodas, kebabs & street style chats', 'cookie-bite', 1),
(2, 'tandoor', 'Tandoor Grills', 'Clay oven charcoal roasted tikka & kebabs', 'fire', 2),
(3, 'curries', 'Curries', 'Rich North & South Indian gravies & dals', 'utensils', 3),
(4, 'biryani', 'Biryani & Rice', 'Fragrant dum biryanis & seasoned basmati rice', 'bowl-rice', 4),
(5, 'breads', 'Breads & Thalis', 'Butter naans, rotis & complete royal thalis', 'bread-slice', 5),
(6, 'desserts', 'Desserts', 'Traditional Indian mithai, halwa & kulfis', 'ice-cream', 6),
(7, 'beverages', 'Drinks & Chai', 'Masala chai, Punjabi lassi & refreshing drinks', 'mug-hot', 7);

-- ----------------------------------------------------------
-- Seed Data: Insert 50 Authentic Indian Items
-- ----------------------------------------------------------
INSERT INTO `menu_items` (`id`, `category_id`, `title`, `description`, `price`, `currency`, `image_url`, `rating`, `prep_time`, `calories`, `is_spicy`, `is_vegetarian`, `is_chef_special`) VALUES
-- Starters (1 to 8)
(1, 1, 'Paneer Tikka Shashlik', 'Cottage cheese cubes marinated in spiced yogurt and mustard oil, grilled with bell peppers and onions.', 280.00, '₹', 'images/paneer-tikka-shashlik.jpg', 4.8, '15 min', 320, TRUE, TRUE, TRUE),
(2, 1, 'Crispy Samosa Chaat', 'Golden potato samosas crushed and topped with warm chana masala, sweet tamarind, mint chutney, and sev.', 180.00, '₹', 'images/crispy-samosa-chaat.jpg', 4.9, '10 min', 410, TRUE, TRUE, TRUE),
(3, 1, 'Spicy Chicken 65', 'Deep-fried chicken morsels tossed with curry leaves, red chilies, garlic, and South Indian spices.', 320.00, '₹', 'images/spicy-chicken-65.jpg', 4.7, '15 min', 450, TRUE, FALSE, FALSE),
(4, 1, 'Hara Bhara Kebab', 'Pan-fried patties made of spinach, green peas, mashed potatoes, cashew nuts, and Indian herbs.', 240.00, '₹', 'images/hara-bhara-kebab.jpg', 4.6, '12 min', 260, FALSE, TRUE, FALSE),
(5, 1, 'Mutton Seekh Kebab', 'Minced mutton blended with aromatic spices and herbs, skewered and cooked over charcoal flame.', 380.00, '₹', 'images/mutton-seekh-kebab.jpg', 4.9, '18 min', 480, TRUE, FALSE, TRUE),
(6, 1, 'Crispy Sweet Corn Chaat', 'Golden fried sweet corn kernels tossed with chaat masala, lemon juice, green chilies, and coriander.', 210.00, '₹', 'images/crispy-sweet-corn-chaat.jpg', 4.5, '10 min', 290, TRUE, TRUE, FALSE),
(7, 1, 'Amritsari Fish Fry', 'Crispy carom-seed spiced batter-fried fish fillets served with mint coriander chutney.', 360.00, '₹', 'images/amritsari-fish-fry.jpg', 4.8, '15 min', 390, TRUE, FALSE, FALSE),
(8, 1, 'Dahi Ke Kebab', 'Melt-in-mouth kebabs prepared from hung curd, paneer, cardamom powder, and crushed pistachios.', 260.00, '₹', 'images/dahi-ke-kebab.jpg', 4.7, '12 min', 280, FALSE, TRUE, FALSE),

-- Tandoor Grills (9 to 14)
(9, 2, 'Classic Tandoori Chicken', 'Whole chicken marinated in yogurt, Kashmiri red chili powder, and garam masala, roasted in tandoor.', 390.00, '₹', 'images/classic-tandoori-chicken.jpg', 4.9, '20 min', 540, TRUE, FALSE, TRUE),
(10, 2, 'Malai Paneer Tikka', 'Creamy cottage cheese cubes marinated in cashew paste, cardamom, heavy cream, and malai.', 310.00, '₹', 'images/malai-paneer-tikka.jpg', 4.8, '15 min', 380, FALSE, TRUE, FALSE),
(11, 2, 'Achari Murgh Tikka', 'Chicken chunks marinated in tangy Indian pickle spices and yogurt cooked in charcoal tandoor.', 340.00, '₹', 'images/achari-murgh-tikka.jpg', 4.7, '18 min', 430, TRUE, FALSE, FALSE),
(12, 2, 'Stuffed Mushroom Tikka', 'Button mushrooms stuffed with spiced cheese and spinach, skewered and tandoor roasted.', 290.00, '₹', 'images/stuffed-mushroom-tikka.jpg', 4.6, '15 min', 310, FALSE, TRUE, FALSE),
(13, 2, 'Tandoori Fish Tikka', 'Succulent boneless fish cubes coated with ajwain spiced yellow marinade roasted to perfection.', 410.00, '₹', 'images/tandoori-fish-tikka.jpg', 4.8, '18 min', 360, TRUE, FALSE, TRUE),
(14, 2, 'Hariyali Chicken Tikka', 'Chicken pieces marinated in fresh mint, coriander, green chilies, and yogurt grilled over coals.', 330.00, '₹', 'images/hariyali-chicken-tikka.jpg', 4.7, '16 min', 410, TRUE, FALSE, FALSE),

-- Curries & Gravies (15 to 24)
(15, 3, 'Old Delhi Butter Chicken', 'Tender tandoori chicken simmered in rich creamy tomato, butter, and dried fenugreek (kasuri methi) gravy.', 380.00, '₹', 'images/old-delhi-butter-chicken.jpg', 4.9, '20 min', 620, FALSE, FALSE, TRUE),
(16, 3, 'Paneer Butter Masala', 'Fresh cottage cheese cubes folded into velvety tomato, cashew nut, and butter gravy.', 320.00, '₹', 'images/paneer-butter-masala.jpg', 4.9, '18 min', 490, FALSE, TRUE, TRUE),
(17, 3, 'Slow-Cooked Dal Makhani', 'Black lentils slow-cooked overnight with cream, white butter, and aromatic whole spices.', 290.00, '₹', 'images/slow-cooked-dal-makhani.jpg', 4.9, '20 min', 420, FALSE, TRUE, TRUE),
(18, 3, 'Kashmiri Mutton Rogan Josh', 'Slow-cooked lamb shank in authentic Kashmiri red chili, fennel, and ginger gravy.', 440.00, '₹', 'images/kashmiri-mutton-rogan-josh.jpg', 4.9, '25 min', 680, TRUE, FALSE, TRUE),
(19, 3, 'Punjabi Chana Masala', 'Kabuli chickpeas cooked with tea bags, dry mango powder, pomegranate seeds, and Punjabi spices.', 240.00, '₹', 'images/punjabi-chana-masala.jpg', 4.6, '15 min', 350, TRUE, TRUE, FALSE),
(20, 3, 'Kadai Paneer Special', 'Cottage cheese cooked with freshly ground kadai masala, bell peppers, tomatoes, and onions.', 310.00, '₹', 'images/kadai-paneer-special.jpg', 4.7, '16 min', 460, TRUE, TRUE, FALSE),
(21, 3, 'Shahi Malai Kofta', 'Golden potato and cottage cheese dumplings served in rich saffron cashew gravy.', 330.00, '₹', 'images/shahi-malai-kofta.jpg', 4.8, '18 min', 510, FALSE, TRUE, FALSE),
(22, 3, 'Garlic Palak Paneer', 'Fresh spinach puree garlic curry cooked with fried cottage cheese cubes.', 295.00, '₹', 'images/garlic-palak-paneer.jpg', 4.6, '15 min', 380, FALSE, TRUE, FALSE),
(23, 3, 'Chicken Tikka Masala', 'Charcoal grilled chicken tikka tossed in spicy onion tomato gravy.', 370.00, '₹', 'images/chicken-tikka-masala.jpg', 4.8, '18 min', 580, TRUE, FALSE, FALSE),
(24, 3, 'Dhabha Style Egg Curry', 'Hard-boiled eggs simmered in spicy Punjabi onion tomato gravy with green chilies.', 250.00, '₹', 'images/dhabha-style-egg-curry.jpg', 4.5, '15 min', 390, TRUE, FALSE, FALSE),

-- Biryani & Rice (25 to 32)
(25, 4, 'Hyderabadi Chicken Dum Biryani', 'Long grain basmati rice layered with marinated chicken, saffron, mint, ghee, cooked on sealed dum.', 360.00, '₹', 'images/hyderabadi-chicken-dum-biryani.jpg', 4.9, '25 min', 690, TRUE, FALSE, TRUE),
(26, 4, 'Royal Mutton Dum Biryani', 'Tender mutton pieces layered with aged basmati, fried onions (barista), rose water, and spices.', 450.00, '₹', 'images/royal-mutton-dum-biryani.jpg', 4.9, '30 min', 780, TRUE, FALSE, TRUE),
(27, 4, 'Special Paneer Veg Biryani', 'Garden fresh vegetables and paneer marinated in spiced yogurt, dum cooked with aromatic rice.', 310.00, '₹', 'images/special-paneer-veg-biryani.jpg', 4.7, '20 min', 550, TRUE, TRUE, FALSE),
(28, 4, 'Lucknowi Chicken Biryani', 'Awadhi style mildly spiced chicken biryani infused with kewra water and saffron.', 370.00, '₹', 'images/lucknowi-chicken-biryani.jpg', 4.8, '22 min', 640, FALSE, FALSE, FALSE),
(29, 4, 'Jeera Rice with Desi Ghee', 'Fragrant basmati rice tempered with cumin seeds and pure desi ghee.', 160.00, '₹', 'images/jeera-rice-with-desi-ghee.jpg', 4.5, '10 min', 280, FALSE, TRUE, FALSE),
(30, 4, 'South Indian Curd Rice', 'Soft steamed rice mixed with cool yogurt, mustard seeds, curry leaves, and pomegranate.', 180.00, '₹', 'images/south-indian-curd-rice.jpg', 4.6, '10 min', 290, FALSE, TRUE, FALSE),
(31, 3, 'Egg Dum Biryani', 'Boiled eggs marinated in biryani spices cooked with dum saffron basmati rice.', 280.00, '₹', 'images/egg-dum-biryani.jpg', 4.6, '18 min', 580, TRUE, FALSE, FALSE),
(32, 4, 'Kashmiri Sweet Pulao', 'Sweet fragrant rice cooked with ghee, saffron, dried fruits, nuts, and pineapple.', 240.00, '₹', 'images/kashmiri-sweet-pulao.jpg', 4.7, '15 min', 420, FALSE, TRUE, FALSE),

-- Breads & Thalis (33 to 38)
(33, 5, 'Butter Garlic Naan', 'Refined flour leavened bread cooked in clay tandoor, brushed with minced garlic and butter.', 65.00, '₹', 'images/butter-garlic-naan.jpg', 4.9, '8 min', 210, FALSE, TRUE, TRUE),
(34, 5, 'Amritsari Stuffed Kulcha', 'Crispy layered tandoori bread stuffed with spiced potatoes, onion, and pomegranate seeds with butter.', 95.00, '₹', 'images/amritsari-stuffed-kulcha.jpg', 4.8, '10 min', 310, TRUE, TRUE, FALSE),
(35, 5, 'Butter Tandoori Roti', 'Whole wheat bread baked in tandoor oven topped with fresh white butter.', 35.00, '₹', 'images/butter-tandoori-roti.jpg', 4.6, '5 min', 140, FALSE, TRUE, FALSE),
(36, 5, 'Cheese Chili Naan', 'Soft naan stuffed with processed cheese and chopped green chilies, roasted in tandoor.', 85.00, '₹', 'images/cheese-chili-naan.jpg', 4.7, '8 min', 260, TRUE, TRUE, FALSE),
(37, 5, 'Maharaja Veg Thali', 'Complete meal: Paneer Butter Masala, Dal Makhani, Mix Veg, Jeera Rice, 2 Butter Naans, Gulab Jamun, Raita.', 390.00, '₹', 'images/maharaja-veg-thali.jpg', 4.9, '20 min', 920, TRUE, TRUE, TRUE),
(38, 5, 'Royal Non-Veg Thali', 'Complete meal: Old Delhi Butter Chicken, Mutton Curry, Dal Makhani, Biryani Rice, 2 Garlic Naans, Kheer.', 460.00, '₹', 'images/royal-non-veg-thali.jpg', 4.9, '22 min', 1080, TRUE, FALSE, TRUE),

-- Desserts (39 to 44)
(39, 6, 'Gulab Jamun with Ice Cream', 'Hot fried milk-solid dumplings soaked in rose cardamom sugar syrup served with vanilla ice cream.', 140.00, '₹', 'images/gulab-jamun-with-ice-cream.jpg', 4.9, '5 min', 380, FALSE, TRUE, TRUE),
(40, 6, 'Kesar Pista Rasmalai', 'Soft cottage cheese patties soaked in saffron pistachios scented condensed milk.', 160.00, '₹', 'images/kesar-pista-rasmalai.jpg', 4.9, '5 min', 310, FALSE, TRUE, TRUE),
(41, 6, 'Gajar Ka Halwa', 'Slow-cooked grated carrots halwa enriched with khoya, desi ghee, almonds, and cardamom.', 150.00, '₹', 'images/gajar-ka-halwa.jpg', 4.8, '5 min', 360, FALSE, TRUE, FALSE),
(42, 6, 'Shahi Tukda Special', 'Deep-fried ghee bread slices soaked in saffron rabri and topped with silver leaf (vark) and nuts.', 170.00, '₹', 'images/shahi-tukda-special.jpg', 4.7, '8 min', 420, FALSE, TRUE, FALSE),
(43, 6, 'Matka Kesar Pista Kulfi', 'Traditional dense Indian ice cream with saffron, pistachio, and cardamom served in earthen matka.', 130.00, '₹', 'images/matka-kesar-pista-kulfi.jpg', 4.8, '3 min', 260, FALSE, TRUE, FALSE),
(44, 6, 'Hot Jalebi with Rabri', 'Crispy spiral jalebis soaked in sugar syrup served alongside thick rabri.', 160.00, '₹', 'images/hot-jalebi-with-rabri.jpg', 4.8, '8 min', 450, FALSE, TRUE, FALSE),

-- Beverages & Chai (45 to 50)
(45, 7, 'Special Kulhad Masala Chai', 'Indian tea brewed with ginger, cardamom, cloves, cinnamon, and whole milk served in clay kulhad.', 60.00, '₹', 'images/special-kulhad-masala-chai.jpg', 4.9, '5 min', 110, FALSE, TRUE, TRUE),
(46, 7, 'Sweet Punjabi Mango Lassi', 'Thick creamy yogurt drink blended with Alphonso mango pulp and malai.', 120.00, '₹', 'images/sweet-punjabi-mango-lassi.jpg', 4.9, '5 min', 240, FALSE, TRUE, TRUE),
(47, 7, 'Amritsari Sweet Lassi', 'Traditional rich yogurt lassi topped with thick white butter (makhan) and almonds.', 110.00, '₹', 'images/amritsari-sweet-lassi.jpg', 4.8, '5 min', 280, FALSE, TRUE, FALSE),
(48, 7, 'Royal Kesar Thandai', 'Chilled milk drink blended with crushed almonds, melon seeds, rose petals, saffron, and black pepper.', 140.00, '₹', 'images/royal-kesar-thandai.jpg', 4.8, '5 min', 210, FALSE, TRUE, FALSE),
(49, 7, 'Chilled Jaljeera Soda', 'Refreshing cumin, mint, black salt, and lemon cooler topped with sparkling soda water.', 80.00, '₹', 'images/chilled-jaljeera-soda.jpg', 4.6, '3 min', 60, TRUE, TRUE, FALSE),
(50, 7, 'Cold Badam Milk', 'Chilled almond milk infused with saffron strands, green cardamom, and slivered almonds.', 130.00, '₹', 'images/cold-badam-milk.jpg', 4.7, '5 min', 220, FALSE, TRUE, FALSE);
