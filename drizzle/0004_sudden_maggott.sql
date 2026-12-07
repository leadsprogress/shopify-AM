CREATE TABLE `auth_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`email` text,
	`phone` text,
	`username` text,
	`password_hash` text NOT NULL,
	`role` text DEFAULT 'Customer' NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`must_change` integer DEFAULT 0 NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auth_accounts_owner_id_unique` ON `auth_accounts` (`owner_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `auth_accounts_email_unique` ON `auth_accounts` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `auth_accounts_phone_unique` ON `auth_accounts` (`phone`);--> statement-breakpoint
CREATE UNIQUE INDEX `auth_accounts_username_unique` ON `auth_accounts` (`username`);--> statement-breakpoint
CREATE TABLE `auth_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text,
	`identifier` text NOT NULL,
	`status` text NOT NULL,
	`created` text NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `auth_resets` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`version` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `auth_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`version` integer NOT NULL,
	`created` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sessions_account` ON `auth_sessions` (`account_id`);
--> statement-breakpoint
INSERT OR IGNORE INTO records(id,kind,owner,data,created,updated) VALUES('range-medicines','ranges','store','{"id": "range-medicines", "name": "Medicines & care", "slug": "medicines", "icon": "Pill", "description": "Explore medicines and check prescription requirements.", "categoryTerms": "", "excludeTerms": "ayurvedic\nherbal\nnutraceutical\nwellness\nvitamin\nsupplement\ndevice\nmedical equipment", "order": 1, "status": "published", "productIds": [], "excludedProductIds": []}',datetime('now'),datetime('now'));

--> statement-breakpoint
INSERT OR IGNORE INTO records(id,kind,owner,data,created,updated) VALUES('range-devices','ranges','store','{"id": "range-devices", "name": "Medical devices", "slug": "medical-devices", "icon": "Stethoscope", "description": "Devices and equipment for everyday home care.", "categoryTerms": "device\nmedical equipment", "excludeTerms": "", "order": 2, "status": "published", "productIds": [], "excludedProductIds": []}',datetime('now'),datetime('now'));

--> statement-breakpoint
INSERT OR IGNORE INTO records(id,kind,owner,data,created,updated) VALUES('range-wellness','ranges','store','{"id": "range-wellness", "name": "Wellness essentials", "slug": "wellness", "icon": "Leaf", "description": "Explore wellness, supplements and herbal care.", "categoryTerms": "ayurvedic\nherbal\nnutraceutical\nwellness\nvitamin\nsupplement", "excludeTerms": "", "order": 3, "status": "published", "productIds": [], "excludedProductIds": []}',datetime('now'),datetime('now'));
