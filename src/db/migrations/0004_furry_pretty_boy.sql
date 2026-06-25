CREATE TABLE `care_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` enum('C','A','R','E') NOT NULL,
	`name` varchar(100) NOT NULL,
	`definition` text NOT NULL,
	`display_order` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `care_templates_id` PRIMARY KEY(`id`),
	CONSTRAINT `care_templates_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `competency_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`category` varchar(100) NOT NULL,
	`category_definition` text NOT NULL,
	`display_order` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `competency_templates_id` PRIMARY KEY(`id`),
	CONSTRAINT `competency_templates_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `evaluation_care_scores` (
	`id` int AUTO_INCREMENT NOT NULL,
	`evaluation_id` int NOT NULL,
	`care_template_id` int NOT NULL,
	`self_score` int,
	`manager_score` int,
	`self_comment` text,
	`manager_comment` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `evaluation_care_scores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `evaluation_competencies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`evaluation_id` int NOT NULL,
	`competency_template_id` int NOT NULL,
	`self_score` int,
	`manager_score` int,
	`self_comment` text,
	`manager_comment` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` timestamp,
	CONSTRAINT `evaluation_competencies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `departments` ADD `parent_department_id` int;--> statement-breakpoint
ALTER TABLE `evaluation_care_scores` ADD CONSTRAINT `fk_eval_care_eval` FOREIGN KEY (`evaluation_id`) REFERENCES `evaluations`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `evaluation_care_scores` ADD CONSTRAINT `fk_eval_care_template` FOREIGN KEY (`care_template_id`) REFERENCES `care_templates`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `evaluation_competencies` ADD CONSTRAINT `fk_eval_comp_eval` FOREIGN KEY (`evaluation_id`) REFERENCES `evaluations`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `evaluation_competencies` ADD CONSTRAINT `fk_eval_comp_template` FOREIGN KEY (`competency_template_id`) REFERENCES `competency_templates`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `eval_care_idx` ON `evaluation_care_scores` (`evaluation_id`);--> statement-breakpoint
CREATE INDEX `eval_competency_idx` ON `evaluation_competencies` (`evaluation_id`);