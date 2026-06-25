ALTER TABLE `employees` ADD `employee_no` varchar(20);--> statement-breakpoint
ALTER TABLE `employees` ADD CONSTRAINT `employees_employee_no_unique` UNIQUE(`employee_no`);