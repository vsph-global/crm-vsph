-- Additive personal dashboard setting; existing CRM rows are untouched.
CREATE TABLE `dashboard_preferences` (
  `tenant_fk` VARCHAR(191) NOT NULL,
  `user_fk` VARCHAR(191) NOT NULL,
  `daily_call_target` INTEGER NOT NULL,
  PRIMARY KEY (`tenant_fk`, `user_fk`),
  INDEX `dashboard_preferences_user_fk_idx` (`user_fk`),
  CONSTRAINT `dashboard_preferences_tenant_fk_fkey` FOREIGN KEY (`tenant_fk`) REFERENCES `tenants`(`tenant_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `dashboard_preferences_user_fk_fkey` FOREIGN KEY (`user_fk`) REFERENCES `users`(`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
