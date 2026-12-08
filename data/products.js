/*
 * ข้อมูลสินค้า Yumi Pop
 * ดึงจากร้าน Shopify (h1sa2c-iy.myshopify.com) เมื่อ 8 ธ.ค. 2569
 * หมายเหตุ: ใช้เฉพาะสินค้าที่สถานะ ACTIVE และตัด "Box Set" (แบบเก่า) ออก
 *          เพราะซ้ำกับ Mini / Party / Family Boxset
 * วิธีอัปเดต: แก้ราคา (price) หรือสต็อก (stock) ในไฟล์นี้ แล้วบันทึก
 */
const CDN = "https://cdn.shopify.com/s/files/1/0790/9657/8206/files/";

window.STORE = {
  name: "Yumi Pop",
  currency: "THB",
  updated: "2026-12-08",
};

window.COLLECTIONS = [
  { handle: "scoops", title: "ไอศกรีมสกู๊ป", icon: "🍨" },
  { handle: "boxes", title: "บ็อกซ์เซ็ต", icon: "🎁" },
  { handle: "toppings", title: "ท็อปปิ้ง", icon: "🍓" },
];

// แถบโปรโมชั่นหน้าแรก: แก้หรือเพิ่มรายการได้ที่นี่ (placeholder = ช่องว่างไว้ใส่โปรโมชั่นใหม่)
window.PROMOS = [
  { icon: "🚚", title: "ซื้อครบ ฿300 ส่งฟรี", text: "คิดจากยอดรวมในตะกร้า", href: "cart.html" },
  { icon: "🎁", title: "Family Boxset 8 สกู๊ป", text: "เลือกได้ 8 รส พร้อมท็อปปิ้ง 8 อย่าง ฿312", href: "product.html?handle=family-boxset" },
  { placeholder: true, icon: "✨", title: "โปรโมชั่นใหม่เร็ว ๆ นี้", text: "ติดตามได้ที่ LINE @yumipop" },
];

// ภาพรวมของแต่ละหมวดบนหน้าแรก
window.COLLECTION_IMAGES = {
  boxes: "https://cdn.shopify.com/s/files/1/0790/9657/8206/files/160690_0.jpg?v=1787979386",
};

// หมวดท็อปปิ้ง: จับคู่กับรหัสส่วนที่ 3 ของ variant id (YP-TOP-DS-xxx, YP-TOP-TH-xxx, YP-TOP-FR-xxx)
window.TOPPING_GROUPS = [
  { code: "DS", title: "ขนม", icon: "🍫" },
  { code: "TH", title: "ขนมไทย", icon: "🥥" },
  { code: "FR", title: "ผลไม้", icon: "🍓" },
];

window.PRODUCTS = [
  {
    handle: "single-scoop",
    title: "Single Scoop",
    collection: "scoops",
    type: "scoop",
    description:
      "เลือกรสชาติ Yumi Pop ที่ชอบ 1 สกู๊ปเต็ม ๆ เพิ่มท็อปปิ้งได้ตามใจ",
    images: [
      CDN + "yumi-pop-5.png?v=1787914405",
      CDN + "flavor_dubai_chocolate.png?v=1787890223",
      CDN + "flavor_strawberry_yogurt.png?v=1787890223",
      CDN + "flavor_mango.png?v=1787890223",
      CDN + "flavor_pistachio.png?v=1787890223",
      CDN + "flavor_cookies_cream.png?v=1787890223",
    ],
    variants: [
      { id: "YP-SS-dubai-choc", title: "Dubai Chocolate (Signature)", price: 39, stock: 1500, image: CDN + "flavor_dubai_chocolate.png?v=1787890223" },
      { id: "YP-SS-straw-yog", title: "Strawberry Yogurt", price: 39, stock: 1500, image: CDN + "flavor_strawberry_yogurt.png?v=1787890223" },
      { id: "YP-SS-mango-yog", title: "Mango Yogurt", price: 39, stock: 1500, image: CDN + "flavor_mango.png?v=1787890223" },
      { id: "YP-SS-pistachio", title: "Pistachio", price: 39, stock: 1500, image: CDN + "flavor_pistachio.png?v=1787890223" },
      { id: "YP-SS-cookies-cream", title: "Cookies & Cream", price: 39, stock: 1500, image: CDN + "flavor_cookies_cream.png?v=1787890223" },
    ],
  },
  {
    handle: "mini-boxset",
    title: "Mini Boxset",
    collection: "boxes",
    type: "box",
    scoops: 4,
    description: "ไซซ์ Mini 4 สกู๊ป เลือกรสชาติได้ตามใจ พร้อมท็อปปิ้ง 4 อย่าง",
    images: [CDN + "160691_0.jpg?v=1787979386"],
    variants: [{ id: "YP-BOX-mini", title: "Mini (4 สกู๊ป)", price: 156, stock: 100 }],
  },
  {
    handle: "party-boxset",
    title: "Party Boxset",
    collection: "boxes",
    type: "box",
    scoops: 6,
    description: "ไซซ์ Party 6 สกู๊ป เลือกรสชาติได้ตามใจ พร้อมท็อปปิ้ง 6 อย่าง",
    images: [CDN + "160692_0.jpg?v=1787979386"],
    variants: [{ id: "YP-BOX-party", title: "Party (6 สกู๊ป)", price: 234, stock: 100 }],
  },
  {
    handle: "family-boxset",
    title: "Family Boxset",
    collection: "boxes",
    type: "box",
    scoops: 8,
    description: "ไซซ์ Family 8 สกู๊ป เลือกรสชาติได้ตามใจ พร้อมท็อปปิ้ง 8 อย่าง",
    images: [CDN + "160693_0.jpg?v=1787979386"],
    variants: [{ id: "YP-BOX-family", title: "Family (8 สกู๊ป)", price: 312, stock: 100 }],
  },
  {
    handle: "topping",
    title: "Topping",
    collection: "toppings",
    type: "topping",
    description:
      "ท็อปปิ้งหวาน ๆ +5 บาท สำหรับแบบคลาสสิก และ +10 บาท สำหรับเมนูสไตล์ไทยและผลไม้",
    images: [
      CDN + "topping_dessert_brownie.png?v=1787890222",
      CDN + "topping_dessert_mochi.png?v=1787890223",
      CDN + "coconut-jelly.png?v=1787911534",
      CDN + "topping_fruit_strawberry.png?v=1787890223",
    ],
    variants: [
      { id: "YP-TOP-DS-BRO", title: "Brownie Bites", price: 5, stock: 100, image: CDN + "topping_dessert_brownie.png?v=1787890222" },
      { id: "YP-TOP-DS-CHO", title: "Chocolate Chips", price: 5, stock: 100, image: CDN + "topping_dessert_chocchip.png?v=1787890222" },
      { id: "YP-TOP-DS-COR", title: "Corn Flakes", price: 5, stock: 100, image: CDN + "topping_dessert_cornflake.png?v=1787890223" },
      { id: "YP-TOP-DS-MOC", title: "Mochi", price: 10, stock: 100, image: CDN + "topping_dessert_mochi.png?v=1787890223" },
      { id: "YP-TOP-DS-STI", title: "Sticky Rice", price: 10, stock: 100, image: CDN + "topping_dessert_stickyrice.png?v=1787890223" },
      { id: "YP-TOP-TH-COJ", title: "Coconut Jelly", price: 10, stock: 100, image: CDN + "coconut-jelly.png?v=1787911534" },
      { id: "YP-TOP-TH-TOA", title: "Mini Thai Toast", price: 10, stock: 100, image: CDN + "mini-thai-toast.png?v=1787911534" },
      { id: "YP-TOP-TH-PAL", title: "Palm Sugar Crumble", price: 10, stock: 100, image: CDN + "palm-sugar-crumble.png?v=1787911534" },
      { id: "YP-TOP-TH-BAN", title: "Banana in Coconut Milk", price: 10, stock: 100, image: CDN + "banana-coconut-milk.png?v=1787911535" },
      { id: "YP-TOP-FR-BLU", title: "Blueberry", price: 10, stock: 100, image: CDN + "topping_fruit_blueberry.png?v=1787890223" },
      { id: "YP-TOP-FR-KIW", title: "Kiwi", price: 10, stock: 100, image: CDN + "topping_fruit_kiwi.png?v=1787890223" },
      { id: "YP-TOP-FR-STR", title: "Strawberry", price: 10, stock: 100, image: CDN + "topping_fruit_strawberry.png?v=1787890223" },
      { id: "YP-TOP-FR-MAN", title: "Mango", price: 10, stock: 100, image: CDN + "topping_fruit_mango.png?v=1787890223" },
    ],
  },
];
