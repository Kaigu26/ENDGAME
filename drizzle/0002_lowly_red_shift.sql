CREATE TABLE `pairs` (
	`host` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`guest` text,
	`created` integer NOT NULL,
	`since` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pairs_code_unique` ON `pairs` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `pairs_guest_unique` ON `pairs` (`guest`);--> statement-breakpoint
CREATE TABLE `plans` (
	`owner` text PRIMARY KEY NOT NULL,
	`config` text NOT NULL,
	`revision` integer NOT NULL
);
