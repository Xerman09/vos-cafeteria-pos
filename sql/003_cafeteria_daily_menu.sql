-- VOS Cafeteria POS — Per-Day Meal & Servings Schedule ("Tinda Today")
-- Run in vos_database so Directus exposes cafeteria_daily_menu.

CREATE TABLE IF NOT EXISTS `cafeteria_daily_menu` (
  `id` int NOT NULL AUTO_INCREMENT,
  `menu_date` date NOT NULL,
  `meal_period` enum('all_day','breakfast','lunch','merienda') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'all_day',
  `product_id` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_code` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category_slug` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'serving',
  `planned_servings` int NOT NULL DEFAULT '20',
  `sold_servings` int NOT NULL DEFAULT '0',
  `remaining_servings` int NOT NULL DEFAULT '20',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_by_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_daily_menu_date_product_period` (`menu_date`, `product_id`, `meal_period`),
  KEY `idx_daily_menu_date` (`menu_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
