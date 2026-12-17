-- Sitedeki sipariş adımları (src/siparis.js). Uygulamak için:
--   npx wrangler d1 execute hacumre-analiz --remote --file=guncelleme-4.sql
CREATE TABLE IF NOT EXISTS siparisler (
  id INTEGER PRIMARY KEY,
  no TEXT NOT NULL UNIQUE,        -- IHU-YYMMDD-NNNN
  anahtar TEXT NOT NULL,          -- sipariş bağlantısının gizli anahtarı (müşteri sözleşmesine ve özetine bununla ulaşır)
  zaman INTEGER NOT NULL,         -- ms (UTC)
  durum TEXT NOT NULL,            -- Ödeme bekleniyor / Ödendi / İptal …
  odeme TEXT NOT NULL,            -- havale | kart
  veri TEXT NOT NULL,             -- JSON: müşteri, teslimat, fatura, not, kalemler
  ara REAL NOT NULL, kargo REAL NOT NULL, toplam REAL NOT NULL,
  sozlesme TEXT,                  -- onaylanan ÖBF/MSS sürümü ve onay zamanı
  ip TEXT, ua TEXT,               -- işlem güvenliği ve sözleşme kaydı
  odoo_id INTEGER, odoo_ad TEXT, odoo_hata TEXT, odoo_deneme INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS siparisler_zaman ON siparisler (zaman);
CREATE INDEX IF NOT EXISTS siparisler_ip ON siparisler (ip, zaman);
