-- İstanbul Hac Umre sayacı (D1). Uygulamak için:
--   npx wrangler d1 execute hacumre-analiz --remote --file=sema.sql
CREATE TABLE IF NOT EXISTS olaylar (
  id INTEGER PRIMARY KEY,
  zaman INTEGER NOT NULL,      -- ms (UTC)
  gun TEXT NOT NULL,           -- İstanbul tarihi, YYYY-MM-DD
  ziyaretci TEXT NOT NULL,     -- günlük değişen tuzla üretilen özet; IP saklanmaz
  ad TEXT NOT NULL,
  sayfa TEXT,
  deger TEXT,
  sehir TEXT,                  -- Cloudflare'in IP'den tahmin ettiği şehir (IP saklanmaz)
  ulke TEXT,                   -- ülke kodu, ör. TR
  cihaz TEXT,                  -- Telefon / Tablet / Bilgisayar
  tutar INTEGER,               -- sepet olaylarında sepetin o anki toplamı (₺)
  detay TEXT                   -- sepet olaylarında içerik, ör. "Bambu İhram ×2, …"
);
CREATE INDEX IF NOT EXISTS olaylar_gun ON olaylar (gun);

-- "Şu an sitede": her ziyaretçinin son görüldüğü an (sayfa açıkken dakikada bir nabız)
CREATE TABLE IF NOT EXISTS aktif (
  ziyaretci TEXT PRIMARY KEY,
  zaman INTEGER NOT NULL,
  sayfa TEXT
);

-- Geçmiş günlerin bir kez hesaplanıp saklanan özetleri
CREATE TABLE IF NOT EXISTS ozetler (
  gun TEXT PRIMARY KEY,
  surum INTEGER NOT NULL,
  veri TEXT NOT NULL
);

-- /analiz şifre denemeleri (adres özeti + saat başına)
CREATE TABLE IF NOT EXISTS girisler (
  anahtar TEXT PRIMARY KEY,
  sayi INTEGER NOT NULL
);

-- Odoo'dan canlı ürün listesi (tek satır): son başarılı liste ve son hata
CREATE TABLE IF NOT EXISTS urun_onbellek (
  id INTEGER PRIMARY KEY,
  zaman INTEGER NOT NULL DEFAULT 0,
  veri TEXT,
  hata TEXT,
  hata_zaman INTEGER
);
