-- VOS Cafeteria POS — Module 1: Product & Amount Registration
-- Supports both Cooked Kitchen Dishes (Ulam/Silog/Rice) and Packaged Retail Goods (Softdrinks, Biscuits, Junk Food, Noodles).

CREATE TABLE IF NOT EXISTS `cafeteria_categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_cafeteria_category_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cafeteria_products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_code` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `barcode` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `item_type` enum('cooked','packaged') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cooked',
  `category_slug` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'serving',
  `pricing_mode` enum('fixed','variants') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'fixed',
  `selling_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `cost_price` decimal(10,2) DEFAULT NULL,
  `variants_json` json DEFAULT NULL COMMENT 'Array of { id, label, price } for Half/Whole or drink size options',
  `track_stock` tinyint(1) NOT NULL DEFAULT '0',
  `stock_qty` int DEFAULT NULL,
  `low_stock_threshold` int DEFAULT NULL,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_available_today` tinyint(1) NOT NULL DEFAULT '1',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_cafeteria_product_code` (`product_code`),
  KEY `idx_cafeteria_products_barcode` (`barcode`),
  KEY `idx_cafeteria_products_category` (`category_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `cafeteria_categories` (`slug`, `name`, `sort_order`) VALUES
  ('ulam', 'Ulam (Viands)', 1),
  ('silog', 'Silog & Meals', 2),
  ('kanin', 'Kanin (Rice)', 3),
  ('sabaw', 'Sabaw (Soup)', 4),
  ('merienda', 'Merienda', 5),
  ('softdrinks', 'Softdrinks', 6),
  ('inumin', 'Water, Coffee & Juice', 7),
  ('biscuits', 'Biscuits & Bread', 8),
  ('junkfood', 'Junk Food / Chips', 9),
  ('noodles', 'Instant / Cup Noodles', 10),
  ('addons', 'Add-ons & Supplies', 11);
