-- 29.11.2026: sepet tutarı, konum ve cihaz türü sütunları
--   npx wrangler d1 execute hacumre-analiz --remote --file=guncelleme-2.sql
ALTER TABLE olaylar ADD COLUMN sehir TEXT;
ALTER TABLE olaylar ADD COLUMN ulke TEXT;
ALTER TABLE olaylar ADD COLUMN cihaz TEXT;
ALTER TABLE olaylar ADD COLUMN tutar INTEGER;
ALTER TABLE olaylar ADD COLUMN detay TEXT;
