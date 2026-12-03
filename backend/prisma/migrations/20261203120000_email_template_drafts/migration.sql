-- Additive migration: existing templates remain READY; no content or references rewritten.
ALTER TABLE `email_templates` ADD COLUMN `status` ENUM('READY', 'DRAFT') NOT NULL DEFAULT 'READY';
