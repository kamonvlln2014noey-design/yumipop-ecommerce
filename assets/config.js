/*
 * การเชื่อมต่อฐานข้อมูล Supabase
 * ใส่ค่าจาก Supabase Dashboard > Project Settings > API
 *   url     = Project URL (เช่น https://abcdefgh.supabase.co)
 *   anonKey = anon public key (ใส่ในเว็บได้ เพราะสิทธิ์ถูกจำกัดด้วย Row Level Security ใน db/supabase.sql)
 * ห้ามใส่ service_role key ในไฟล์นี้เด็ดขาด
 * ถ้าเว้นว่าง: เว็บจะบันทึกคำสั่งซื้อไว้ในเบราว์เซอร์ (localStorage) อย่างเดียวเหมือนเดิม
 */
window.SUPABASE = {
  url: "https://clxohfsscdzcjeycdylr.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNseG9oZnNzY2R6Y2pleWNkeWxyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MDIzMTAsImV4cCI6MjExMjI3ODMxMH0.gu3a8TFRusFugRDwMIQfetIXHHcjUKp9xqjnWTabvvw",
};
