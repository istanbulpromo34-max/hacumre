-- Site üyeliği (src/hesap.js). Uygulamak için:
--   npx wrangler d1 execute hacumre-analiz --remote --file=guncelleme-5.sql
CREATE TABLE IF NOT EXISTS uyeler (
  id INTEGER PRIMARY KEY,
  eposta TEXT NOT NULL UNIQUE,
  ad TEXT NOT NULL, soyad TEXT NOT NULL, tel TEXT NOT NULL,
  sifre TEXT NOT NULL,            -- tuz:PBKDF2-SHA256 özeti (şifrenin kendisi saklanmaz)
  zaman INTEGER NOT NULL,
  sozlesme TEXT,                  -- kabul edilen Üyelik Sözleşmesi sürümü, zaman, IP
  son_adres TEXT,                 -- son siparişteki teslimat/fatura bilgisi (bir sonraki siparişte doldurmak için)
  sifirlama TEXT, sifirlama_zaman INTEGER
);
CREATE TABLE IF NOT EXISTS oturumlar (
  anahtar TEXT PRIMARY KEY,       -- oturum anahtarının SHA-256 özeti
  uye_id INTEGER NOT NULL,
  zaman INTEGER NOT NULL,
  son INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS oturumlar_uye ON oturumlar (uye_id);
ALTER TABLE siparisler ADD COLUMN uye_id INTEGER;
CREATE INDEX IF NOT EXISTS siparisler_uye ON siparisler (uye_id);
