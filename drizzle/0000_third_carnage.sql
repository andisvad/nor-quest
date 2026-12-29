CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`school_id` text,
	`role` text NOT NULL,
	`display_name` text NOT NULL,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`must_change_password` integer DEFAULT true NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "valid_account_scope" CHECK(("accounts"."role" = 'admin' and "accounts"."school_id" is null) or ("accounts"."role" in ('teacher','student') and "accounts"."school_id" is not null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_username_unique` ON `accounts` (`username`);--> statement-breakpoint
CREATE INDEX `accounts_school_role_idx` ON `accounts` (`school_id`,`role`);--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_id_school_id_unique` ON `accounts` (`id`,`school_id`);--> statement-breakpoint
CREATE TABLE `school_classes` (
	`id` text PRIMARY KEY NOT NULL,
	`school_id` text NOT NULL,
	`school_year` text NOT NULL,
	`grade` integer NOT NULL,
	`section` text NOT NULL,
	FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "valid_grade" CHECK("school_classes"."grade" between 0 and 12)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `school_classes_school_id_school_year_grade_section_unique` ON `school_classes` (`school_id`,`school_year`,`grade`,`section`);--> statement-breakpoint
CREATE UNIQUE INDEX `school_classes_id_school_id_school_year_unique` ON `school_classes` (`id`,`school_id`,`school_year`);--> statement-breakpoint
CREATE UNIQUE INDEX `school_classes_id_school_id_unique` ON `school_classes` (`id`,`school_id`);--> statement-breakpoint
CREATE TABLE `student_enrollments` (
	`student_id` text NOT NULL,
	`school_id` text NOT NULL,
	`class_id` text NOT NULL,
	`school_year` text NOT NULL,
	PRIMARY KEY(`student_id`, `school_year`),
	FOREIGN KEY (`class_id`,`school_id`,`school_year`) REFERENCES `school_classes`(`id`,`school_id`,`school_year`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student_id`,`school_id`) REFERENCES `accounts`(`id`,`school_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `student_enrollments_class_idx` ON `student_enrollments` (`class_id`);--> statement-breakpoint
CREATE TABLE `login_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`attempts` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `schools` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`city` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `account_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `account_sessions_account_idx` ON `account_sessions` (`account_id`);--> statement-breakpoint
CREATE TABLE `teacher_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`school_id` text NOT NULL,
	`class_id` text NOT NULL,
	`teacher_id` text NOT NULL,
	`kind` text NOT NULL,
	`subject` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`class_id`,`school_id`) REFERENCES `school_classes`(`id`,`school_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`teacher_id`,`school_id`) REFERENCES `accounts`(`id`,`school_id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "valid_assignment" CHECK(("teacher_assignments"."kind" = 'owner' and "teacher_assignments"."subject" = '') or ("teacher_assignments"."kind" = 'subject' and length("teacher_assignments"."subject") > 0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_owner_per_class` ON `teacher_assignments` (`class_id`) WHERE "teacher_assignments"."kind" = 'owner';--> statement-breakpoint
CREATE INDEX `teacher_assignments_teacher_idx` ON `teacher_assignments` (`teacher_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `teacher_assignments_class_id_teacher_id_kind_subject_unique` ON `teacher_assignments` (`class_id`,`teacher_id`,`kind`,`subject`);