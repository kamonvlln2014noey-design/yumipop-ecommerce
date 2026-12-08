<?php
require __DIR__ . '/includes/db.php';
require __DIR__ . '/includes/layout.php';

$sets = $pdo->query(
    'SELECT id, name, scoop_count, price FROM box_sets WHERE is_active = 1 ORDER BY scoop_count'
)->fetchAll();

page_header('เลือก Box Set', 1);
?>
<h1>เลือก Box Set</h1>
<p class="muted">ราคาชุดไม่รวมท็อปปิง สกูปละ 39 บาท</p>

<div class="grid grid-3" id="boxsets">
<?php foreach ($sets as $s): ?>
  <button type="button" class="card option"
          data-id="<?= (int) $s['id'] ?>"
          data-name="<?= e($s['name']) ?>"
          data-scoops="<?= (int) $s['scoop_count'] ?>"
          data-price="<?= (float) $s['price'] ?>">
    <span class="cups"><?= str_repeat('<i></i>', (int) $s['scoop_count']) ?></span>
    <strong><?= e($s['name']) ?></strong>
    <span class="muted"><?= (int) $s['scoop_count'] ?> สกูป</span>
    <span class="price"><?= baht($s['price']) ?></span>
  </button>
<?php endforeach; ?>
</div>

<div class="actionbar">
  <a class="btn" href="index.php">ย้อนกลับ</a>
  <span class="message" id="msg" role="status"></span>
  <button class="btn btn-primary" id="next" disabled>ถัดไป: เลือกรสชาติ</button>
</div>
<?php page_footer(['YP.initBoxSet();']); ?>
