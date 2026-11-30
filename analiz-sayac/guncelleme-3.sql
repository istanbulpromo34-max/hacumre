-- 30.11.2026: Odoo'dan canlı ürün listesi
--   npx wrangler d1 execute hacumre-analiz --remote --file=guncelleme-3.sql
CREATE TABLE IF NOT EXISTS urun_onbellek (
  id INTEGER PRIMARY KEY,
  zaman INTEGER NOT NULL DEFAULT 0,
  veri TEXT,
  hata TEXT,
  hata_zaman INTEGER
);
