<?php
// การเชื่อมต่อฐานข้อมูล yumi_pop (ค่าเริ่มต้นของ XAMPP: root ไม่มีรหัสผ่าน)
$DB_HOST = getenv('YP_DB_HOST') ?: 'localhost';
$DB_NAME = 'yumi_pop';
$DB_USER = getenv('YP_DB_USER') ?: 'root';
$DB_PASS = getenv('YP_DB_PASS') ?: '';

try {
    $pdo = new PDO(
        "mysql:host=$DB_HOST;dbname=$DB_NAME;charset=utf8mb4",
        $DB_USER,
        $DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    exit('เชื่อมต่อฐานข้อมูลไม่ได้ ตรวจว่าเปิด MySQL ใน XAMPP และนำเข้า yumi_pop.sql แล้ว');
}

function e($s): string
{
    return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
}

function baht($n): string
{
    return number_format((float) $n, 0) . ' บาท';
}
