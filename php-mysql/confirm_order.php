<?php
// รับคำสั่งซื้อจาก summary.php (JSON ผ่าน fetch POST) แล้วบันทึกใน transaction เดียว
require __DIR__ . '/includes/db.php';
header('Content-Type: application/json; charset=utf-8');

function fail(string $msg, int $code = 422): void
{
    http_response_code($code);
    echo json_encode(['error' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    fail('ต้องส่งด้วย POST', 405);
}

$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) {
    fail('ข้อมูลที่ส่งมาไม่ถูกต้อง', 400);
}

// กันบันทึกซ้ำ (AC-03): session ล็อกไฟล์ไว้จนจบคำขอ คำขอจากแท็บอื่นของเบราว์เซอร์เดียวกันจึงต้องรอคิว
// ถ้า token ของตะกร้านี้เคยบันทึกแล้ว ให้ตอบเลขคำสั่งซื้อเดิมแทนการสร้างใหม่
$token = (string) ($in['token'] ?? '');
if (!preg_match('/^[A-Za-z0-9-]{8,64}$/', $token)) {
    fail('ข้อมูลตะกร้าไม่ถูกต้อง กรุณาเริ่มเลือกใหม่', 400);
}
session_start();
if (isset($_SESSION['confirmed'][$token])) {
    echo json_encode(['orderNumber' => $_SESSION['confirmed'][$token]]);
    exit;
}

// 1 ตรวจข้อมูลที่ส่งมา
$name  = trim((string) ($in['customerName'] ?? ''));
$phone = trim((string) ($in['phone'] ?? ''));
$boxId = filter_var($in['boxSetId'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

if ($name === '' || $phone === '') {
    fail('กรุณากรอกชื่อและเบอร์โทร');
}
if (mb_strlen($name) > 150 || !preg_match('/^[0-9+\- ]{9,20}$/', $phone)) {
    fail('ชื่อหรือเบอร์โทรไม่ถูกต้อง');
}
if (!$boxId) {
    fail('ยังไม่ได้เลือก Box Set');
}

function clean_lines($list, string $label): array
{
    if (!is_array($list)) {
        fail("รายการ{$label}ไม่ถูกต้อง");
    }
    $out = [];
    foreach ($list as $line) {
        $id  = filter_var($line['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $qty = filter_var($line['quantity'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if (!$id || !$qty) {
            fail("จำนวน{$label}ต้องเป็นจำนวนเต็มมากกว่า 0");
        }
        if (isset($out[$id])) {
            fail("มี{$label}ซ้ำในรายการ");
        }
        $out[$id] = $qty;
    }
    return $out;
}

$flavors  = clean_lines($in['flavors'] ?? null, 'รสชาติ');
$toppings = clean_lines($in['toppings'] ?? [], 'ท็อปปิง');
if (!$flavors) {
    fail('ยังไม่ได้เลือกรสชาติ');
}

try {
    $pdo->beginTransaction();

    // 2 อ่านชุดที่ยังขายอยู่
    $st = $pdo->prepare('SELECT id, scoop_count, price FROM box_sets WHERE id = ? AND is_active = 1');
    $st->execute([$boxId]);
    $box = $st->fetch();
    if (!$box) {
        throw new DomainException('Box Set นี้ไม่มีขายแล้ว กรุณาเลือกใหม่');
    }

    // 3 ผลรวมสกูปต้องเท่ากับ scoop_count และทุกรสยังขายอยู่
    if (array_sum($flavors) !== (int) $box['scoop_count']) {
        throw new DomainException('ต้องเลือกรสชาติรวม ' . $box['scoop_count'] . ' สกูปพอดี');
    }
    $ph = implode(',', array_fill(0, count($flavors), '?'));
    $st = $pdo->prepare("SELECT COUNT(*) FROM flavors WHERE id IN ($ph) AND is_active = 1");
    $st->execute(array_keys($flavors));
    if ((int) $st->fetchColumn() !== count($flavors)) {
        throw new DomainException('มีรสชาติที่หมดแล้ว กรุณาเลือกใหม่');
    }

    // 4 หาลูกค้าจากเบอร์โทร ไม่พบให้เพิ่มใหม่
    $st = $pdo->prepare('SELECT id FROM customers WHERE phone = ?');
    $st->execute([$phone]);
    $customerId = $st->fetchColumn();
    if (!$customerId) {
        $pdo->prepare('INSERT INTO customers (name, phone) VALUES (?, ?)')->execute([$name, $phone]);
        $customerId = (int) $pdo->lastInsertId();
    }

    // 5 เพิ่มคำสั่งซื้อด้วยเลขชั่วคราว แล้วเปลี่ยนเป็น YP-xxxxxx จาก id
    $pdo->prepare('INSERT INTO orders (order_number, customer_id, box_set_id, box_price) VALUES (?, ?, ?, ?)')
        ->execute(['TMP-' . uniqid(), $customerId, $box['id'], $box['price']]);
    $orderId = (int) $pdo->lastInsertId();
    $pdo->prepare("UPDATE orders SET order_number = CONCAT('YP-', LPAD(id, 6, '0')) WHERE id = ?")
        ->execute([$orderId]);

    // 6 รสชาติ
    $st = $pdo->prepare('INSERT INTO order_flavors (order_id, flavor_id, quantity) VALUES (?, ?, ?)');
    foreach ($flavors as $fid => $qty) {
        $st->execute([$orderId, $fid, $qty]);
    }

    // 7 ท็อปปิง ราคาจากตาราง toppings ณ ตอนนี้
    $st = $pdo->prepare(
        'INSERT INTO order_toppings (order_id, topping_id, quantity, unit_price)
         SELECT ?, id, ?, price FROM toppings WHERE id = ? AND is_active = 1'
    );
    foreach ($toppings as $tid => $qty) {
        $st->execute([$orderId, $qty, $tid]);
        if ($st->rowCount() !== 1) {
            throw new DomainException('มีท็อปปิงที่หมดแล้ว กรุณาเลือกใหม่');
        }
    }

    // 8 commit
    $pdo->commit();
    $orderNumber = sprintf('YP-%06d', $orderId);
    $_SESSION['confirmed'][$token] = $orderNumber;
    echo json_encode(['orderNumber' => $orderNumber]);
} catch (DomainException $e) {
    $pdo->rollBack();
    fail($e->getMessage());
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if (($e->errorInfo[1] ?? 0) === 1062) {
        fail('ข้อมูลซ้ำกับที่มีอยู่ กรุณาลองใหม่อีกครั้ง', 409);
    }
    error_log($e->getMessage());
    fail('บันทึกคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่', 500);
}
