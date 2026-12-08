<?php
require __DIR__ . '/includes/db.php';
require __DIR__ . '/includes/layout.php';

$flavors = $pdo->query(
    'SELECT id, name FROM flavors WHERE is_active = 1 ORDER BY id'
)->fetchAll();

page_header('เลือกรสชาติ', 2);
?>
<h1>เลือกรสชาติ</h1>
<div class="counter card" id="counter">
  <div><span class="muted">ชุด</span> <strong id="setName">-</strong></div>
  <div><span class="muted">เลือกแล้ว</span> <strong id="picked">0</strong> / <strong id="max">0</strong> สกูป
       <span class="muted">(เหลือ <span id="left">0</span>)</span></div>
  <div class="meter"><span id="bar"></span></div>
</div>

<div class="list" id="flavors">
<?php foreach ($flavors as $i => $f): ?>
  <div class="row card" data-id="<?= (int) $f['id'] ?>" data-name="<?= e($f['name']) ?>">
    <span class="swatch f<?= $i % 5 ?>"></span>
    <strong class="grow"><?= e($f['name']) ?></strong>
    <div class="stepper">
      <button type="button" class="minus" aria-label="ลด <?= e($f['name']) ?>">−</button>
      <output>0</output>
      <button type="button" class="plus" aria-label="เพิ่ม <?= e($f['name']) ?>">+</button>
    </div>
  </div>
<?php endforeach; ?>
</div>

<div class="actionbar">
  <a class="btn" href="boxset.php">ย้อนกลับ</a>
  <span class="message" id="msg" role="status"></span>
  <button class="btn btn-primary" id="next">ถัดไป: ท็อปปิง</button>
</div>
<?php page_footer(['YP.initFlavors();']); ?>
