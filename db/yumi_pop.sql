-- =====================================================================
-- ฐานข้อมูล yumi_pop : ร้านไอศกรีมกรีกโยเกิร์ต Yumi Pop
-- ใช้กับ PHP + MySQL/MariaDB บน XAMPP (นำเข้าใน phpMyAdmin > Import)
-- ออกแบบตาม Normalization ถึง 3NF และตรวจ BCNF / 4NF / 5NF แล้ว
-- อ้างอิง: เอกสาร Requirements Yumi Pop (FR-01 ถึง FR-05, AC-01 ถึง AC-03)
-- ข้อมูลเมนูตรงกับเว็บ (data/products.js) โดยเชื่อมกันด้วยคอลัมน์ sku
-- ข้อมูลลูกค้าและคำสั่งซื้อเป็นข้อมูลสมมติสำหรับทดสอบ
-- =====================================================================

DROP DATABASE IF EXISTS yumi_pop;
CREATE DATABASE yumi_pop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE yumi_pop;

-- 1 ลูกค้า: สั่งแบบไม่สมัครสมาชิก ระบุลูกค้าเดิมด้วยเบอร์โทร
CREATE TABLE customers (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  phone       VARCHAR(20)  NOT NULL UNIQUE,
  email       VARCHAR(254) NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2 สินค้า: ราคา = 39 x จำนวนรส
--   sku = handle ของสินค้าบนเว็บ (เช่น mini-boxset)
--   toppings_included = จำนวนท็อปปิงที่รวมในราคาแล้ว (บ็อกซ์เซ็ตบนเว็บได้ท็อปปิงเท่าจำนวนสกู๊ป)
CREATE TABLE products (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku                VARCHAR(40)   NOT NULL UNIQUE,
  name               VARCHAR(50)   NOT NULL UNIQUE,
  flavor_count       INT UNSIGNED  NOT NULL CHECK (flavor_count > 0),
  toppings_included  INT UNSIGNED  NOT NULL DEFAULT 0,
  price              DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  is_active          TINYINT(1)    NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 3 รสชาติ 5 รส (sku = รหัสตัวเลือกของ Single Scoop บนเว็บ)
CREATE TABLE flavors (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku           VARCHAR(40)  NOT NULL UNIQUE,
  name          VARCHAR(100) NOT NULL UNIQUE,
  is_signature  TINYINT(1)   NOT NULL DEFAULT 0,
  is_active     TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 4 หมวดท็อปปิง 3 หมวด: ขนม / ขนมไทย / ผลไม้
CREATE TABLE topping_categories (
  id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code  CHAR(2)     NOT NULL UNIQUE,
  name  VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- 5 ท็อปปิง 13 รายการ (sku = รหัสบนเว็บ เช่น YP-TOP-FR-KIW)
CREATE TABLE toppings (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku          VARCHAR(40)   NOT NULL UNIQUE,
  category_id  INT UNSIGNED  NOT NULL,
  name         VARCHAR(100)  NOT NULL UNIQUE,
  price        DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_active    TINYINT(1)    NOT NULL DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES topping_categories(id)
) ENGINE=InnoDB;

-- 6 คำสั่งซื้อ (FR-04, FR-05)
--   checkout_token UNIQUE: กดสั่งซ้ำหรือส่งซ้ำจากสองแท็บ ได้คำสั่งซื้อเดียว (AC-03)
CREATE TABLE orders (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number      VARCHAR(20)   NOT NULL UNIQUE,
  checkout_token    CHAR(36)      NOT NULL UNIQUE,
  customer_id       INT UNSIGNED  NOT NULL,
  fulfillment       VARCHAR(10)   NOT NULL CHECK (fulfillment IN ('pickup','delivery')),
  shipping_address  TEXT          NULL,
  shipping_fee      DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  note              TEXT          NULL,
  status            VARCHAR(20)   NOT NULL DEFAULT 'received'
                    CHECK (status IN ('received','preparing','ready','completed','cancelled')),
  order_date        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
) ENGINE=InnoDB;

-- 7 กล่องในคำสั่งซื้อ: หนึ่งคำสั่งซื้อมีได้หลายกล่อง (ตะกร้า FR-03)
--   box_price = ราคาสินค้า ณ เวลาสั่ง
CREATE TABLE order_boxes (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED  NOT NULL,
  product_id  INT UNSIGNED  NOT NULL,
  box_price   DECIMAL(10,2) NOT NULL CHECK (box_price >= 0),
  FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

-- 8 รสชาติในแต่ละกล่อง (FR-02): ผลรวม quantity ต้องเท่ากับ products.flavor_count
CREATE TABLE box_flavors (
  box_id     INT UNSIGNED NOT NULL,
  flavor_id  INT UNSIGNED NOT NULL,
  quantity   INT UNSIGNED NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (box_id, flavor_id),
  FOREIGN KEY (box_id)    REFERENCES order_boxes(id) ON DELETE CASCADE,
  FOREIGN KEY (flavor_id) REFERENCES flavors(id)
) ENGINE=InnoDB;

-- 9 ท็อปปิงในแต่ละกล่อง: unit_price = ราคา ณ เวลาสั่ง
--   ท็อปปิงที่รวมในราคาบ็อกซ์เซ็ตแล้วบันทึก unit_price = 0
CREATE TABLE box_toppings (
  box_id      INT UNSIGNED  NOT NULL,
  topping_id  INT UNSIGNED  NOT NULL,
  quantity    INT UNSIGNED  NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price  DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (box_id, topping_id),
  FOREIGN KEY (box_id)     REFERENCES order_boxes(id) ON DELETE CASCADE,
  FOREIGN KEY (topping_id) REFERENCES toppings(id)
) ENGINE=InnoDB;

-- 10 ท็อปปิงที่สั่งแยก ไม่อยู่ในกล่อง (สินค้า "Topping" บนเว็บ)
CREATE TABLE order_extras (
  order_id    INT UNSIGNED  NOT NULL,
  topping_id  INT UNSIGNED  NOT NULL,
  quantity    INT UNSIGNED  NOT NULL CHECK (quantity > 0),
  unit_price  DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
  PRIMARY KEY (order_id, topping_id),
  FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (topping_id) REFERENCES toppings(id)
) ENGINE=InnoDB;

-- 11 การชำระเงิน: reference_no UNIQUE ผลชำระซ้ำบันทึกซ้ำไม่ได้ (AC-03)
CREATE TABLE payments (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id      INT UNSIGNED  NOT NULL,
  method        VARCHAR(20)   NOT NULL CHECK (method IN ('bank_transfer','cod','card_test')),
  amount        DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
  status        VARCHAR(20)   NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','paid','failed','refunded')),
  reference_no  VARCHAR(100)  NULL UNIQUE,
  paid_at       DATETIME      NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- ข้อมูลเมนู (ตรงกับ data/products.js)
-- ---------------------------------------------------------------------
-- Double Scoop อยู่ในใบ Requirements แต่ยังไม่ขายบนเว็บ จึงตั้ง is_active = 0
INSERT INTO products (id, sku, name, flavor_count, toppings_included, price, is_active) VALUES
  (1, 'single-scoop',  'Single Scoop', 1, 0,  39.00, 1),
  (2, 'double-scoop',  'Double Scoop', 2, 0,  78.00, 0),
  (3, 'mini-boxset',   'Mini Box',     4, 4, 156.00, 1),
  (4, 'party-boxset',  'Party Box',    6, 6, 234.00, 1),
  (5, 'family-boxset', 'Family Box',   8, 8, 312.00, 1);

INSERT INTO flavors (id, sku, name, is_signature) VALUES
  (1, 'YP-SS-dubai-choc',     'Dubai Chocolate',   1),
  (2, 'YP-SS-straw-yog',      'Strawberry Yogurt', 0),
  (3, 'YP-SS-mango-yog',      'Mango Yogurt',      0),
  (4, 'YP-SS-pistachio',      'Pistachio',         0),
  (5, 'YP-SS-cookies-cream',  'Cookies & Cream',   0);

INSERT INTO topping_categories (id, code, name) VALUES
  (1, 'FR', 'ผลไม้'),
  (2, 'DS', 'ขนม'),
  (3, 'TH', 'ขนมไทย');

INSERT INTO toppings (id, sku, category_id, name, price) VALUES
  (1,  'YP-TOP-FR-STR', 1, 'Strawberry',             10.00),
  (2,  'YP-TOP-FR-MAN', 1, 'Mango',                  10.00),
  (3,  'YP-TOP-FR-BLU', 1, 'Blueberry',              10.00),
  (4,  'YP-TOP-FR-KIW', 1, 'Kiwi',                   10.00),
  (5,  'YP-TOP-DS-BRO', 2, 'Brownie Bites',           5.00),
  (6,  'YP-TOP-DS-CHO', 2, 'Chocolate Chips',         5.00),
  (7,  'YP-TOP-DS-COR', 2, 'Corn Flakes',             5.00),
  (8,  'YP-TOP-DS-MOC', 2, 'Mochi',                  10.00),
  (9,  'YP-TOP-DS-STI', 2, 'Sticky Rice',            10.00),
  (10, 'YP-TOP-TH-COJ', 3, 'Coconut Jelly',          10.00),
  (11, 'YP-TOP-TH-TOA', 3, 'Mini Thai Toast',        10.00),
  (12, 'YP-TOP-TH-PAL', 3, 'Palm Sugar Crumble',     10.00),
  (13, 'YP-TOP-TH-BAN', 3, 'Banana in Coconut Milk', 10.00);

-- ---------------------------------------------------------------------
-- ข้อมูลตัวอย่าง 3 คำสั่งซื้อ (สมมติ)
-- ---------------------------------------------------------------------
INSERT INTO customers (id, name, phone, email) VALUES
  (1, 'ณัฐชา ใจดี',   '0812345678', 'nattacha@example.com'),
  (2, 'ปกรณ์ ศรีสุข', '0897654321', NULL);

INSERT INTO orders (id, order_number, checkout_token, customer_id, fulfillment, shipping_address, shipping_fee, status, order_date) VALUES
  (1, 'YP-000001', '6f1c2a10-0000-4000-8000-000000000001', 1, 'delivery', '99/1 ถ.สุขุมวิท ต.ปากน้ำ อ.เมือง จ.สมุทรปราการ 10270', 0.00, 'completed', '2026-11-20 13:05:00'),
  (2, 'YP-000002', '6f1c2a10-0000-4000-8000-000000000002', 2, 'pickup',   NULL,                                                  0.00, 'ready',     '2026-11-21 15:40:00'),
  (3, 'YP-000003', '6f1c2a10-0000-4000-8000-000000000003', 1, 'delivery', '99/1 ถ.สุขุมวิท ต.ปากน้ำ อ.เมือง จ.สมุทรปราการ 10270', 40.00, 'preparing', '2026-11-25 11:15:00');

-- คำสั่งซื้อ 1 มี 2 กล่อง, คำสั่งซื้อ 2 และ 3 มีอย่างละ 1 กล่อง
INSERT INTO order_boxes (id, order_id, product_id, box_price) VALUES
  (1, 1, 5, 312.00),  -- Family Box
  (2, 1, 1,  39.00),  -- Single Scoop
  (3, 2, 3, 156.00),  -- Mini Box
  (4, 3, 1,  39.00);  -- Single Scoop

INSERT INTO box_flavors (box_id, flavor_id, quantity) VALUES
  (1, 3, 3), (1, 4, 3), (1, 5, 2),   -- Family: Mango Yogurt 3, Pistachio 3, Cookies & Cream 2 (AC-01)
  (2, 1, 1),                         -- Single: Dubai Chocolate
  (3, 1, 2), (3, 2, 2),              -- Mini: Dubai Chocolate 2, Strawberry Yogurt 2
  (4, 4, 1);                         -- Single: Pistachio

-- ท็อปปิงในบ็อกซ์เซ็ตรวมในราคาแล้ว (unit_price 0) ส่วน Single Scoop คิดเพิ่ม
INSERT INTO box_toppings (box_id, topping_id, quantity, unit_price) VALUES
  (1, 8, 2, 0.00), (1, 1, 2, 0.00), (1, 10, 2, 0.00), (1, 5, 2, 0.00),  -- Family: 8 ท็อปปิง
  (2, 1, 1, 10.00),                                                      -- Single + Strawberry
  (3, 5, 2, 0.00), (3, 4, 2, 0.00);                                      -- Mini: 4 ท็อปปิง

-- คำสั่งซื้อ 3 สั่งท็อปปิงแยกเพิ่ม 2 ถ้วย
INSERT INTO order_extras (order_id, topping_id, quantity, unit_price) VALUES
  (3, 11, 2, 10.00);  -- Mini Thai Toast x2

INSERT INTO payments (order_id, method, amount, status, reference_no, paid_at) VALUES
  (1, 'bank_transfer', 361.00, 'paid',    'TRX-1001', '2026-11-20 13:07:00'),
  (2, 'cod',           156.00, 'pending', NULL,       NULL),
  (3, 'bank_transfer',  99.00, 'paid',    'TRX-1003', '2026-11-25 11:16:00');

-- ---------------------------------------------------------------------
-- คำสั่งตรวจ: ยอดรวมแต่ละคำสั่งซื้อ (ไม่เก็บยอดรวมในตาราง คำนวณตอนแสดงผล)
-- ผลที่ควรได้ (total): YP-000001 = 361, YP-000002 = 156, YP-000003 = 99
-- ---------------------------------------------------------------------
-- SELECT s.order_number, s.customer_name, s.status, s.subtotal, s.shipping_fee,
--        s.subtotal + s.shipping_fee AS total
-- FROM (
--   SELECT o.order_number, c.name AS customer_name, o.status, o.shipping_fee,
--          COALESCE((SELECT SUM(b.box_price) FROM order_boxes b WHERE b.order_id = o.id), 0)
--          + COALESCE((SELECT SUM(t.quantity * t.unit_price)
--                      FROM box_toppings t JOIN order_boxes b2 ON b2.id = t.box_id
--                      WHERE b2.order_id = o.id), 0)
--          + COALESCE((SELECT SUM(x.quantity * x.unit_price) FROM order_extras x WHERE x.order_id = o.id), 0)
--          AS subtotal
--   FROM orders o
--   JOIN customers c ON c.id = o.customer_id
-- ) s
-- ORDER BY s.order_number;

-- คำสั่งตรวจกล่องที่จำนวนรสไม่ตรงขนาด (ต้องไม่มีแถว)
-- SELECT b.id, p.name, p.flavor_count, SUM(f.quantity) AS chosen
-- FROM order_boxes b
-- JOIN products p ON p.id = b.product_id
-- JOIN box_flavors f ON f.box_id = b.id
-- GROUP BY b.id, p.name, p.flavor_count
-- HAVING SUM(f.quantity) <> p.flavor_count;
