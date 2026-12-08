<?php
require __DIR__ . '/includes/db.php';
require __DIR__ . '/includes/layout.php';

$rows = $pdo->query(
    'SELECT t.id, t.name, t.price, c.name AS category
     FROM toppings t
     JOIN topping_categories c ON c.id = t.category_id
     WHERE t.is_active = 1
     ORDER BY c.id, t.id'
)->fetchAll();

$groups = [];
foreach ($rows as $r) {
    $groups[$r['category']][] = $r;
}

page_header('เลือกท็อปปิง', 3);
?>
<h1>เติมท็อปปิง</h1>
<p class="muted">ไม่บังคับ ใส่ให้ทั้งกล่อง ข้ามได้ถ้าไม่ต้องการ</p>

<?php foreach ($groups as $cat => $items): ?>
<section class="group">
  <h2><?= e($cat) ?></h2>
  <div class="list">
  <?php foreach ($items as $t): ?>
    <div class="row card" data-id="<?= (int) $t['id'] ?>" data-name="<?= e($t['name']) ?>" data-price="<?= (float) $t['price'] ?>">
      <strong class="grow"><?= e($t['name']) ?></strong>
      <span class="muted">+<?= baht($t['price']) ?></span>
      <div class="stepper">
        <button type="button" class="minus" aria-label="ลด <?= e($t['name']) ?>">−</button>
        <output>0</output>
        <button type="button" class="plus" aria-label="เพิ่ม <?= e($t['name']) ?>">+</button>
      </div>
    </div>
  <?php endforeach; ?>
  </div>
</section>
<?php endforeach; ?>

<div class="actionbar">
  <a class="btn" href="flavors.php">ย้อนกลับ</a>
  <span class="message">รวม <strong id="total">0 บาท</strong></span>
  <button class="btn btn-primary" id="next">ถัดไป: สรุปรายการ</button>
</div>
<?php page_footer(['YP.initToppings();']); ?>
