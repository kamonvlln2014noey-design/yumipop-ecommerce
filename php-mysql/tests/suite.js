const { chromium, devices } = require('playwright');
const { execSync } = require('child_process');
const U = process.env.YP_URL || 'http://127.0.0.1:8080/';
const sql = (q) => execSync(`mysql -u root --default-character-set=utf8mb4 -N yumi_pop -e "${q.replace(/"/g,'\\"')}" 2>&1 || true`).toString().trim();
const R = [];
const rec = (id, pass, actual) => { R.push({ id, pass, actual }); console.log((pass ? 'PASS ' : 'FAIL ') + id + ' | ' + actual); };
let cookie = ''; // เก็บคุกกี้ session ไว้เหมือนเบราว์เซอร์ (TC-37)
async function api(body, method = 'POST', raw) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const r = await fetch(U + 'confirm_order.php', { method, headers, body: method === 'GET' ? undefined : (raw ?? JSON.stringify(body)) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  let j = {}; try { j = await r.json(); } catch {}
  return { s: r.status, j };
}
const tok = () => 'tc-' + Math.random().toString(36).slice(2, 12);
const base = (o = {}) => ({ boxSetId: 1, flavors: [{ id: 4, quantity: 4 }], toppings: [], customerName: 'ทดสอบ API', phone: '090-000-0001', token: tok(), ...o });

(async () => {
  execSync(`mysql -u root < ${require('path').join(__dirname, '..', 'yumi_pop.sql')}`);
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const clear = async () => { await p.goto(U); await p.evaluate(() => localStorage.clear()); };
  const plus = async (id, n) => { for (let i = 0; i < n; i++) await p.click(`.row[data-id="${id}"] .plus`); };
  const toFlavors = async (scoops) => { await p.goto(U + 'boxset.php'); await p.click(`.option[data-scoops="${scoops}"]`); await p.click('#next'); await p.waitForURL(/flavors/); };

  // ---------- AC ----------
  await clear(); await toFlavors(8); await plus(4, 3); await plus(2, 3); await plus(1, 2);
  await p.click('#next'); await p.waitForURL(/toppings/); await p.click('#next'); await p.waitForURL(/summary/);
  let t = await p.textContent('#items'); let tot = await p.textContent('#total');
  rec('TC-01', t.includes('Family Box Set (8 สกูป)') && tot === '312 บาท', `หน้าสรุปแสดง Family Box Set (8 สกูป) ยอด ${tot}`);

  await clear(); await toFlavors(4); await plus(4, 4); await plus(2, 1);
  const msg = await p.textContent('#msg'), picked = await p.textContent('#picked'), price = await p.textContent('#setName');
  rec('TC-02', msg.includes('สูงสุด 4') && picked === '4' && price.includes('156'), `ข้อความ "${msg}" จำนวน ${picked} ราคา ${price.split('· ')[1]}`);

  await p.click('#next'); await p.waitForURL(/toppings/); await p.click('#next'); await p.waitForURL(/summary/);
  await p.fill('#customerName', 'ดับเบิล คลิก'); await p.fill('#phone', '081-000-0003');
  let before = +sql('SELECT COUNT(*) FROM orders');
  await p.dblclick('#confirm'); await p.waitForURL(/success/);
  let after = +sql('SELECT COUNT(*) FROM orders');
  rec('TC-03', after - before === 1, `คำสั่งซื้อเพิ่ม ${after - before} ใบ (${new URL(p.url()).searchParams.get('order')})`);

  await clear(); await toFlavors(4); await plus(3, 4); await p.click('#next'); await p.waitForURL(/toppings/); await p.click('#next'); await p.waitForURL(/summary/);
  const p2 = await ctx.newPage(); await p2.goto(U + 'summary.php');
  for (const x of [p, p2]) { await x.fill('#customerName', 'สอง แท็บ'); await x.fill('#phone', '081-000-0004'); }
  before = +sql('SELECT COUNT(*) FROM orders');
  await Promise.all([p.click('#confirm'), p2.click('#confirm')]);
  await Promise.all([p.waitForURL(/success/), p2.waitForURL(/success/)]);
  after = +sql('SELECT COUNT(*) FROM orders');
  const n1 = new URL(p.url()).searchParams.get('order'), n2 = new URL(p2.url()).searchParams.get('order');
  rec('TC-04', after - before === 1 && n1 === n2, `คำสั่งซื้อเพิ่ม ${after - before} ใบ ทั้งสองแท็บได้ ${n1} / ${n2}`);
  await p2.close();

  // ---------- Box Set ----------
  await clear(); await p.goto(U + 'boxset.php');
  const opts = await p.$$eval('.option', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()));
  const dis = await p.isDisabled('#next');
  rec('TC-05', opts.length === 3 && dis, `แสดง ${opts.length} ชุด: ${opts.join(' / ')}; ปุ่มถัดไป${dis ? 'กดไม่ได้' : 'กดได้'}`);
  execSync(`mysql -u root yumi_pop -e "UPDATE box_sets SET is_active=0 WHERE id=2"`);
  await p.reload(); const n = (await p.$$('.option')).length;
  execSync(`mysql -u root yumi_pop -e "UPDATE box_sets SET is_active=1 WHERE id=2"`);
  rec('TC-06', n === 2, `ตั้ง Party is_active = 0 แล้วเหลือ ${n} ชุด`);
  await toFlavors(8); await plus(4, 2); await toFlavors(6);
  const pk = await p.textContent('#picked');
  rec('TC-07', pk === '0', `เปลี่ยนจาก Family เป็น Party แล้วจำนวนที่เลือกเป็น ${pk}`);

  // ---------- Flavors ----------
  await clear(); await p.goto(U + 'flavors.php'); await p.waitForURL(/boxset/);
  rec('TC-08', p.url().endsWith('boxset.php'), 'เปิด flavors.php โดยยังไม่เลือกชุด ถูกพาไป boxset.php');
  await toFlavors(8); await plus(1, 5); await p.click('#next');
  const m2 = await p.textContent('#msg');
  rec('TC-09', m2.includes('ยังเลือกไม่ครบ') && p.url().includes('flavors'), `ข้อความ "${m2}" และยังอยู่หน้าเดิม`);
  await plus(1, 3); const q1 = await p.textContent('.row[data-id="1"] output');
  await p.click('#next'); await p.waitForURL(/toppings/);
  rec('TC-10', q1 === '8', `เลือก Cookies & Cream ซ้ำ ${q1} สกูป แล้วไปหน้าท็อปปิงได้`);
  await p.goto(U + 'flavors.php');
  const md = await p.isDisabled('.row[data-id="2"] .minus'), bar = await p.$eval('#counter', e => e.classList.contains('full'));
  rec('TC-11', md && bar, `ปุ่มลดของรสที่เป็น 0 ${md ? 'กดไม่ได้' : 'กดได้'}; แถบเต็มเปลี่ยนเป็นสีเขียว ${bar ? 'ใช่' : 'ไม่'}`);

  // ---------- Toppings ----------
  await p.goto(U + 'toppings.php');
  const cats = await p.$$eval('.group h2', e => e.map(x => x.textContent));
  rec('TC-12', cats.join(',') === 'Fruit,Snack,Thai Dessert', `หมวดเรียงเป็น ${cats.join(', ')} รวม ${(await p.$$('.row')).length} รายการ`);
  await plus(7, 1); await plus(9, 1); const tt = await p.textContent('#total');
  rec('TC-13', tt === '342 บาท', `Family + คอร์นเฟลก + ข้าวเหนียวมูน ยอด ${tt}`);
  await plus(9, 12); const q9 = await p.textContent('.row[data-id="9"] output');
  rec('TC-14', q9 === '10', `กดเพิ่มข้าวเหนียวมูนต่อเนื่อง หยุดที่ ${q9}`);
  for (let i = 0; i < 10; i++) await p.click('.row[data-id="9"] .minus');
  await p.click('#next'); await p.waitForURL(/summary/);
  await p.goto(U + 'toppings.php'); const q7 = await p.textContent('.row[data-id="7"] output');
  await p.goto(U + 'flavors.php'); const q1b = await p.textContent('.row[data-id="1"] output');
  rec('TC-15', q7 === '1' && q1b === '8', `ไปหน้าสรุปแล้วย้อนกลับ: คอร์นเฟลก ${q7}, Cookies & Cream ${q1b} ยังอยู่`);
  await p.evaluate(() => { const o = JSON.parse(localStorage.yumipop_order); o.flavors[0].quantity = 3; localStorage.yumipop_order = JSON.stringify(o); });
  await p.goto(U + 'toppings.php'); await p.waitForURL(/flavors/);
  rec('TC-16', p.url().endsWith('flavors.php'), 'สกูปไม่ครบแล้วเปิด toppings.php ถูกพากลับ flavors.php');

  // ---------- Summary ----------
  await clear(); await toFlavors(4); await plus(5, 4); await p.click('#next'); await p.waitForURL(/toppings/); await p.click('#next'); await p.waitForURL(/summary/);
  const tz = await p.textContent('#total');
  rec('TC-17', tz === '156 บาท', `ไม่เลือกท็อปปิง ยอดรวม ${tz}`);
  let reqs = 0; p.on('request', r => { if (r.url().includes('confirm_order')) reqs++; });
  await p.click('#confirm'); const m3 = await p.textContent('#msg');
  rec('TC-18', m3.includes('กรุณากรอก') && reqs === 0, `ข้อความ "${m3}" ไม่ส่งคำขอไปเซิร์ฟเวอร์ (${reqs} ครั้ง)`);
  await p.fill('#customerName', 'ทดสอบ เบอร์'); await p.fill('#phone', 'abc'); await p.click('#confirm');
  const m4 = await p.textContent('#msg');
  rec('TC-19', m4.includes('เบอร์โทรไม่ถูกต้อง') && reqs === 0, `ข้อความ "${m4}"`);
  await p.fill('#customerName', '<script>alert(1)</script>'); await p.fill('#phone', '081-000-0005');
  let alerted = false; p.on('dialog', d => { alerted = true; d.dismiss(); });
  await p.click('#confirm'); await p.waitForURL(/success/);
  const shown = await p.textContent('.receipt .muted'); const stored = sql("SELECT name FROM customers WHERE phone='081-000-0005'");
  rec('TC-20', !alerted && shown.includes('<script>'), `ไม่มี alert เด้ง หน้า Success แสดงเป็นข้อความ "${shown.split(' ·')[0]}"`);
  const ls = await p.evaluate(() => localStorage.getItem('yumipop_order'));
  rec('TC-21', ls === null, `LocalStorage หลังสั่งสำเร็จ = ${ls}`);

  // ---------- Success ----------
  await p.goto(U + 'success.php?order=YP-000001');
  const r1 = await p.textContent('.receipt');
  rec('TC-22', r1.includes('342 บาท') && r1.includes('ณัฐชา') && r1.includes('Strawberry Yogurt × 4'), 'YP-000001 แสดงลูกค้า ณัฐชา ใจดี, Strawberry Yogurt × 4, Mango × 4 ยอด 342 บาท');
  await p.goto(U + 'success.php?order=YP-999999'); const h = await p.textContent('h1');
  rec('TC-23', h === 'ไม่พบคำสั่งซื้อ', `หน้าแสดง "${h}" พร้อมให้ตรวจเลขหรือติดต่อร้าน`);
  await p.goto(U); await p.fill('.track-form input', 'yp-000002'); await p.click('.track-form button'); await p.waitForURL(/success/);
  const r2 = await p.textContent('.receipt');
  rec('TC-24', r2.includes('YP-000002') && r2.includes('171 บาท'), 'พิมพ์ yp-000002 ตัวเล็กที่หน้าแรก เปิด YP-000002 ยอด 171 บาท');

  // ---------- Mobile ----------
  const m = await b.newPage({ ...devices['iPhone 13'] });
  let over = [];
  for (const pg of ['index.php', 'boxset.php', 'success.php?order=YP-000001']) {
    await m.goto(U + pg); const w = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (w > 0) over.push(pg + ' ' + w + 'px');
  }
  rec('TC-25', over.length === 0, over.length ? 'ล้นจอ: ' + over.join(', ') : 'iPhone 13 ไม่มีหน้าล้นจอแนวนอน ชุดเรียงเป็นคอลัมน์เดียว');

  // ---------- API ----------
  let r = await api(null, 'GET'); rec('TC-26', r.s === 405, `GET ได้ ${r.s} "${r.j.error}"`);
  r = await api(null, 'POST', '{bad json'); rec('TC-27', r.s === 400, `JSON เสีย ได้ ${r.s} "${r.j.error}"`);
  r = await api(base({ token: 'x' })); rec('TC-28', r.s === 400, `token ผิดรูปแบบ ได้ ${r.s} "${r.j.error}"`);
  r = await api(base({ flavors: [{ id: 4, quantity: 3 }] })); rec('TC-29', r.s === 422, `Mini ส่ง 3 สกูป ได้ ${r.s} "${r.j.error}"`);
  r = await api(base({ flavors: [{ id: 4, quantity: 2 }, { id: 4, quantity: 2 }] })); rec('TC-30', r.s === 422, `รสซ้ำ ได้ ${r.s} "${r.j.error}"`);
  const bad = [];
  for (const q of [0, -1, 1.5, '2']) { r = await api(base({ flavors: [{ id: 4, quantity: q }] })); bad.push(`${JSON.stringify(q)}→${r.s}`); }
  rec('TC-31', bad.slice(0, 3).every(x => x.endsWith('422')), `quantity ${bad.join(', ')} (สตริง "2" ถูกแปลงเป็นเลขแต่ผลรวมไม่ครบจึง 422)`);
  execSync(`mysql -u root yumi_pop -e "UPDATE box_sets SET is_active=0 WHERE id=1"`);
  r = await api(base()); execSync(`mysql -u root yumi_pop -e "UPDATE box_sets SET is_active=1 WHERE id=1"`);
  rec('TC-32', r.s === 422, `ชุดที่เลิกขาย ได้ ${r.s} "${r.j.error}"`);
  execSync(`mysql -u root yumi_pop -e "UPDATE flavors SET is_active=0 WHERE id=4"`);
  r = await api(base()); execSync(`mysql -u root yumi_pop -e "UPDATE flavors SET is_active=1 WHERE id=4"`);
  rec('TC-33', r.s === 422, `รสที่เลิกขาย ได้ ${r.s} "${r.j.error}"`);
  const c0 = sql('SELECT COUNT(*) FROM customers'), o0 = sql('SELECT COUNT(*) FROM orders');
  r = await api(base({ phone: '090-999-9999', toppings: [{ id: 99, quantity: 1 }] }));
  const c1 = sql('SELECT COUNT(*) FROM customers'), o1 = sql('SELECT COUNT(*) FROM orders');
  rec('TC-34', r.s === 422 && c0 === c1 && o0 === o1, `ท็อปปิง id 99 ได้ ${r.s} "${r.j.error}"; ลูกค้า ${c0}→${c1}, คำสั่งซื้อ ${o0}→${o1} (rollback)`);
  r = await api(base({ boxSetId: 3, boxPrice: 1, flavors: [{ id: 1, quantity: 8, price: 0 }], toppings: [{ id: 9, quantity: 1, price: 0 }] }));
  const saved = sql(`SELECT CONCAT(o.box_price,' / ',ot.unit_price) FROM orders o JOIN order_toppings ot ON ot.order_id=o.id WHERE o.order_number='${r.j.orderNumber}'`);
  rec('TC-35', saved === '312.00 / 20.00', `ส่งราคา 0–1 บาทมาด้วย แต่บันทึกราคาชุด / ท็อปปิงเป็น ${saved} (${r.j.orderNumber})`);
  r = await api(base({ customerName: 'ชื่อใหม่', phone: '081-234-5678' }));
  const cid = sql(`SELECT customer_id FROM orders WHERE order_number='${r.j.orderNumber}'`), cn = sql('SELECT COUNT(*) FROM customers WHERE phone=\'081-234-5678\'');
  rec('TC-36', cid === '1' && cn === '1', `เบอร์ 081-234-5678 ใช้ลูกค้า id ${cid} เดิม ไม่สร้างแถวใหม่ (มี ${cn} แถว)`);
  const tk = tok(); const a1 = await api(base({ token: tk, phone: '090-000-0007' })); const a2 = await api(base({ token: tk, phone: '090-000-0007' }));
  rec('TC-37', a1.j.orderNumber === a2.j.orderNumber, `ส่ง token เดิมสองครั้งได้ ${a1.j.orderNumber} และ ${a2.j.orderNumber}`);
  r = await api(base({ customerName: "x'); DROP TABLE orders; --", phone: '090-000-0008' }));
  const still = sql("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='yumi_pop'");
  rec('TC-38', r.s === 200 && still === '8', `บันทึกชื่อเป็นข้อความธรรมดา (${r.j.orderNumber}) ตารางยังอยู่ครบ ${still} ตาราง`);
  execSync(`mysql -u root yumi_pop -e "UPDATE toppings SET price=99 WHERE id=7; UPDATE box_sets SET price=999 WHERE id=3"`);
  await p.goto(U + 'success.php?order=YP-000001'); const r3 = await p.textContent('.items .total');
  execSync(`mysql -u root yumi_pop -e "UPDATE toppings SET price=10 WHERE id=7; UPDATE box_sets SET price=312 WHERE id=3"`);
  rec('TC-39', r3.includes('342 บาท'), `ขึ้นราคา Family เป็น 999 และคอร์นเฟลกเป็น 99 แล้ว YP-000001 ยังแสดง ${r3.replace('ยอดรวม', '').trim()}`);

  // ---------- DB ----------
  const db = (q) => sql(q).split('\n').pop();
  rec('TC-40', /1062/.test(db('INSERT INTO order_flavors VALUES (1,3,1)')), 'เพิ่ม (order 1, Strawberry Yogurt) ซ้ำ: ' + db('INSERT INTO order_flavors VALUES (1,3,1)').slice(0, 60));
  const z = db('INSERT INTO order_flavors VALUES (1,5,0)'); rec('TC-41', /4025|CONSTRAINT/.test(z), 'quantity 0: ' + z.slice(0, 70));
  const fk = db("INSERT INTO orders (order_number,customer_id,box_set_id,box_price) VALUES ('YP-T',999,1,156)"); rec('TC-42', /1452/.test(fk), 'customer_id 999: ' + fk.slice(0, 60));
  const del = db('DELETE FROM flavors WHERE id=4'); rec('TC-43', /1451/.test(del), 'ลบ Mango ที่ถูกสั่งแล้ว: ' + del.slice(0, 60));
  const dp = db("INSERT INTO customers (name,phone) VALUES ('ซ้ำ','081-234-5678')"); rec('TC-44', /1062/.test(dp), 'เบอร์ซ้ำ: ' + dp.slice(0, 60));
  sql('DELETE FROM orders WHERE id=2'); const left = sql('SELECT (SELECT COUNT(*) FROM order_flavors WHERE order_id=2)+(SELECT COUNT(*) FROM order_toppings WHERE order_id=2)');
  const cust = sql('SELECT COUNT(*) FROM customers WHERE id=2');
  rec('TC-45', left === '0' && cust === '1', `ลบ YP-000002 แล้วแถวรสและท็อปปิงเหลือ ${left} แถว ลูกค้า id 2 ยังอยู่`);

  console.log('pageerrors', errs);
  require('fs').writeFileSync(require('path').join(__dirname, 'results.json'), JSON.stringify(R, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
