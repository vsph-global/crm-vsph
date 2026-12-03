-- Preserve all existing records; classify explicitly in the library.
ALTER TABLE `email_templates` ADD COLUMN `category` ENUM('UNCATEGORIZED', 'ONBOARDING', 'SALES_OUTREACH', 'CLIENT_RELATIONS', 'FINANCE', 'OPERATIONS', 'MARKETING', 'ACCOUNT_SECURITY') NOT NULL DEFAULT 'UNCATEGORIZED';
