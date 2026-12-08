<?php
// ส่วนหัวและท้ายที่ใช้ร่วมกัน $step: 0 = ไม่แสดงแถบขั้นตอน, 1-4 = ขั้นปัจจุบัน
function page_header(string $title, int $step = 0): void
{
    $steps = ['Box Set', 'รสชาติ', 'ท็อปปิง', 'สรุป'];
    ?>
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= e($title) ?> · Yumi Pop</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Mitr:wght@400;500;600&family=Sarabun:wght@400;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/style.css">
</head>
<body>
<header class="topbar">
  <a class="brand" href="index.php"><span class="brand-dot"></span>Yumi Pop</a>
  <span class="tagline">Your Scoop, Your Style</span>
</header>
<?php if ($step > 0): ?>
<nav class="steps" aria-label="ขั้นตอนการสั่ง">
  <?php foreach ($steps as $i => $label): $n = $i + 1; ?>
    <span class="step <?= $n < $step ? 'done' : ($n === $step ? 'current' : '') ?>">
      <b><?= $n ?></b><?= e($label) ?>
    </span>
  <?php endforeach; ?>
</nav>
<?php endif; ?>
<main class="container">
<?php
}

function page_footer(array $scripts = []): void
{
    ?>
</main>
<footer class="footer">Yumi Pop · Healthy Greek Yogurt Ice Cream</footer>
<script src="assets/app.js"></script>
<?php foreach ($scripts as $s): ?><script><?= $s ?></script><?php endforeach; ?>
</body>
</html>
<?php
}
