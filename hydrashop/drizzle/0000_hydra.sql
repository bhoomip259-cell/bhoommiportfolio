CREATE TABLE `inventory` (
  `owner` text NOT NULL,
  `product_id` text NOT NULL,
  `quantity` integer NOT NULL CHECK(quantity >= 0 AND quantity <= 9999),
  PRIMARY KEY (`owner`, `product_id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
  `id` text PRIMARY KEY NOT NULL,
  `owner` text NOT NULL,
  `date` text NOT NULL,
  `total` integer NOT NULL CHECK(total >= 0)
);
--> statement-breakpoint
CREATE TABLE `order_items` (
  `order_id` text NOT NULL REFERENCES orders(id),
  `product_id` text NOT NULL,
  `name` text NOT NULL,
  `quantity` integer NOT NULL CHECK(quantity > 0),
  `price` integer NOT NULL CHECK(price >= 0),
  PRIMARY KEY (`order_id`, `product_id`)
);
--> statement-breakpoint
CREATE INDEX `orders_owner_date` ON `orders` (`owner`, `date`);
