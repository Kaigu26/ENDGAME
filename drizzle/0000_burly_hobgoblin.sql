CREATE TABLE `events` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`at` integer NOT NULL,
	`kind` integer NOT NULL,
	`stamp` integer NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
