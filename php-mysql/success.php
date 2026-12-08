<?php
require __DIR__ . '/includes/db.php';
require __DIR__ . '/includes/layout.php';

$number = strtoupper(trim((string) ($_GET['order'] ?? '')));
$order = null;

if ($number !== '') {
    $st = $pdo->prepare(
        'SELECT o.id, o.order_number, o.order_date, o.box_price, c.name AS customer_name,
                c.phone, b.name AS box_name, b.scoop_count,
                o.box_price + COALESCE((SELECT SUM(ot.quantity * ot.unit_price)
                                        FROM order_toppings ot WHERE ot.order_id = o.id), 0) AS total_amount
         FROM orders o
         JOIN customers c ON c.id = o.customer_id
         JOIN box_sets  b ON b.id = o.box_set_id
         WHERE o.order_number = ?'
    );
    $st->execute([$number]);
    $order = $st->fetch();
}

if ($order) {
    $st = $pdo->prepare(
        'SELECT f.name, ofl.quantity FROM order_flavors ofl
         JOIN flavors f ON f.id = ofl.flavor_id WHERE ofl.order_id = ? ORDER BY f.id'
    );
    $st->execute([$order['id']]);
    $flavors = $st->fetchAll();

    $st = $pdo->prepare(
        'SELECT t.name, ot.quantity, ot.unit_price FROM order_toppings ot
         JOIN toppings t ON t.id = ot.topping_id WHERE ot.order_id = ? ORDER BY t.id'
    );
    $st->execute([$order['id']]);
    $toppings = $st->fetchAll();
}

page_header($order ? 'สั่งซื้อสำเร็จ' : 'ไม่พบคำสั่งซื้อ');

if (!$order): ?>
  <section class="card center">
    <h1>ไม่พบคำสั่งซื้อ</h1>
    <p class="muted">ไม่พบเลข <?= e($number ?: '-') ?> กรุณาตรวจสอบเลขคำสั่งซื้อ หรือติดต่อร้าน</p>
    <a class="btn btn-primary" href="index.php">กลับหน้าแรก</a>
  </section>
<?php else: ?>
  <section class="card receipt">
    <div class="check" aria-hidden="true">✓</div>
    <h1>สั่งซื้อสำเร็จ</h1>
    <p class="order-no"><?= e($order['order_number']) ?></p>
    <p class="muted">คุณ<?= e($order['customer_name']) ?> · <?= e(date('d/m/Y H:i', strtotime($order['order_date']))) ?></p>

    <table class="items">
      <tr><td><strong><?= e($order['box_name']) ?></strong> (<?= (int) $order['scoop_count'] ?> สกูป)</td>
          <td class="num"><?= baht($order['box_price']) ?></td></tr>
      <?php foreach ($flavors as $f): ?>
        <tr class="sub"><td><?= e($f['name']) ?> × <?= (int) $f['quantity'] ?></td><td></td></tr>
      <?php endforeach; ?>
      <?php foreach ($toppings as $t): ?>
        <tr><td><?= e($t['name']) ?> × <?= (int) $t['quantity'] ?></td>
            <td class="num"><?= baht($t['quantity'] * $t['unit_price']) ?></td></tr>
      <?php endforeach; ?>
      <tr class="total"><td>ยอดรวม</td><td class="num"><?= baht($order['total_amount']) ?></td></tr>
    </table>
    <a class="btn btn-primary" href="index.php">สั่งกล่องใหม่</a>
  </section>
  <script>localStorage.removeItem('yumipop_order');</script>
<?php endif;
page_footer();
