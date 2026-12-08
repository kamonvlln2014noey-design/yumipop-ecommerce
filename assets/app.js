/* ===== Yumi Pop — App Script =====
 * โครงสร้าง:
 *  1) Utilities        : จัดรูปแบบเงิน, escape HTML (กัน XSS)
 *  2) Storage          : ตะกร้าและคำสั่งซื้อเก็บใน localStorage
 *  3) Stock            : คำนวณสต็อกคงเหลือ = สต็อกตั้งต้น - ที่ขายไปแล้ว
 *  4) Layout           : header / footer ใช้ร่วมกันทุกหน้า
 *  5) Pages            : home, product, cart, checkout, admin
 */
(function () {
  "use strict";

  /* ---------- 1) Utilities ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const money = (n) => "฿" + Number(n).toLocaleString("th-TH", { minimumFractionDigits: 0 });
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const params = new URLSearchParams(location.search);
  const findProduct = (handle) => PRODUCTS.find((p) => p.handle === handle);
  const findVariant = (id) => {
    for (const p of PRODUCTS) {
      const v = p.variants.find((v) => v.id === id);
      if (v) return { product: p, variant: v };
    }
    return null;
  };
  const minPrice = (p) => Math.min(...p.variants.map((v) => v.price));
  const flavors = () => findProduct("single-scoop").variants;
  const toppings = () => findProduct("topping").variants;
  // แบ่งท็อปปิ้งตามหมวด (ขนม / ขนมไทย / ผลไม้) จากรหัส variant
  const toppingGroups = (list = toppings()) =>
    TOPPING_GROUPS.map((g) => ({ ...g, items: list.filter((t) => t.id.split("-")[2] === g.code) })).filter((g) => g.items.length);
  const groupLabel = (g) => `<span class="opt-group">${g.icon} ${esc(g.title)}</span>`;

  function toast(msg) {
    let t = $(".toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "toast";
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- 2) Storage ---------- */
  const KEY_CART = "yumipop_cart";
  const KEY_ORDERS = "yumipop_orders";
  const load = (k, d) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; }
  };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const getCart = () => load(KEY_CART, []);
  const setCart = (c) => { save(KEY_CART, c); updateCartCount(); };
  const getOrders = () => load(KEY_ORDERS, []);

  function addToCart(item) {
    const cart = getCart();
    const key = item.variantId + "|" + JSON.stringify(item.options || {});
    const existing = cart.find((l) => l.key === key);
    const already = existing ? existing.qty : 0;
    const avail = available(item.variantId) - inCart(item.variantId, cart) + already;
    if (already + item.qty > avail) {
      toast("สินค้าคงเหลือไม่พอ (เหลือ " + Math.max(avail - already, 0) + ")");
      return false;
    }
    if (existing) existing.qty += item.qty;
    else cart.push({ ...item, key });
    setCart(cart);
    toast("เพิ่มลงตะกร้าแล้ว 🛒");
    return true;
  }
  const lineUnitPrice = (l) => l.price + (l.addons || []).reduce((s, a) => s + a.price, 0);
  const cartTotal = (cart) => cart.reduce((s, l) => s + lineUnitPrice(l) * l.qty, 0);
  const inCart = (variantId, cart = getCart()) =>
    cart.filter((l) => l.variantId === variantId).reduce((s, l) => s + l.qty, 0);

  /* ---------- 3) Stock ---------- */
  function soldCount(variantId) {
    let n = 0;
    for (const o of getOrders()) {
      if (o.status === "cancelled") continue;
      for (const l of o.items) {
        if (l.variantId === variantId) n += l.qty;
        for (const a of l.addons || []) if (a.id === variantId) n += l.qty;
      }
    }
    return n;
  }
  function available(variantId) {
    const f = findVariant(variantId);
    return f ? Math.max(f.variant.stock - soldCount(variantId), 0) : 0;
  }
  function stockBadge(n) {
    if (n <= 0) return '<span class="badge out">สินค้าหมด</span>';
    if (n <= 20) return '<span class="badge low">เหลือ ' + n + " ชิ้น</span>";
    return '<span class="badge ok">มีสินค้า</span>';
  }

  /* ---------- 4) Layout ---------- */
  function renderLayout() {
    const page = document.body.dataset.page;
    const link = (href, label, key, cls = "") =>
      `<li class="${cls}"><a href="${href}" class="${page === key ? "active" : ""}">${label}</a></li>`;
    const header = document.createElement("header");
    header.className = "site-header";
    header.innerHTML = `
      <nav class="container nav" aria-label="เมนูหลัก">
        <a class="brand" href="index.html">Yumi<span>Pop</span> 🍦</a>
        <ul class="nav-links">
          ${link("index.html", "หน้าแรก", "home")}
          ${link("index.html#shop", "สินค้า", "shop")}
          ${link("policy.html", "นโยบาย", "policy", "hide-sm")}
          ${link("admin.html", "หลังร้าน", "admin", "hide-sm")}
        </ul>
        <a class="cart-link" href="cart.html" aria-label="ตะกร้าสินค้า">🛒<span class="cart-count"></span></a>
      </nav>`;
    document.body.prepend(header);

    const footer = document.createElement("footer");
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <h4>Yumi Pop</h4>
            <p>ไอศกรีมโฮมเมด 5 รสชาติ พร้อมท็อปปิ้งสไตล์ไทย ทำสดใหม่ทุกวัน</p>
          </div>
          <div>
            <h4>เมนู</h4>
            <a href="index.html#shop">สินค้าทั้งหมด</a>
            <a href="cart.html">ตะกร้าสินค้า</a>
            <a href="admin.html">หลังร้าน</a>
          </div>
          <div>
            <h4>ข้อมูล</h4>
            <a href="policy.html#privacy">นโยบายความเป็นส่วนตัว</a>
            <a href="policy.html#terms">เงื่อนไขการสั่งซื้อ</a>
            <a href="policy.html#refund">การคืนเงิน</a>
          </div>
        </div>
        <p class="copy">© 2569 Yumi Pop · โปรเจกต์รายวิชา 17-40204-2108 การพัฒนาและบริหารข้อมูลระบบเว็บไซต์ด้านพาณิชย์อิเล็กทรอนิกส์</p>
      </div>`;
    document.body.appendChild(footer);
    updateCartCount();
  }
  function updateCartCount() {
    const el = $(".cart-count");
    if (!el) return;
    const n = getCart().reduce((s, l) => s + l.qty, 0);
    el.textContent = n > 0 ? n : "";
  }

  /* ---------- 5) Pages ---------- */

  // ----- Home -----
  // หน้าแรกแบ่งเป็น 3 หมวด: ไอศกรีมสกู๊ป / บ็อกซ์เซ็ต / ท็อปปิ้ง พร้อมแถบโปรโมชั่น
  function pageHome() {
    const col = (h) => COLLECTIONS.find((c) => c.handle === h);
    const head = (h, sub, link) =>
      `<div><h2>${col(h).icon} ${esc(col(h).title)}</h2><p>${esc(sub)}</p></div>` +
      (link ? `<a class="see-all" href="${link}">ดูรายละเอียด →</a>` : "");
    const priceRange = (items) => {
      const ps = items.map((i) => i.price);
      const lo = Math.min(...ps), hi = Math.max(...ps);
      return lo === hi ? "+" + money(lo) : `+${money(lo)}–${money(hi)}`;
    };

    $("#catnav").innerHTML = COLLECTIONS.map((c) => `<a class="chip" href="#${c.handle}">${c.icon} ${esc(c.title)}</a>`).join("");
    $("#promos").innerHTML = PROMOS.map((p) => {
      const inner = `<span class="ic" aria-hidden="true">${p.icon}</span><div><strong>${esc(p.title)}</strong><span>${esc(p.text)}</span></div>`;
      return p.href && !p.placeholder
        ? `<a class="promo" href="${esc(p.href)}">${inner}</a>`
        : `<div class="promo${p.placeholder ? " placeholder" : ""}">${inner}</div>`;
    }).join("");

    // 🍨 ไอศกรีมสกู๊ป
    const ss = findProduct("single-scoop");
    $("#scoops-head").innerHTML = head("scoops", `${flavors().length} รสชาติ สกู๊ปละ ${money(minPrice(ss))}`, "product.html?handle=single-scoop");
    $("#scoops-body").innerHTML = `
      <div class="cat-intro">
        <span class="price-tag">สกู๊ปละ ${money(minPrice(ss))}</span>
        <h3>${esc(ss.title)}</h3>
        <p>${esc(ss.description)}</p>
        <a class="btn" href="product.html?handle=single-scoop">สั่ง Single Scoop</a>
      </div>
      <div class="flavors">${flavors().map((v) => `<a class="flavor" href="product.html?handle=single-scoop&variant=${encodeURIComponent(v.id)}">
          <img src="${esc(v.image)}" alt="${esc(v.title)}" loading="lazy"><span>${esc(v.title)}</span></a>`).join("")}</div>`;

    // 🎁 บ็อกซ์เซ็ต: ภาพรวมทั้ง 3 ไซซ์ + รายการให้กดเลือก
    const boxes = PRODUCTS.filter((p) => p.collection === "boxes");
    $("#boxes-head").innerHTML = head("boxes", "เลือกรสชาติและท็อปปิ้งได้เองทุกสกู๊ป");
    $("#boxes-body").innerHTML = `
      <img class="cat-overview" src="${esc(COLLECTION_IMAGES.boxes)}" alt="บ็อกซ์เซ็ต Mini, Party และ Family" loading="lazy">
      <div class="box-list">${boxes.map((p) => `
        <a class="box-row" href="product.html?handle=${encodeURIComponent(p.handle)}">
          <img src="${esc(p.images[0])}" alt="" loading="lazy">
          <div><h3>${esc(p.title)}</h3><div class="meta">${p.scoops} รสชาติ + ท็อปปิ้ง ${p.scoops} อย่าง</div>
            <div>${stockBadge(p.variants.reduce((s, v) => s + available(v.id), 0))}</div></div>
          <div class="price">${money(minPrice(p))}</div>
        </a>`).join("")}</div>`;

    // 🍓 ท็อปปิ้ง: แยก ขนม / ขนมไทย / ผลไม้
    $("#toppings-head").innerHTML = head("toppings", "เพิ่มให้ Single Scoop หรือเลือกใส่บ็อกซ์เซ็ต", "product.html?handle=topping");
    $("#toppings-body").innerHTML = toppingGroups().map((g) => `
      <div class="top-group">
        <h3>${g.icon} ${esc(g.title)} <small>${priceRange(g.items)}</small></h3>
        <div class="top-items">${g.items.map((t) => `
          <a class="top-item" href="product.html?handle=topping&variant=${encodeURIComponent(t.id)}">
            <img src="${esc(t.image)}" alt="" loading="lazy"><span>${esc(t.title)}</span><small>${money(t.price)}</small></a>`).join("")}</div>
      </div>`).join("");
  }

  // ----- Product -----
  function pageProduct() {
    const p = findProduct(params.get("handle"));
    const root = $("#product");
    if (!p) {
      root.innerHTML = `<div class="empty"><div class="big">🍦</div><p>ไม่พบสินค้านี้</p><a class="btn" href="index.html#shop">กลับไปหน้าสินค้า</a></div>`;
      return;
    }
    document.title = p.title + " | Yumi Pop";
    let variant = p.variants.find((v) => v.id === params.get("variant")) || p.variants.find((v) => available(v.id) > 0) || p.variants[0];
    let qty = 1;
    const addons = new Set();

    const flavorOpts = flavors().map((f) => `<option value="${f.id}">${esc(f.title)}</option>`).join("");
    const toppingOpts = toppingGroups()
      .map((g) => `<optgroup label="${esc(g.title)}">${g.items.map((t) => `<option value="${t.id}">${esc(t.title)}</option>`).join("")}</optgroup>`)
      .join("");
    const variantBtn = (v) => `<button type="button" class="option" data-id="${v.id}" ${available(v.id) <= 0 ? "disabled" : ""}>
                ${v.image ? `<img src="${esc(v.image)}" alt="">` : ""}${esc(v.title)} <small>${money(v.price)}</small></button>`;
    const addonBtn = (t) => `<button type="button" class="option" data-id="${t.id}" aria-pressed="false" ${available(t.id) <= 0 ? "disabled" : ""}>${esc(t.title)} <small>+${money(t.price)}</small></button>`;

    root.innerHTML = `
      <div class="product">
        <div class="gallery">
          <img class="main-img" id="mainImg" src="${esc(variant.image || p.images[0])}" alt="${esc(p.title)}">
          ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((src, i) => `<button type="button" data-src="${esc(src)}" aria-label="ภาพที่ ${i + 1}"><img src="${esc(src)}" alt=""></button>`).join("")}</div>` : ""}
        </div>
        <div>
          <a href="index.html#shop" style="color:var(--muted);text-decoration:none">← กลับไปหน้าสินค้า</a>
          <h1>${esc(p.title)}</h1>
          <div class="price-lg" id="price"></div>
          <p class="desc">${esc(p.description)}</p>

          ${p.variants.length > 1 ? `
          <div class="field">
            <span class="label">${p.type === "scoop" ? "เลือกรสชาติ" : "เลือกตัวเลือก"}</span>
            <div class="options" id="variants">
              ${p.type === "topping"
                ? toppingGroups(p.variants).map((g) => groupLabel(g) + g.items.map(variantBtn).join("")).join("")
                : p.variants.map(variantBtn).join("")}
            </div>
          </div>` : ""}

          ${p.type === "box" ? `
          <div class="field">
            <span class="label">เลือกรสชาติ ${p.scoops} สกู๊ป</span>
            <div class="slot-grid">${Array.from({ length: p.scoops }, (_, i) => `<div><label for="fl${i}">สกู๊ปที่ ${i + 1}</label><select id="fl${i}" data-slot="flavor">${flavorOpts}</select></div>`).join("")}</div>
          </div>
          <div class="field">
            <span class="label">เลือกท็อปปิ้ง ${p.scoops} อย่าง (รวมในราคาแล้ว)</span>
            <div class="slot-grid">${Array.from({ length: p.scoops }, (_, i) => `<div><label for="tp${i}">ท็อปปิ้งที่ ${i + 1}</label><select id="tp${i}" data-slot="topping">${toppingOpts}</select></div>`).join("")}</div>
          </div>` : ""}

          ${p.type === "scoop" ? `
          <div class="field">
            <span class="label">เพิ่มท็อปปิ้ง (ไม่บังคับ)</span>
            <div class="options" id="addons">
              ${toppingGroups().map((g) => groupLabel(g) + g.items.map(addonBtn).join("")).join("")}
            </div>
          </div>` : ""}

          <div class="field">
            <span class="label">จำนวน</span>
            <div class="qty">
              <button type="button" id="minus" aria-label="ลดจำนวน">−</button>
              <input id="qty" type="number" min="1" value="1" aria-label="จำนวน">
              <button type="button" id="plus" aria-label="เพิ่มจำนวน">+</button>
            </div>
            <span id="stock" style="margin-left:12px"></span>
          </div>

          <button class="btn block" id="add">ใส่ตะกร้า</button>
          <p class="error" id="err" role="alert"></p>
        </div>
      </div>`;

    const priceEl = $("#price"), stockEl = $("#stock"), qtyEl = $("#qty"), addBtn = $("#add");
    function refresh() {
      const extra = [...addons].reduce((s, id) => s + findVariant(id).variant.price, 0);
      priceEl.textContent = money((variant.price + extra) * qty);
      const avail = available(variant.id) - inCart(variant.id);
      stockEl.innerHTML = stockBadge(available(variant.id));
      addBtn.disabled = avail <= 0;
      addBtn.textContent = avail <= 0 ? (available(variant.id) <= 0 ? "สินค้าหมด" : "อยู่ในตะกร้าครบแล้ว") : "ใส่ตะกร้า";
      document.querySelectorAll("#variants .option").forEach((b) => b.classList.toggle("active", b.dataset.id === variant.id));
      if (variant.image) $("#mainImg").src = variant.image;
    }
    root.addEventListener("click", (e) => {
      const v = e.target.closest("#variants .option");
      if (v) { variant = p.variants.find((x) => x.id === v.dataset.id); refresh(); }
      const a = e.target.closest("#addons .option");
      if (a) {
        addons.has(a.dataset.id) ? addons.delete(a.dataset.id) : addons.add(a.dataset.id);
        a.classList.toggle("active");
        a.setAttribute("aria-pressed", addons.has(a.dataset.id));
        refresh();
      }
      const t = e.target.closest(".thumbs button");
      if (t) {
        $("#mainImg").src = t.dataset.src;
        document.querySelectorAll(".thumbs button").forEach((b) => b.classList.toggle("active", b === t));
      }
    });
    const setQty = (n) => { qty = Math.max(1, Math.min(99, parseInt(n, 10) || 1)); qtyEl.value = qty; refresh(); };
    $("#minus").onclick = () => setQty(qty - 1);
    $("#plus").onclick = () => setQty(qty + 1);
    qtyEl.onchange = () => setQty(qtyEl.value);

    addBtn.onclick = () => {
      $("#err").textContent = "";
      const options = {};
      if (p.type === "box") {
        options.flavors = [...document.querySelectorAll('[data-slot="flavor"]')].map((s) => findVariant(s.value).variant.title);
        options.toppings = [...document.querySelectorAll('[data-slot="topping"]')].map((s) => findVariant(s.value).variant.title);
      }
      const addonList = [...addons].map((id) => {
        const v = findVariant(id).variant;
        return { id: v.id, title: v.title, price: v.price };
      });
      for (const a of addonList) {
        if (available(a.id) - inCart(a.id) < qty) { $("#err").textContent = "ท็อปปิ้ง " + a.title + " เหลือไม่พอ"; return; }
      }
      const ok = addToCart({
        variantId: variant.id,
        handle: p.handle,
        title: p.title,
        variantTitle: p.variants.length > 1 ? variant.title : "",
        price: variant.price,
        image: variant.image || p.images[0],
        qty,
        options,
        addons: addonList,
      });
      if (ok) refresh();
    };
    if (p.images.length > 1) document.querySelector(".thumbs button").classList.add("active");
    refresh();
  }

  // ----- Cart -----
  // รวมรายการที่ซ้ำ เช่น ["A","A","B"] → "A ×2, B"
  const group = (arr) => {
    const m = new Map();
    arr.forEach((x) => m.set(x, (m.get(x) || 0) + 1));
    return [...m].map(([k, n]) => esc(k) + (n > 1 ? " ×" + n : "")).join(", ");
  };
  function lineDetails(l) {
    const parts = [];
    if (l.variantTitle) parts.push(esc(l.variantTitle));
    if (l.options?.flavors) parts.push("รสชาติ: " + group(l.options.flavors));
    if (l.options?.toppings) parts.push("ท็อปปิ้ง: " + group(l.options.toppings));
    if (l.addons?.length) parts.push("เพิ่ม: " + l.addons.map((a) => esc(a.title) + " +" + money(a.price)).join(", "));
    return parts.join("<br>");
  }
  function pageCart() {
    const root = $("#cart");
    function draw() {
      const cart = getCart();
      if (!cart.length) {
        root.innerHTML = `<div class="empty"><div class="big">🛒</div><p>ยังไม่มีสินค้าในตะกร้า</p><br><a class="btn" href="index.html#shop">เลือกซื้อสินค้า</a></div>`;
        return;
      }
      const sub = cartTotal(cart);
      const ship = sub >= 300 ? 0 : 40;
      root.innerHTML = `
        <div class="cart-layout">
          <div class="panel">
            <h2 style="margin-bottom:8px">ตะกร้าสินค้า</h2>
            ${cart.map((l, i) => `
              <div class="cart-item">
                <img src="${esc(l.image)}" alt="">
                <div><strong>${esc(l.title)}</strong><div class="opts">${lineDetails(l)}</div><div>${money(lineUnitPrice(l))} / ชิ้น</div></div>
                <div class="right">
                  <div class="qty">
                    <button type="button" data-act="dec" data-i="${i}" aria-label="ลด">−</button>
                    <input value="${l.qty}" readonly aria-label="จำนวน">
                    <button type="button" data-act="inc" data-i="${i}" aria-label="เพิ่ม">+</button>
                  </div>
                  <strong>${money(lineUnitPrice(l) * l.qty)}</strong>
                  <button class="link-btn" data-act="del" data-i="${i}">ลบ</button>
                </div>
              </div>`).join("")}
          </div>
          <div class="panel">
            <h3>สรุปคำสั่งซื้อ</h3>
            <div class="summary-row"><span>ยอดสินค้า</span><span>${money(sub)}</span></div>
            <div class="summary-row"><span>ค่าจัดส่ง</span><span>${ship ? money(ship) : "ฟรี"}</span></div>
            ${ship ? `<div class="notice">ซื้อเพิ่มอีก ${money(300 - sub)} ส่งฟรี!</div>` : ""}
            <div class="summary-row total"><span>รวมทั้งหมด</span><span>${money(sub + ship)}</span></div>
            <br><a class="btn block" href="checkout.html">ดำเนินการสั่งซื้อ</a>
          </div>
        </div>`;
    }
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const cart = getCart();
      const l = cart[+b.dataset.i];
      if (b.dataset.act === "del") cart.splice(+b.dataset.i, 1);
      if (b.dataset.act === "dec") { l.qty--; if (l.qty < 1) cart.splice(+b.dataset.i, 1); }
      if (b.dataset.act === "inc") {
        if (inCart(l.variantId, cart) >= available(l.variantId)) { toast("สินค้าคงเหลือไม่พอ"); return; }
        l.qty++;
      }
      setCart(cart);
      draw();
    });
    draw();
  }

  // ----- Supabase -----
  const supabaseReady = () => !!(window.SUPABASE && SUPABASE.url && SUPABASE.anonKey);
  const newToken = () =>
    crypto.randomUUID ? crypto.randomUUID()
      : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
          (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
  // แปลงรายการในตะกร้าเป็นรหัสสินค้า (sku) ให้ฟังก์ชัน place_order คิดราคาเองจากฐานข้อมูล
  function toOrderItem(l) {
    const idOf = (list, title) => (list.find((v) => v.title === title) || {}).id || title;
    const item = { handle: l.handle, variantId: l.variantId, qty: l.qty };
    if (l.options && l.options.flavors) item.flavors = l.options.flavors.map((t) => idOf(flavors(), t));
    if (l.options && l.options.toppings) item.toppings = l.options.toppings.map((t) => idOf(toppings(), t));
    if (l.addons && l.addons.length) item.addons = l.addons.map((a) => a.id);
    return item;
  }
  async function placeOrderRemote(payload) {
    const base = SUPABASE.url.replace(/\/+$/, "");
    let res;
    try {
      res = await fetch(base + "/rest/v1/rpc/place_order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE.anonKey,
          Authorization: "Bearer " + SUPABASE.anonKey,
        },
        body: JSON.stringify({ payload }),
      });
    } catch {
      throw new Error("เชื่อมต่อฐานข้อมูลไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) throw new Error((data && data.message) || "เกิดข้อผิดพลาด (" + res.status + ")");
    return data;
  }

  // ----- Checkout -----
  function pageCheckout() {
    const cart = getCart();
    const root = $("#checkout");
    if (!cart.length) { location.href = "cart.html"; return; }
    const sub = cartTotal(cart);
    $("#summary").innerHTML =
      cart.map((l) => `<div class="summary-row"><span>${esc(l.title)}${l.variantTitle ? " – " + esc(l.variantTitle) : ""} × ${l.qty}</span><span>${money(lineUnitPrice(l) * l.qty)}</span></div>`).join("") +
      `<div class="summary-row"><span>ค่าจัดส่ง</span><span id="shipCost"></span></div>
       <div class="summary-row total"><span>รวมทั้งหมด</span><span id="grand"></span></div>`;
    const form = $("#checkoutForm");
    function updateTotal() {
      const pickup = form.delivery.value === "pickup";
      const ship = pickup || sub >= 300 ? 0 : 40;
      $("#shipCost").textContent = ship ? money(ship) : "ฟรี";
      $("#grand").textContent = money(sub + ship);
      $("#addressField").style.display = pickup ? "none" : "";
      form.address.required = !pickup;
      return ship;
    }
    form.addEventListener("change", updateTotal);
    updateTotal();

    // รหัสนี้สร้างครั้งเดียวต่อการเปิดหน้า: กดสั่งซ้ำ ฐานข้อมูลจะคืนคำสั่งซื้อเดิม ไม่สร้างใหม่ (AC-03)
    const checkoutToken = newToken();
    const submitBtn = form.querySelector('[type="submit"]');
    let sending = false;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (sending) return;
      const err = $("#formErr");
      err.textContent = "";
      const name = form.name.value.trim();
      const phone = form.phone.value.replace(/[\s-]/g, "");
      if (name.length < 2) return (err.textContent = "กรุณากรอกชื่อ-นามสกุล");
      if (!/^0\d{8,9}$/.test(phone)) return (err.textContent = "เบอร์โทรไม่ถูกต้อง (ตัวอย่าง 0812345678)");
      if (form.delivery.value === "delivery" && form.address.value.trim().length < 10) return (err.textContent = "กรุณากรอกที่อยู่จัดส่งให้ครบถ้วน");
      if (!form.consent.checked) return (err.textContent = "กรุณายอมรับนโยบายความเป็นส่วนตัวก่อนสั่งซื้อ");
      for (const l of cart) {
        if (inCart(l.variantId, cart) > available(l.variantId)) return (err.textContent = l.title + " สต็อกไม่พอ กรุณาแก้ไขตะกร้า");
      }
      let ship = updateTotal();
      let id = "YP" + Date.now().toString().slice(-8);
      let total = sub + ship;

      // บันทึกลง Supabase (ถ้าตั้งค่าไว้ใน assets/config.js)
      if (supabaseReady()) {
        sending = true;
        submitBtn.disabled = true;
        const label = submitBtn.textContent;
        submitBtn.textContent = "กำลังบันทึกคำสั่งซื้อ...";
        try {
          const res = await placeOrderRemote({
            checkout_token: checkoutToken,
            delivery: form.delivery.value,
            payment: form.payment.value,
            note: form.note.value.trim(),
            customer: { name, phone, address: form.address.value.trim() },
            items: cart.map(toOrderItem),
          });
          id = res.order_number;
          if (res.total != null) total = Number(res.total);
          if (res.shipping != null) ship = Number(res.shipping);
        } catch (ex) {
          err.textContent = "บันทึกคำสั่งซื้อไม่สำเร็จ: " + ex.message;
          return;
        } finally {
          sending = false;
          submitBtn.disabled = false;
          submitBtn.textContent = label;
        }
      }

      const order = {
        id,
        date: new Date().toISOString(),
        customer: {
          name,
          phone,
          address: form.delivery.value === "delivery" ? form.address.value.trim() : "",
        },
        delivery: form.delivery.value,
        payment: form.payment.value,
        note: form.note.value.trim(),
        items: cart,
        subtotal: sub,
        shipping: ship,
        total,
        status: "new",
      };
      const orders = getOrders();
      orders.unshift(order);
      save(KEY_ORDERS, orders);
      setCart([]);
      root.innerHTML = `
        <div class="empty">
          <div class="big">🎉</div>
          <h2>ขอบคุณที่สั่งซื้อ!</h2>
          <p>หมายเลขคำสั่งซื้อ <strong>${esc(id)}</strong> ยอดรวม <strong>${money(order.total)}</strong></p>
          <p>${order.payment === "transfer" ? "กรุณาโอนเงินและส่งสลิปทาง LINE ของร้าน" : "ชำระเงินเมื่อรับสินค้า"}</p>
          <br><a class="btn" href="index.html">กลับหน้าแรก</a>
        </div>`;
    });
  }

  // ----- Admin (หลังร้าน) -----
  const STATUS = { new: "ใหม่", preparing: "กำลังเตรียม", shipped: "จัดส่งแล้ว", cancelled: "ยกเลิก" };
  function pageAdmin() {
    function draw() {
      const orders = getOrders();
      const active = orders.filter((o) => o.status !== "cancelled");
      const revenue = active.reduce((s, o) => s + o.total, 0);
      const rows = PRODUCTS.flatMap((p) => p.variants.map((v) => ({ p, v, sold: soldCount(v.id), left: available(v.id) })));
      const low = rows.filter((r) => r.left <= 20).length;
      $("#stats").innerHTML = `
        <div class="stat"><div class="v">${orders.length}</div><div class="k">คำสั่งซื้อทั้งหมด</div></div>
        <div class="stat"><div class="v">${money(revenue)}</div><div class="k">ยอดขาย (ไม่รวมที่ยกเลิก)</div></div>
        <div class="stat"><div class="v">${rows.length}</div><div class="k">รายการสินค้า (SKU)</div></div>
        <div class="stat"><div class="v">${low}</div><div class="k">สินค้าใกล้หมด (≤ 20)</div></div>`;
      $("#stockTable").innerHTML = `
        <thead><tr><th>SKU</th><th>สินค้า</th><th>ตัวเลือก</th><th class="num">ราคา</th><th class="num">สต็อกตั้งต้น</th><th class="num">ขายแล้ว</th><th class="num">คงเหลือ</th><th>สถานะ</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><td>${esc(r.v.id)}</td><td>${esc(r.p.title)}</td><td>${esc(r.v.title)}</td><td class="num">${money(r.v.price)}</td><td class="num">${r.v.stock}</td><td class="num">${r.sold}</td><td class="num">${r.left}</td><td>${stockBadge(r.left)}</td></tr>`).join("")}</tbody>`;
      $("#orderTable").innerHTML = orders.length
        ? `<thead><tr><th>เลขที่</th><th>วันที่</th><th>ลูกค้า</th><th>รายการ</th><th class="num">ยอดรวม</th><th>สถานะ</th></tr></thead>
           <tbody>${orders.map((o, i) => `<tr>
             <td>${esc(o.id)}</td>
             <td>${new Date(o.date).toLocaleString("th-TH")}</td>
             <td>${esc(o.customer.name)}<br><small>${esc(o.customer.phone)}</small></td>
             <td>${o.items.map((l) => esc(l.title) + (l.variantTitle ? " – " + esc(l.variantTitle) : "") + " × " + l.qty).join("<br>")}</td>
             <td class="num">${money(o.total)}</td>
             <td><select data-i="${i}" aria-label="สถานะคำสั่งซื้อ">${Object.entries(STATUS).map(([k, t]) => `<option value="${k}" ${o.status === k ? "selected" : ""}>${t}</option>`).join("")}</select></td>
           </tr>`).join("")}</tbody>`
        : `<tbody><tr><td class="empty">ยังไม่มีคำสั่งซื้อ</td></tr></tbody>`;
    }
    $("#orderTable").addEventListener("change", (e) => {
      const s = e.target.closest("select[data-i]");
      if (!s) return;
      const orders = getOrders();
      orders[+s.dataset.i].status = s.value;
      save(KEY_ORDERS, orders);
      toast("อัปเดตสถานะแล้ว");
      draw();
    });
    $("#exportCsv").onclick = () => {
      const orders = getOrders();
      const head = ["order_id", "date", "customer", "phone", "items", "subtotal", "shipping", "total", "status"];
      const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
      const lines = orders.map((o) =>
        [o.id, o.date, o.customer.name, o.customer.phone,
          o.items.map((l) => l.title + (l.variantTitle ? " - " + l.variantTitle : "") + " x" + l.qty).join("; "),
          o.subtotal, o.shipping, o.total, STATUS[o.status]].map(q).join(",")
      );
      const blob = new Blob(["﻿" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "yumipop-orders.csv";
      a.click();
    };
    $("#clearOrders").onclick = () => {
      if (confirm("ลบคำสั่งซื้อทดสอบทั้งหมด? (สต็อกจะกลับเป็นค่าตั้งต้น)")) { save(KEY_ORDERS, []); draw(); }
    };
    $("#updated").textContent = new Date(STORE.updated).toLocaleDateString("th-TH", { dateStyle: "long" });
    draw();
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    renderLayout();
    const pages = { home: pageHome, product: pageProduct, cart: pageCart, checkout: pageCheckout, admin: pageAdmin };
    const fn = pages[document.body.dataset.page];
    if (fn) fn();
  });
})();
