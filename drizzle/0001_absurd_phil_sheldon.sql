ALTER TABLE `stock_movements` MODIFY COLUMN `type` enum('masuk','keluar','opname','penjualan','sangrai','roasting','batal') NOT NULL;--> statement-breakpoint
UPDATE `stock_movements` SET `type` = 'roasting' WHERE `type` = 'sangrai';--> statement-breakpoint
ALTER TABLE `stock_movements` MODIFY COLUMN `type` enum('masuk','keluar','opname','penjualan','roasting','batal') NOT NULL;
