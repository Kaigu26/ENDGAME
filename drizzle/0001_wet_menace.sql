CREATE TABLE `fields` (
	`owner` text NOT NULL,
	`kind` integer NOT NULL,
	`name` text NOT NULL,
	`normalized` text NOT NULL,
	PRIMARY KEY(`owner`, `kind`)
);
