CREATE TABLE `cart_lines` (
	`cart_id` text NOT NULL,
	`variant_id` integer NOT NULL,
	`quantity` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`cart_id`, `variant_id`),
	FOREIGN KEY (`cart_id`) REFERENCES `carts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "cart_lines_quantity_check" CHECK("cart_lines"."quantity" >= 1)
);
--> statement-breakpoint
CREATE INDEX `cart_lines_cart_id_idx` ON `cart_lines` (`cart_id`);--> statement-breakpoint
CREATE INDEX `cart_lines_variant_id_idx` ON `cart_lines` (`variant_id`);--> statement-breakpoint
CREATE TABLE `carts` (
	`id` text PRIMARY KEY NOT NULL,
	`checkout_token` text NOT NULL,
	`created_at` text NOT NULL,
	`last_activity_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `carts_checkout_token_unique` ON `carts` (`checkout_token`);--> statement-breakpoint
CREATE INDEX `carts_last_activity_at_idx` ON `carts` (`last_activity_at`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`display_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_slug_unique` ON `categories` (`slug`);--> statement-breakpoint
CREATE INDEX `categories_display_order_name_idx` ON `categories` (`display_order`,`name`);--> statement-breakpoint
CREATE TABLE `collection_products` (
	`collection_id` integer NOT NULL,
	`product_id` integer NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`collection_id`, `product_id`),
	FOREIGN KEY (`collection_id`) REFERENCES `collections`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `collection_products_product_id_idx` ON `collection_products` (`product_id`);--> statement-breakpoint
CREATE TABLE `collections` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`preview_image_path` text NOT NULL,
	`preview_image_alt` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `collections_slug_unique` ON `collections` (`slug`);--> statement-breakpoint
CREATE INDEX `collections_created_at_id_idx` ON `collections` ("created_at" DESC,"id" DESC);--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` integer NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`product_name` text NOT NULL,
	`size` text NOT NULL,
	`colour` text NOT NULL,
	`unit_price_minor` integer NOT NULL,
	`quantity` integer NOT NULL,
	`line_total_minor` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "order_items_unit_price_minor_check" CHECK("order_items"."unit_price_minor" >= 0),
	CONSTRAINT "order_items_quantity_check" CHECK("order_items"."quantity" >= 1),
	CONSTRAINT "order_items_line_total_minor_check" CHECK("order_items"."line_total_minor" = "order_items"."unit_price_minor" * "order_items"."quantity")
);
--> statement-breakpoint
CREATE INDEX `order_items_order_id_position_idx` ON `order_items` (`order_id`,`position`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`reference` text NOT NULL,
	`checkout_token` text NOT NULL,
	`source_cart_id` text NOT NULL,
	`status` text DEFAULT 'Placed' NOT NULL,
	`customer_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`delivery_address` text NOT NULL,
	`subtotal_minor` integer NOT NULL,
	`delivery_fee_minor` integer NOT NULL,
	`total_minor` integer NOT NULL,
	`payment_method` text DEFAULT 'Cash on Delivery' NOT NULL,
	`currency_code` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "orders_status_check" CHECK("orders"."status" IN ('Placed')),
	CONSTRAINT "orders_payment_method_check" CHECK("orders"."payment_method" = 'Cash on Delivery'),
	CONSTRAINT "orders_subtotal_minor_check" CHECK("orders"."subtotal_minor" >= 0),
	CONSTRAINT "orders_delivery_fee_minor_check" CHECK("orders"."delivery_fee_minor" >= 0),
	CONSTRAINT "orders_total_minor_check" CHECK("orders"."total_minor" = "orders"."subtotal_minor" + "orders"."delivery_fee_minor"),
	CONSTRAINT "orders_currency_code_length_check" CHECK(length("orders"."currency_code") = 3)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_reference_unique` ON `orders` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `orders_checkout_token_unique` ON `orders` (`checkout_token`);--> statement-breakpoint
CREATE INDEX `orders_created_at_idx` ON `orders` (`created_at`);--> statement-breakpoint
CREATE TABLE `product_images` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`product_id` integer NOT NULL,
	`path` text NOT NULL,
	`alt_text` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "product_images_width_check" CHECK("product_images"."width" > 0),
	CONSTRAINT "product_images_height_check" CHECK("product_images"."height" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_images_product_id_position_unique` ON `product_images` (`product_id`,`position`);--> statement-breakpoint
CREATE INDEX `product_images_product_id_position_idx` ON `product_images` (`product_id`,`position`);--> statement-breakpoint
CREATE TABLE `product_variants` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`product_id` integer NOT NULL,
	`size` text NOT NULL,
	`colour` text NOT NULL,
	`stock` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "product_variants_stock_check" CHECK("product_variants"."stock" >= 0)
);
--> statement-breakpoint
CREATE INDEX `product_variants_product_id_idx` ON `product_variants` (`product_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `product_variants_product_id_size_colour_unique` ON `product_variants` (`product_id`,`size`,`colour`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`price_minor` integer NOT NULL,
	`category_id` integer NOT NULL,
	`is_featured` integer DEFAULT false NOT NULL,
	`display_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "products_price_minor_check" CHECK("products"."price_minor" >= 0),
	CONSTRAINT "products_is_featured_check" CHECK("products"."is_featured" IN (0, 1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_slug_unique` ON `products` (`slug`);--> statement-breakpoint
CREATE INDEX `products_category_id_idx` ON `products` (`category_id`);--> statement-breakpoint
CREATE INDEX `products_is_featured_display_order_name_idx` ON `products` (`is_featured`,`display_order`,`name`);--> statement-breakpoint
CREATE INDEX `products_display_order_name_idx` ON `products` (`display_order`,`name`);--> statement-breakpoint
CREATE TABLE `rate_limit_counters` (
	`key` text PRIMARY KEY NOT NULL,
	`window_start` integer NOT NULL,
	`count` integer NOT NULL,
	CONSTRAINT "rate_limit_counters_count_check" CHECK("rate_limit_counters"."count" >= 0)
);
--> statement-breakpoint
CREATE INDEX `rate_limit_counters_window_start_idx` ON `rate_limit_counters` (`window_start`);--> statement-breakpoint
CREATE TABLE `store_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`store_name` text NOT NULL,
	`currency_code` text NOT NULL,
	`currency_locale` text NOT NULL,
	`delivery_fee_minor` integer NOT NULL,
	`hero_eyebrow` text,
	`hero_headline` text NOT NULL,
	`hero_body` text NOT NULL,
	`hero_image_path` text NOT NULL,
	`hero_image_alt` text NOT NULL,
	`hero_cta_label` text NOT NULL,
	`hero_cta_href` text NOT NULL,
	`delivery_summary` text NOT NULL,
	`returns_summary` text NOT NULL,
	`help_delivery` text NOT NULL,
	`help_returns` text NOT NULL,
	`help_privacy` text NOT NULL,
	`help_contact` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "store_settings_id_singleton_check" CHECK("store_settings"."id" = 1),
	CONSTRAINT "store_settings_delivery_fee_minor_check" CHECK("store_settings"."delivery_fee_minor" >= 0),
	CONSTRAINT "store_settings_currency_code_length_check" CHECK(length("store_settings"."currency_code") = 3)
);
