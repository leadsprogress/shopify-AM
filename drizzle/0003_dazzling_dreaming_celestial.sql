CREATE INDEX `events_order` ON `commerce_events` (`order_id`,`created`);--> statement-breakpoint
CREATE INDEX `evidence_order` ON `commerce_evidence` (`order_id`);--> statement-breakpoint
CREATE INDEX `outbox_due` ON `commerce_outbox` (`status`,`next_attempt`);--> statement-breakpoint
CREATE INDEX `outbox_order` ON `commerce_outbox` (`order_id`);--> statement-breakpoint
CREATE INDEX `records_kind_owner` ON `records` (`kind`,`owner`);