<?php
require __DIR__ . '/includes/db.php';
require __DIR__ . '/includes/layout.php';
page_header('สรุปรายการ', 4);
?>
<h1>สรุปรายการ</h1>
<div class="two-col">
  <section class="card">
    <h2>กล่องของคุณ</h2>
    <table class="items" id="items"><tbody></tbody></table>
    <p class="total-line">ยอดรวม <strong id="total">0 บาท</strong></p>
    <a href="boxset.php" class="link">แก้ไขกล่อง</a>
  </section>

  <section class="card">
    <h2>ข้อมูลผู้สั่ง</h2>
    <form id="confirmForm" novalidate>
      <label>ชื่อ-นามสกุล
        <input name="customerName" id="customerName" maxlength="150" autocomplete="name" required>
      </label>
      <label>เบอร์โทร
        <input name="phone" id="phone" maxlength="20" inputmode="tel" autocomplete="tel" placeholder="08x-xxx-xxxx" required>
      </label>
      <p class="message error" id="msg" role="alert"></p>
      <button class="btn btn-primary btn-lg btn-block" id="confirm">Confirm สั่งซื้อ</button>
    </form>
  </section>
</div>
<?php page_footer(['YP.initSummary();']); ?>
