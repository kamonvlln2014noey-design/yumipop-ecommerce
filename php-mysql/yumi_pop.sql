-- Yumi Pop: ฐานข้อมูล yumi_pop (8 ตาราง) สำหรับ MySQL/MariaDB บน XAMPP
-- นำเข้าผ่าน phpMyAdmin > Import หรือ: mysql -u root < yumi_pop.sql

SET NAMES utf8mb4;

DROP DATABASE IF EXISTS yumi_pop;
CREATE DATABASE yumi_pop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE yumi_pop;

-- 1 ลูกค้า
CREATE TABLE customers (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(150) NOT NULL,
  phone      VARCHAR(20)  NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_phone (phone)
) ENGINE=InnoDB;

-- 2 ชุดสินค้า
CREATE TABLE box_sets (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name        VARCHAR(50)   NOT NULL,
  scoop_count INT UNSIGNED  NOT NULL,
  price       DECIMAL(10,2) NOT NULL,
  is_active   TINYINT(1)    NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_box_sets_name (name),
  CONSTRAINT chk_box_sets_scoop CHECK (scoop_count > 0)
) ENGINE=InnoDB;

-- 3 รสชาติ
CREATE TABLE flavors (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name      VARCHAR(100) NOT NULL,
  is_active TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_flavors_name (name)
) ENGINE=InnoDB;

-- 4 หมวดท็อปปิง
CREATE TABLE topping_categories (
  id   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_topping_categories_name (name)
) ENGINE=InnoDB;

-- 5 ท็อปปิง
CREATE TABLE toppings (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED  NOT NULL,
  name        VARCHAR(100)  NOT NULL,
  price       DECIMAL(10,2) NOT NULL DEFAULT 0,
  is_active   TINYINT(1)    NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_toppings_name (name),
  CONSTRAINT fk_toppings_category FOREIGN KEY (category_id) REFERENCES topping_categories (id)
) ENGINE=InnoDB;

-- 6 คำสั่งซื้อ
CREATE TABLE orders (
  id           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  order_number VARCHAR(30)   NOT NULL,
  customer_id  INT UNSIGNED  NOT NULL,
  box_set_id   INT UNSIGNED  NOT NULL,
  box_price    DECIMAL(10,2) NOT NULL,
  order_date   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_number (order_number),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT fk_orders_box_set  FOREIGN KEY (box_set_id)  REFERENCES box_sets (id)
) ENGINE=InnoDB;

-- 7 รสชาติในคำสั่งซื้อ
CREATE TABLE order_flavors (
  order_id  INT UNSIGNED NOT NULL,
  flavor_id INT UNSIGNED NOT NULL,
  quantity  INT UNSIGNED NOT NULL,
  PRIMARY KEY (order_id, flavor_id),
  CONSTRAINT fk_of_order  FOREIGN KEY (order_id)  REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_of_flavor FOREIGN KEY (flavor_id) REFERENCES flavors (id),
  CONSTRAINT chk_of_qty CHECK (quantity > 0)
) ENGINE=InnoDB;

-- 8 ท็อปปิงในคำสั่งซื้อ
CREATE TABLE order_toppings (
  order_id   INT UNSIGNED  NOT NULL,
  topping_id INT UNSIGNED  NOT NULL,
  quantity   INT UNSIGNED  NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_id, topping_id),
  CONSTRAINT fk_ot_order   FOREIGN KEY (order_id)   REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_ot_topping FOREIGN KEY (topping_id) REFERENCES toppings (id),
  CONSTRAINT chk_ot_qty CHECK (quantity > 0)
) ENGINE=InnoDB;

-- ข้อมูลสินค้า ตามสไลด์แบรนด์ Yumi Pop (39 บาทต่อสกูป)
INSERT INTO box_sets (id, name, scoop_count, price) VALUES
  (1, 'Mini Box Set',   4, 156.00),
  (2, 'Party Box Set',  6, 234.00),
  (3, 'Family Box Set', 8, 312.00);

INSERT INTO flavors (id, name) VALUES
  (1, 'Cookies & Cream'),
  (2, 'Pistachio'),
  (3, 'Strawberry Yogurt'),
  (4, 'Mango'),
  (5, 'Dubai Chocolate');

INSERT INTO topping_categories (id, name) VALUES
  (1, 'Fruit'), (2, 'Snack'), (3, 'Thai Dessert');

-- ราคาท็อปปิงเป็นค่าตัวอย่าง รอร้านยืนยัน
INSERT INTO toppings (id, category_id, name, price) VALUES
  (1, 1, 'สตรอว์เบอร์รี', 15.00),
  (2, 1, 'มะม่วง',       15.00),
  (3, 1, 'บลูเบอร์รี',    15.00),
  (4, 1, 'กีวี',          15.00),
  (5, 2, 'บราวนี่',       10.00),
  (6, 2, 'ช็อกโกแลตบอล', 10.00),
  (7, 2, 'คอร์นเฟลก',     10.00),
  (8, 3, 'โมจิ',          20.00),
  (9, 3, 'ข้าวเหนียวมูน', 20.00);

-- คำสั่งซื้อตัวอย่าง 3 ใบ ยอดรวม 342, 171 และ 176 บาท
INSERT INTO customers (id, name, phone) VALUES
  (1, 'ณัฐชา ใจดี',   '081-234-5678'),
  (2, 'ปกรณ์ ศรีสุข', '089-765-4321');

INSERT INTO orders (id, order_number, customer_id, box_set_id, box_price, order_date) VALUES
  (1, 'YP-000001', 1, 3, 312.00, '2026-11-20 13:15:00'),
  (2, 'YP-000002', 2, 1, 156.00, '2026-11-21 16:40:00'),
  (3, 'YP-000003', 1, 1, 156.00, '2026-11-25 11:05:00');

INSERT INTO order_flavors (order_id, flavor_id, quantity) VALUES
  (1, 3, 4), (1, 4, 4),
  (2, 1, 2), (2, 2, 2),
  (3, 4, 4);

INSERT INTO order_toppings (order_id, topping_id, quantity, unit_price) VALUES
  (1, 7, 1, 10.00), (1, 9, 1, 20.00),
  (2, 1, 1, 15.00),
  (3, 9, 1, 20.00);
