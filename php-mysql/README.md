# Yumi Pop: เว็บสั่งกล่องไอศกรีม (PHP + MySQL บน XAMPP)

## ติดตั้ง
1. คัดลอกโฟลเดอร์ `php-mysql` ไปไว้ที่ `C:\xampp\htdocs\yumipop`
2. เปิด XAMPP Control Panel แล้วกด Start ที่ Apache และ MySQL
3. เปิด http://localhost/phpmyadmin → แท็บ Import → เลือก `yumi_pop.sql` → Import
4. เปิด http://localhost/yumipop/

ถ้า MySQL ตั้งรหัสผ่านไว้ ให้แก้ `$DB_PASS` ใน `includes/db.php`

## ไฟล์
| ไฟล์ | หน้าที่ |
| --- | --- |
| index.php | หน้าแรก + ช่องติดตามคำสั่งซื้อ |
| boxset.php | เลือก Box Set (อ่าน box_sets) |
| flavors.php | เลือกรสชาติให้ครบจำนวนสกูป (AC-01, AC-02) |
| toppings.php | เลือกท็อปปิงตามหมวด |
| summary.php | สรุป + กรอกชื่อ/เบอร์ + Confirm (AC-03) |
| confirm_order.php | ตรวจซ้ำและบันทึก 4 ตารางใน transaction เดียว |
| success.php | แสดงคำสั่งซื้อจากเลข YP-xxxxxx |
| includes/db.php | เชื่อมต่อ PDO utf8mb4 |
| assets/app.js | จัดการ LocalStorage key `yumipop_order` |
| demo.html | เดโมไฟล์เดียว เปิดในเบราว์เซอร์ได้เลย บันทึกคำสั่งซื้อในเบราว์เซอร์แทน MySQL |
| tests/suite.js | Test Case 45 กรณี (Playwright) รันด้วย `node tests/suite.js` ขณะเปิดเว็บที่ http://127.0.0.1:8080/ |

## ภาพหน้าจอ

| หน้าแรก | เลือกรสชาติ |
| --- | --- |
| ![หน้าแรก](docs/screenshots/1-home.png) | ![เลือกรสชาติ](docs/screenshots/3-flavors.png) |
| **สรุปรายการ** | **สั่งซื้อสำเร็จ** |
| ![สรุป](docs/screenshots/5-summary.png) | ![สำเร็จ](docs/screenshots/6-success.png) |

## ผลทดสอบ (PHP 8.3 + MariaDB)
- AC-01: Family Box Set เลือก 8 สกูป → หน้าสรุป 312 บาท + ท็อปปิง 30 = 342 บาท
- AC-02: Mini Box Set เลือกครบ 4 แล้วกดเพิ่ม → ข้อความ "เลือกได้สูงสุด 4 สกูป" จำนวนคงที่ 4
- AC-03: ดับเบิลคลิก Confirm หรือกดพร้อมกันจากสองแท็บ → ได้คำสั่งซื้อ 1 ใบ
- Test Case ทั้งหมด 45 กรณีผ่านครบ
- ส่งข้อมูลปลอมตรงไปที่ confirm_order.php (สกูปไม่ครบ, id ซ้ำ, ท็อปปิงไม่มีจริง, ไม่กรอกชื่อ) → ถูกปฏิเสธทั้งหมดและ rollback
