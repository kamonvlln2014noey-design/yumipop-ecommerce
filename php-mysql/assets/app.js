// Yumi Pop: เก็บตัวเลือกไว้ใน LocalStorage key เดียว (yumipop_order) และเขียนทับทั้งก้อนทุกครั้ง
const YP = (() => {
  const KEY = 'yumipop_order';
  const empty = () => ({ boxSet: null, flavors: [], toppings: [], token: null });
  // token ประจำตะกร้า ใช้กันบันทึกซ้ำเมื่อกด Confirm จากหลายแท็บ (AC-03)
  const newToken = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);

  const load = () => {
    try { return Object.assign(empty(), JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch { return empty(); }
  };
  const save = (o) => {
    if (!o.token) o.token = newToken();
    localStorage.setItem(KEY, JSON.stringify(o));
  };
  const baht = (n) => Number(n).toLocaleString('th-TH') + ' บาท';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);
  const scoops = (o) => sum(o.flavors, (f) => f.quantity);
  const total = (o) => (o.boxSet ? o.boxSet.price : 0) + sum(o.toppings, (t) => t.price * t.quantity);

  function say(text, isError = true) {
    const m = $('#msg');
    if (!m) return;
    m.textContent = text;
    m.classList.toggle('error', isError && !!text);
  }

  // ปรับจำนวนของ id เดิมในรายการ ไม่เพิ่มแถวซ้ำ จำนวน 0 = ลบออก
  function setQty(list, item, qty) {
    const i = list.findIndex((x) => x.id === item.id);
    if (qty <= 0) { if (i >= 0) list.splice(i, 1); return; }
    if (i >= 0) list[i].quantity = qty; else list.push({ ...item, quantity: qty });
  }

  function requireBox(o) {
    if (!o.boxSet) { location.href = 'boxset.php'; return false; }
    return true;
  }

  // ---------- Box Set ----------
  function initBoxSet() {
    const o = load();
    const next = $('#next');
    const mark = () => {
      $$('#boxsets .option').forEach((b) =>
        b.classList.toggle('selected', !!o.boxSet && Number(b.dataset.id) === o.boxSet.id));
      next.disabled = !o.boxSet;
    };
    $$('#boxsets .option').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.dataset.id);
      if (!o.boxSet || o.boxSet.id !== id) {
        o.boxSet = { id, name: b.dataset.name, scoopCount: Number(b.dataset.scoops), price: Number(b.dataset.price) };
        o.flavors = []; // เปลี่ยนชุด จำนวนสกูปเปลี่ยน จึงล้างรสชาติ
        save(o);
      }
      mark();
    }));
    next.addEventListener('click', () => { if (o.boxSet) location.href = 'flavors.php'; });
    mark();
  }

  // ---------- Flavors ----------
  function initFlavors() {
    const o = load();
    if (!requireBox(o)) return;
    const max = o.boxSet.scoopCount;
    // ตัดรสที่หมดแล้ว (ไม่มีในหน้า) ออกจากตัวเลือกเดิม
    const ids = $$('#flavors .row').map((r) => Number(r.dataset.id));
    o.flavors = o.flavors.filter((f) => ids.includes(f.id));
    save(o);

    $('#setName').textContent = `${o.boxSet.name} · ${baht(o.boxSet.price)}`;
    $('#max').textContent = max;

    const render = () => {
      const n = scoops(o);
      $('#picked').textContent = n;
      $('#left').textContent = max - n;
      $('#bar').style.width = (n / max * 100) + '%';
      $('#counter').classList.toggle('full', n === max);
      $$('#flavors .row').forEach((r) => {
        const f = o.flavors.find((x) => x.id === Number(r.dataset.id));
        $('output', r).textContent = f ? f.quantity : 0;
        r.classList.toggle('picked', !!f);
        $('.minus', r).disabled = !f;
      });
    };

    $$('#flavors .row').forEach((r) => {
      const item = { id: Number(r.dataset.id), name: r.dataset.name };
      const cur = () => (o.flavors.find((x) => x.id === item.id) || { quantity: 0 }).quantity;
      $('.plus', r).addEventListener('click', () => {
        if (scoops(o) >= max) { // AC-02: เต็มแล้วไม่เพิ่ม
          say(`เลือกได้สูงสุด ${max} สกูปสำหรับ ${o.boxSet.name}`);
          return;
        }
        setQty(o.flavors, item, cur() + 1); save(o); say(''); render();
      });
      $('.minus', r).addEventListener('click', () => {
        setQty(o.flavors, item, cur() - 1); save(o); say(''); render();
      });
    });

    $('#next').addEventListener('click', () => {
      const n = scoops(o);
      if (n !== max) { say(`ยังเลือกไม่ครบ เลือกแล้ว ${n} จาก ${max} สกูป`); return; }
      location.href = 'toppings.php';
    });
    render();
  }

  // ---------- Toppings ----------
  function initToppings() {
    const o = load();
    if (!requireBox(o)) return;
    if (scoops(o) !== o.boxSet.scoopCount) { location.href = 'flavors.php'; return; }
    const rows = $$('.row[data-price]');
    const ids = rows.map((r) => Number(r.dataset.id));
    o.toppings = o.toppings.filter((t) => ids.includes(t.id));
    save(o);

    const render = () => {
      rows.forEach((r) => {
        const t = o.toppings.find((x) => x.id === Number(r.dataset.id));
        $('output', r).textContent = t ? t.quantity : 0;
        r.classList.toggle('picked', !!t);
        $('.minus', r).disabled = !t;
      });
      $('#total').textContent = baht(total(o));
    };
    rows.forEach((r) => {
      const item = { id: Number(r.dataset.id), name: r.dataset.name, price: Number(r.dataset.price) };
      const cur = () => (o.toppings.find((x) => x.id === item.id) || { quantity: 0 }).quantity;
      $('.plus', r).addEventListener('click', () => { if (cur() < 10) { setQty(o.toppings, item, cur() + 1); save(o); render(); } });
      $('.minus', r).addEventListener('click', () => { setQty(o.toppings, item, cur() - 1); save(o); render(); });
    });
    $('#next').addEventListener('click', () => { location.href = 'summary.php'; });
    render();
  }

  // ---------- Summary ----------
  function initSummary() {
    const o = load();
    if (!requireBox(o)) return;
    if (scoops(o) !== o.boxSet.scoopCount) { location.href = 'flavors.php'; return; }

    const tbody = $('#items tbody');
    const row = (cls, label, amount) => {
      const tr = document.createElement('tr');
      tr.className = cls;
      const a = document.createElement('td'); a.textContent = label;
      const b = document.createElement('td'); b.className = 'num'; b.textContent = amount;
      tr.append(a, b); tbody.append(tr);
    };
    row('', `${o.boxSet.name} (${o.boxSet.scoopCount} สกูป)`, baht(o.boxSet.price));
    o.flavors.forEach((f) => row('sub', `${f.name} × ${f.quantity}`, ''));
    o.toppings.forEach((t) => row('', `${t.name} × ${t.quantity}`, baht(t.price * t.quantity)));
    $('#total').textContent = baht(total(o));

    const form = $('#confirmForm');
    const btn = $('#confirm');
    let sending = false;
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (sending) return; // AC-03: กดซ้ำไม่ส่งซ้ำ
      const customerName = $('#customerName').value.trim();
      const phone = $('#phone').value.trim();
      if (!customerName || !phone) { say('กรุณากรอกชื่อและเบอร์โทรให้ครบ'); return; }
      if (!/^[0-9+\- ]{9,20}$/.test(phone)) { say('เบอร์โทรไม่ถูกต้อง'); return; }

      sending = true; btn.disabled = true; btn.textContent = 'กำลังบันทึก…'; say('');
      try {
        const res = await fetch('confirm_order.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            boxSetId: o.boxSet.id,
            flavors: o.flavors.map(({ id, quantity }) => ({ id, quantity })),
            toppings: o.toppings.map(({ id, quantity }) => ({ id, quantity })),
            customerName, phone, token: o.token,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.orderNumber) throw new Error(data.error || 'บันทึกไม่สำเร็จ กรุณาลองใหม่');
        localStorage.removeItem(KEY);
        location.replace('success.php?order=' + encodeURIComponent(data.orderNumber));
      } catch (err) {
        say(err.message);
        sending = false; btn.disabled = false; btn.textContent = 'Confirm สั่งซื้อ';
      }
    });
  }

  return { initBoxSet, initFlavors, initToppings, initSummary };
})();
