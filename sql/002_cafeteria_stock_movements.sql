-- VOS Cafeteria POS — Stock-In & Inventory Movements for Packaged/Retail Goods
-- Run in vos_database so Directus exposes cafeteria_stock_movements.

CREATE TABLE IF NOT EXISTS `cafeteria_stock_movements` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_code` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pc',
  `movement_type` enum('stock_in','adjustment','spoilage') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'stock_in',
  `qty_change` int NOT NULL,
  `qty_before` int NOT NULL DEFAULT '0',
  `qty_after` int NOT NULL DEFAULT '0',
  `unit_cost` decimal(10,2) DEFAULT NULL,
  `total_cost` decimal(10,2) DEFAULT NULL,
  `supplier` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reference_no` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `recorded_by_id` int DEFAULT NULL,
  `recorded_by_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_stock_movements_product` (`product_id`),
  KEY `idx_stock_movements_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
