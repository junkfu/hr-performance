CREATE TABLE `accounts` (
	`user_id` varchar(36) NOT NULL,
	`type` varchar(50) NOT NULL,
	`provider` varchar(100) NOT NULL,
	`provider_account_id` varchar(255) NOT NULL,
	`refresh_token` text,
	`access_token` text,
	`expires_at` int,
	`token_type` varchar(50),
	`scope` varchar(255),
	`id_token` text,
	`session_state` varchar(255),
	CONSTRAINT `accounts_provider_provider_account_id_pk` PRIMARY KEY(`provider`,`provider_account_id`)
);
--> statement-breakpoint
CREATE TABLE `cycles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`year` int NOT NULL,
	`phase` enum('setup','midyear','yearend','closed') NOT NULL DEFAULT 'setup',
	`start_date` date NOT NULL,
	`end_date` date NOT NULL,
	`mid_deadline` date NOT NULL,
	`year_deadline` date NOT NULL,
	CONSTRAINT `cycles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `departments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`manager_employee_id` int,
	CONSTRAINT `departments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `employees` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` varchar(36),
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`job_title` varchar(100) NOT NULL DEFAULT '',
	`department_id` int,
	`manager_id` int,
	`role` enum('employee','manager','hr','ceo') NOT NULL DEFAULT 'employee',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `employees_id` PRIMARY KEY(`id`),
	CONSTRAINT `employees_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `evaluations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cycle_id` int NOT NULL,
	`employee_id` int NOT NULL,
	`status` enum('draft','pending_review','locked','self_submitted','manager_done','acknowledged') NOT NULL DEFAULT 'draft',
	`self_overall_comment` text,
	`midyear_score_adjustment` int NOT NULL DEFAULT 0,
	`submitted_at` date,
	`locked_at` date,
	`mid_self_submitted_at` date,
	`mid_manager_submitted_at` date,
	`mid_acknowledged_at` date,
	`year_self_submitted_at` date,
	`year_manager_submitted_at` date,
	`year_acknowledged_at` date,
	CONSTRAINT `evaluations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `interview_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`evaluation_id` int NOT NULL,
	`phase` enum('midyear','yearend') NOT NULL,
	`manager_notes` text,
	`strengths_notes` text,
	`improvement_notes` text,
	`development_plan` text,
	`created_at` date NOT NULL,
	`acknowledged_at` date,
	`employee_response` text,
	CONSTRAINT `interview_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `kpi_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cycle_id` int NOT NULL,
	`employee_id` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`weight` int NOT NULL,
	`unit` varchar(50),
	`mid_target_value` decimal(14,4),
	`mid_actual` decimal(14,4),
	`mid_self_comment` text,
	`year_target_value` decimal(14,4),
	`year_actual` decimal(14,4),
	`year_self_comment` text,
	CONSTRAINT `kpi_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `kpi_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`suggested_weight` int NOT NULL,
	`unit` varchar(50),
	`category` varchar(100) NOT NULL,
	CONSTRAINT `kpi_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`session_token` varchar(255) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`expires` timestamp NOT NULL,
	CONSTRAINT `sessions_session_token` PRIMARY KEY(`session_token`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`name` varchar(255),
	`email` varchar(255) NOT NULL,
	`email_verified` timestamp(3),
	`image` varchar(500),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `verification_tokens` (
	`identifier` varchar(255) NOT NULL,
	`token` varchar(255) NOT NULL,
	`expires` timestamp NOT NULL,
	CONSTRAINT `verification_tokens_identifier_token_pk` PRIMARY KEY(`identifier`,`token`)
);
--> statement-breakpoint
ALTER TABLE `accounts` ADD CONSTRAINT `accounts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employees` ADD CONSTRAINT `employees_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `evaluations` ADD CONSTRAINT `evaluations_cycle_id_cycles_id_fk` FOREIGN KEY (`cycle_id`) REFERENCES `cycles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `evaluations` ADD CONSTRAINT `evaluations_employee_id_employees_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `interview_records` ADD CONSTRAINT `interview_records_evaluation_id_evaluations_id_fk` FOREIGN KEY (`evaluation_id`) REFERENCES `evaluations`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kpi_items` ADD CONSTRAINT `kpi_items_cycle_id_cycles_id_fk` FOREIGN KEY (`cycle_id`) REFERENCES `cycles`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kpi_items` ADD CONSTRAINT `kpi_items_employee_id_employees_id_fk` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `email_idx` ON `employees` (`email`);--> statement-breakpoint
CREATE INDEX `manager_idx` ON `employees` (`manager_id`);--> statement-breakpoint
CREATE INDEX `dept_idx` ON `employees` (`department_id`);--> statement-breakpoint
CREATE INDEX `eval_emp_cycle_idx` ON `evaluations` (`employee_id`,`cycle_id`);--> statement-breakpoint
CREATE INDEX `emp_cycle_idx` ON `kpi_items` (`employee_id`,`cycle_id`);