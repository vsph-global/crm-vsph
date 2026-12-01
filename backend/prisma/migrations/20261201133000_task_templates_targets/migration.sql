-- Additive: existing ordinary tasks and history retain all existing values.
CREATE TABLE `task_templates` (
  `template_id` VARCHAR(191) NOT NULL,
  `tenant_fk` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `subject` VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `category` VARCHAR(191) NULL,
  `priority` ENUM('NORMAL', 'HIGH', 'LOW') NOT NULL DEFAULT 'NORMAL',
  `due_days` INT NULL,
  `target` INT NULL,
  `unit` VARCHAR(191) NULL,
  `active` BOOLEAN NOT NULL DEFAULT true,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  PRIMARY KEY (`template_id`),
  INDEX `task_templates_tenant_fk_active_idx` (`tenant_fk`, `active`),
  CONSTRAINT `task_templates_tenant_fk_fkey` FOREIGN KEY (`tenant_fk`) REFERENCES `tenants`(`tenant_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `tasks`
  ADD COLUMN `task_template_key` VARCHAR(191) NULL,
  ADD COLUMN `task_template_name` VARCHAR(191) NULL,
  ADD COLUMN `task_category` VARCHAR(191) NULL,
  ADD COLUMN `task_target` INT NULL,
  ADD COLUMN `task_unit` VARCHAR(191) NULL,
  ADD COLUMN `task_quantity` INT NULL,
  ADD COLUMN `task_revision` INT NOT NULL DEFAULT 0;

ALTER TABLE `task_updates`
  ADD COLUMN `previous_quantity` INT NULL,
  ADD COLUMN `new_quantity` INT NULL;
