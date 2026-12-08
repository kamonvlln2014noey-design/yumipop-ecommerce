<?php
require __DIR__ . '/includes/db.php';
require __DIR__ . '/includes/layout.php';
page_header('หน้าแรก');
?>
<section class="hero">
  <div class="hero-text">
    <p class="eyebrow">Healthy Greek Yogurt Ice Cream</p>
    <h1>สร้างกล่องไอศกรีม<br>ในแบบของคุณ</h1>
    <p class="lead">เลือก Box Set เลือกรสชาติให้ครบจำนวนสกูป เติมท็อปปิงผลไม้ ขนม หรือของหวานไทย แล้วยืนยันคำสั่งซื้อ</p>
    <a class="btn btn-primary btn-lg" href="boxset.php">เริ่มสร้างกล่อง</a>
  </div>
  <div class="hero-art" aria-hidden="true">
    <span class="scoop s1"></span><span class="scoop s2"></span><span class="scoop s3"></span>
    <span class="cup"></span>
  </div>
</section>

<section class="how">
  <h2>สั่งง่ายใน 4 ขั้น</h2>
  <ol class="how-list">
    <li><b>1</b><span>เลือก Box Set</span><small>4, 6 หรือ 8 สกูป</small></li>
    <li><b>2</b><span>เลือกรสชาติ</span><small>5 รส เลือกซ้ำได้</small></li>
    <li><b>3</b><span>เติมท็อปปิง</span><small>ผลไม้ ขนม ของหวานไทย</small></li>
    <li><b>4</b><span>ตรวจและยืนยัน</span><small>รับเลขคำสั่งซื้อทันที</small></li>
  </ol>
</section>

<section class="track card">
  <h2>ติดตามคำสั่งซื้อ</h2>
  <form action="success.php" method="get" class="track-form">
    <input name="order" placeholder="เช่น YP-000001" required pattern="[A-Za-z]{2}-\d{6}" aria-label="เลขคำสั่งซื้อ">
    <button class="btn">ดูคำสั่งซื้อ</button>
  </form>
</section>
<?php page_footer(); ?>
