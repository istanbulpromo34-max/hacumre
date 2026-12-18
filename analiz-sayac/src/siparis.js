/* Sitedeki sipariş adımları (istanbulhacumre.com/sepet.html → siparis.html → siparis-onay.html).

   POST /siparis   Siparişi alır: alanları denetler, tutarı Odoo'dan gelen güncel fiyatlarla yeniden
                   hesaplar (sitenin gönderdiği fiyata güvenilmez), D1'e yazar, sipariş numarası ve
                   gizli bağlantı anahtarı döner. Ardından arka planda Odoo'da müşteri + taslak satış
                   teklifi + "Yapılacak" etkinliği oluşturur (kullanıcı onayı: 17.12.2026). Odoo'ya
                   yazılamazsa sipariş D1'de kalır, zamanlanmış görev 5 kez daha dener.
                   {deneme:true} gelirse hiçbir şey kaydedilmez, yalnız hesap ve denetim yapılır.
   GET  /siparis?no=…&k=…   Müşterinin sipariş özeti ve sözleşmesi için (anahtar eşleşmeli).

   Kartla ödeme: Vakıf Katılım sanal POS bilgileri gelince KART_AKTIF=1 ve bankanın 3D adımları
   buraya eklenecek. O zamana kadar kart seçeneği reddedilir. */
import { guncelUrunler, rpc } from './urunler.js';
import { oturumUye } from './hesap.js';

export const ILLER = ['Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin',
  'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale',
  'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep',
  'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman',
  'Kars', 'Kastamonu', 'Kayseri', 'Kilis', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya',
  'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Siirt',
  'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak'];

const KARGO = 299, UCRETSIZ_SINIR = 10000, ODEME_GUN = 3;
const ODOO_KARGO_URUN = 7082;   // Odoo "KARGO" ürünü
const ODOO_KDV_DAHIL = 54;      // "KDV %20 Satış Dahil"
const SAAT_SINIRI = 6;          // aynı adresten saatte en çok sipariş

class Hata extends Error { constructor(m, d = 400, ek) { super(m); this.durum = d; this.ek = ek; } }

const yazi = (v, ad, en, enaz = 1) => {
  const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  if (s.length < enaz) throw new Hata(`${ad} eksik.`);
  if (s.length > en) throw new Hata(`${ad} çok uzun.`);
  return s;
};
const istege = (v, ad, en) => (typeof v === 'string' && v.trim() ? yazi(v, ad, en) : '');
function telefon(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('90')) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  if (!/^5\d{9}$/.test(d)) throw new Hata('Cep telefonu 05XX XXX XX XX biçiminde olmalı.');
  return '0' + d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6, 8) + ' ' + d.slice(8);
}
function eposta(v) {
  const s = yazi(v, 'E-posta', 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s)) throw new Hata('E-posta adresi geçerli değil.');
  return s;
}
export function tcknGecerli(t) {
  if (!/^[1-9]\d{10}$/.test(t)) return false;
  const d = t.split('').map(Number);
  const tek = d[0] + d[2] + d[4] + d[6] + d[8], cift = d[1] + d[3] + d[5] + d[7];
  if (((tek * 7 - cift) % 10 + 10) % 10 !== d[9]) return false;
  return d.slice(0, 10).reduce((a, b) => a + b, 0) % 10 === d[10];
}
const il = v => { if (!ILLER.includes(v)) throw new Hata('İl seçin.'); return v; };

/* Sitenin gönderdiğini denetleyip sade bir kayda çevirir */
function denetle(g) {
  const m = g.musteri || {}, t = g.teslimat || {}, f = g.fatura || {};
  const musteri = { ad: yazi(m.ad, 'Ad', 60), soyad: yazi(m.soyad, 'Soyad', 60), tel: telefon(m.tel), eposta: eposta(m.eposta) };
  const yontem = t.yontem === 'magaza' ? 'magaza' : 'kargo';
  const teslimat = { yontem };
  if (yontem === 'kargo') Object.assign(teslimat, { il: il(t.il), ilce: yazi(t.ilce, 'İlçe', 60, 2), adres: yazi(t.adres, 'Açık adres', 300, 10), posta: istege(t.posta, 'Posta kodu', 10) });
  const tur = f.tur === 'kurumsal' ? 'kurumsal' : 'bireysel';
  const fatura = { tur, ayni: !!f.ayni && yontem === 'kargo' };
  if (tur === 'bireysel') {
    fatura.ad = yazi(f.ad || `${musteri.ad} ${musteri.soyad}`, 'Fatura adı', 120);
    const tc = String(f.tckn || '').replace(/\D/g, '');
    if (tc && !tcknGecerli(tc)) throw new Hata('T.C. kimlik numarası geçerli değil.');
    fatura.tckn = tc;
  } else {
    fatura.unvan = yazi(f.unvan, 'Firma unvanı', 160, 3);
    fatura.vd = yazi(f.vd, 'Vergi dairesi', 60, 2);
    fatura.vkn = String(f.vkn || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(fatura.vkn) && !(fatura.vkn.length === 11 && tcknGecerli(fatura.vkn))) throw new Hata('Vergi numarası 10 haneli olmalı (şahıs şirketinde 11 haneli T.C. kimlik numarası).');
    fatura.efatura = !!f.efatura;
  }
  if (fatura.ayni) Object.assign(fatura, { il: teslimat.il, ilce: teslimat.ilce, adres: teslimat.adres });
  else Object.assign(fatura, { il: il(f.il), ilce: yazi(f.ilce, 'Fatura ilçesi', 60, 2), adres: yazi(f.adres, 'Fatura adresi', 300, 10) });
  const odeme = g.odeme === 'kart' ? 'kart' : 'havale';
  const o = g.onay || {};
  if (o.obf !== true || o.mss !== true) throw new Hata('Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi onaylanmalı.');
  const not = istege(g.not, 'Sipariş notu', 500);
  const kalemler = Array.isArray(g.kalemler) ? g.kalemler.slice(0, 60) : [];
  if (!kalemler.length) throw new Hata('Sepetiniz boş.');
  return { musteri, teslimat, fatura, odeme, not, kalemler, surum: istege(o.surum, 'Sözleşme sürümü', 40) || '?', istemciToplam: Number(g.toplam) };
}

async function hesapla(env, kalemler, magazadan) {
  const liste = await guncelUrunler(env);
  if (!liste) throw new Hata('Ürün fiyatlarına şu an ulaşılamıyor; lütfen birkaç dakika sonra yeniden deneyin.', 503);
  const harita = new Map(liste.map(u => [u.o, u]));
  const satirlar = [], fiyatlar = {};
  for (const k of kalemler) {
    const u = harita.get(Number(k.o)), n = Number(k.n);
    if (!u || !u.satis || !(u.fiyat > 0)) throw new Hata('Sepetinizdeki bir ürün artık satışta değil; lütfen sepetinizi güncelleyin.', 409, { kaldir: k.id });
    if (!Number.isInteger(n) || n < 1 || n > 99) throw new Hata('Ürün adedi 1 ile 99 arasında olmalı.');
    fiyatlar[k.o] = u.fiyat;
    satirlar.push({ o: u.o, id: String(k.id || '').slice(0, 20), kod: u.kod, ad: u.ad, fiyat: u.fiyat, n, tutar: Math.round(u.fiyat * n * 100) / 100 });
  }
  const ara = Math.round(satirlar.reduce((a, s) => a + s.tutar, 0) * 100) / 100;
  const kargo = magazadan || ara >= UCRETSIZ_SINIR ? 0 : KARGO;
  return { satirlar, ara, kargo, toplam: Math.round((ara + kargo) * 100) / 100, fiyatlar };
}

const gunu = ms => new Date(ms + 3 * 3600 * 1000).toISOString();
const rastgele = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');

export async function siparisAl(istek, env, ctx, h, json) {
  const ham = await istek.text();
  if (ham.length > 30000) return json({ hata: 'İstek çok büyük.' }, 413, h);
  let g; try { g = JSON.parse(ham); } catch (e) { return json({ hata: 'Geçersiz istek.' }, 400, h); }
  try {
    const s = denetle(g);
    if (s.odeme === 'kart' && env.KART_AKTIF !== '1') throw new Hata('Kartla ödeme Vakıf Katılım sanal POS tanımlanınca açılacak; şimdilik Havale/EFT seçin.');
    const hesap = await hesapla(env, s.kalemler, s.teslimat.yontem === 'magaza');
    if (!(Math.abs(hesap.toplam - s.istemciToplam) < 0.01))
      throw new Hata('Bazı ürünlerin fiyatı güncellendi. Lütfen yeni toplamı kontrol edip yeniden onaylayın.', 409, { fiyatlar: hesap.fiyatlar, toplam: hesap.toplam });
    if (g.deneme === true) return json({ deneme: true, ...hesap, musteri: s.musteri, teslimat: s.teslimat, fatura: s.fatura }, 200, h);

    const ip = istek.headers.get('CF-Connecting-IP') || '';
    const simdi = Date.now();
    const sayi = await env.DB.prepare('SELECT COUNT(*) AS n FROM siparisler WHERE ip = ?1 AND zaman > ?2').bind(ip, simdi - 3600000).first('n');
    if (sayi >= SAAT_SINIRI) throw new Hata('Kısa sürede çok sayıda sipariş verildi; lütfen bizi 0555 104 40 40 numarasından arayın.', 429);

    const veri = { musteri: s.musteri, teslimat: s.teslimat, fatura: s.fatura, not: s.not, kalemler: hesap.satirlar };
    const sozlesme = JSON.stringify({ surum: s.surum, obf: true, mss: true, zaman: simdi });
    const uye = await oturumUye(istek, env).catch(() => null);
    const anahtar = rastgele(16);
    let no = '';
    for (let i = 0; i < 5 && !no; i++) {
      const aday = 'IHU-' + gunu(simdi).slice(2, 10).replace(/-/g, '') + '-' + String(1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000));
      const r = await env.DB.prepare('INSERT OR IGNORE INTO siparisler (no, anahtar, zaman, durum, odeme, veri, ara, kargo, toplam, sozlesme, ip, ua, uye_id) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)')
        .bind(aday, anahtar, simdi, 'Ödeme bekleniyor', s.odeme, JSON.stringify(veri), hesap.ara, hesap.kargo, hesap.toplam, sozlesme, ip, (istek.headers.get('User-Agent') || '').slice(0, 300), uye ? uye.id : null).run();
      if (r.meta && r.meta.changes) no = aday;
    }
    if (!no) throw new Hata('Sipariş kaydedilemedi; lütfen yeniden deneyin.', 500);
    if (uye) await env.DB.prepare('UPDATE uyeler SET son_adres = ?1 WHERE id = ?2').bind(JSON.stringify({ teslimat: s.teslimat, fatura: s.fatura }), uye.id).run();
    ctx.waitUntil(odooyaGonder(env, no).catch(() => {}));
    return json({ no, anahtar, zaman: simdi, odeme: s.odeme, ara: hesap.ara, kargo: hesap.kargo, toplam: hesap.toplam,
      sonOdeme: s.odeme === 'havale' ? simdi + ODEME_GUN * 86400000 : null }, 201, h);
  } catch (e) {
    if (e instanceof Hata) return json({ hata: e.message, ...(e.ek || {}) }, e.durum, h);
    return json({ hata: 'Sipariş şu an alınamadı; lütfen 0555 104 40 40 numarasından bize ulaşın.' }, 500, h);
  }
}

function esit(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let f = 0; for (let i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return f === 0;
}
export async function siparisVer(istek, env, h, json) {
  const u = new URL(istek.url), no = u.searchParams.get('no') || '', k = u.searchParams.get('k') || '';
  const r = await env.DB.prepare('SELECT no, anahtar, zaman, durum, odeme, veri, ara, kargo, toplam, sozlesme FROM siparisler WHERE no = ?1').bind(no.slice(0, 20)).first();
  if (!r || !esit(r.anahtar, k)) return json({ hata: 'Sipariş bulunamadı.' }, 404, h);
  const so = JSON.parse(r.sozlesme || '{}');
  return json({ no: r.no, zaman: r.zaman, durum: r.durum, odeme: r.odeme, ara: r.ara, kargo: r.kargo, toplam: r.toplam,
    sonOdeme: r.odeme === 'havale' ? r.zaman + ODEME_GUN * 86400000 : null, sozlesme: { surum: so.surum, zaman: so.zaman }, ...JSON.parse(r.veri) }, 200, h);
}

/* ---------- Odoo: müşteri + taslak teklif + Yapılacak etkinliği ---------- */
async function odooyaGonder(env, no) {
  const r = await env.DB.prepare('SELECT * FROM siparisler WHERE no = ?1').bind(no).first();
  if (!r || r.odoo_id) return;
  try {
    const v = JSON.parse(r.veri);
    const uid = await rpc(env, 'common', 'authenticate', [env.ODOO_DB, env.ODOO_LOGIN, env.ODOO_KEY, {}]);
    if (!uid) throw new Error('Odoo girişi başarısız');
    const ek = (model, method, args, kw) => rpc(env, 'object', 'execute_kw', [env.ODOO_DB, uid, env.ODOO_KEY, model, method, args, kw || {}]);
    const tr = (await ek('res.country', 'search', [[['code', '=', 'TR']]], { limit: 1 }))[0] || false;
    const ilId = async ad => (ad ? (await ek('res.country.state', 'search', [[['country_id', '=', tr], ['name', '=', ad]]], { limit: 1 }))[0] || false : false);
    const adres = async a => ({ street: a.adres || false, city: a.ilce || false, state_id: await ilId(a.il), zip: a.posta || false, country_id: tr });
    const m = v.musteri, t = v.teslimat, f = v.fatura;
    const kayitNotu = `<p>istanbulhacumre.com sitesinden (${no})</p>`;

    /* müşteri: aynı e-postayla kayıtlı kişi varsa o kullanılır, kaydına dokunulmaz */
    let kisi = (await ek('res.partner', 'search', [[['email', '=ilike', m.eposta], ['parent_id', '=', false], ['is_company', '=', false]]], { limit: 1 }))[0];
    const yeniKisi = !kisi;
    if (!kisi) kisi = await ek('res.partner', 'create', [{ name: `${m.ad} ${m.soyad}`, email: m.eposta, mobile: m.tel, phone: m.tel, lang: 'tr_TR',
      comment: kayitNotu, ...(t.yontem === 'kargo' ? await adres(t) : { country_id: tr }),
      ...(f.tur === 'bireysel' && f.tckn && f.ayni ? { vat: f.tckn } : {}) }]);
    /* teslimat adresi */
    let teslim = kisi;
    if (t.yontem === 'kargo' && !yeniKisi)
      teslim = await ek('res.partner', 'create', [{ parent_id: kisi, type: 'delivery', name: `${m.ad} ${m.soyad}`, phone: m.tel, ...(await adres(t)) }]);
    /* fatura */
    let faturaId = kisi;
    if (f.tur === 'kurumsal') {
      faturaId = (await ek('res.partner', 'search', [[['vat', '=', f.vkn], ['is_company', '=', true]]], { limit: 1 }))[0];
      if (!faturaId) faturaId = await ek('res.partner', 'create', [{ name: f.unvan, is_company: true, vat: f.vkn, email: m.eposta, phone: m.tel,
        comment: `${kayitNotu}<p>Vergi dairesi: ${f.vd}${f.efatura ? ' · e-Fatura mükellefi' : ''}</p>`, ...(await adres(f)) }]);
    } else if (!(f.ayni && yeniKisi)) {
      faturaId = await ek('res.partner', 'create', [{ parent_id: kisi, type: 'invoice', name: f.ad, email: m.eposta, ...(f.tckn ? { vat: f.tckn } : {}), ...(await adres(f)) }]);
    }
    /* ürün satırları (şablon → varyant) */
    const varyant = await ek('product.product', 'search_read', [[['product_tmpl_id', 'in', v.kalemler.map(k => k.o)]]], { fields: ['id', 'product_tmpl_id'] });
    const vmap = new Map(varyant.map(x => [x.product_tmpl_id[0], x.id]));
    const satirlar = v.kalemler.map(k => {
      if (!vmap.get(k.o)) throw new Error('Odoo ürünü bulunamadı: ' + k.ad);
      return [0, 0, { product_id: vmap.get(k.o), product_uom_qty: k.n, price_unit: k.fiyat }];
    });
    if (r.kargo > 0) satirlar.push([0, 0, { product_id: ODOO_KARGO_URUN, name: 'Kargo', product_uom_qty: 1, price_unit: r.kargo, tax_id: [[6, 0, [ODOO_KDV_DAHIL]]] }]);
    const odemeYazi = r.odeme === 'kart' ? 'Kredi/banka kartı (Vakıf Katılım 3D Secure)' : `Havale/EFT — ${ODEME_GUN} gün içinde`;
    const so = JSON.parse(r.sozlesme || '{}');
    const not = [`Site siparişi ${no}`, `Ödeme: ${odemeYazi}`, `Teslimat: ${t.yontem === 'magaza' ? 'Mağazadan teslim' : 'Kargo'}`,
      f.tur === 'kurumsal' ? `Fatura: ${f.unvan}, ${f.vd} V.D. ${f.vkn}${f.efatura ? ', e-Fatura mükellefi' : ''}` : `Fatura: ${f.ad}${f.tckn ? ', TCKN ' + f.tckn : ''}`,
      `ÖBF ve MSS onayı: ${new Date(so.zaman || r.zaman).toISOString()} (metin sürümü ${so.surum || '?'})`,
      v.not ? `Müşteri notu: ${v.not}` : ''].filter(Boolean).map(x => `<p>${x.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c])}</p>`).join('');
    const soId = await ek('sale.order', 'create', [{ partner_id: kisi, partner_invoice_id: faturaId, partner_shipping_id: teslim,
      client_order_ref: no, origin: 'istanbulhacumre.com', note: not, order_line: satirlar,
      /* şirketin varsayılan teklif şablonu (İstanbul Promo: avans, imza, toptan notlar) site siparişine uygulanmaz */
      sale_order_template_id: false, require_signature: false, require_payment: false }]);
    const [kayit] = await ek('sale.order', 'read', [[soId], ['name', 'amount_total']]);
    try {
      const model = (await ek('ir.model', 'search', [[['model', '=', 'sale.order']]], { limit: 1 }))[0];
      /* "Yapılacak" türü: ad dile göre değiştiği için sistem kimliğiyle (mail.mail_activity_data_todo) bulunur */
      const tip = ((await ek('ir.model.data', 'search_read', [[['module', '=', 'mail'], ['name', '=', 'mail_activity_data_todo']]], { fields: ['res_id'], limit: 1 }))[0] || {}).res_id || false;
      await ek('mail.activity', 'create', [{ res_model_id: model, res_id: soId, activity_type_id: tip, user_id: uid,
        summary: `Site siparişi ${no}: ${r.odeme === 'kart' ? 'kart ödemesini kontrol et' : 'havale bekleniyor'}`,
        date_deadline: gunu(Date.now()).slice(0, 10) }]);
    } catch (e) { /* etkinlik açılamazsa teklif yine de durur */ }
    const fark = Math.abs((kayit.amount_total || 0) - r.toplam) >= 0.01 ? `Odoo toplamı ${kayit.amount_total}, site toplamı ${r.toplam}` : null;
    await env.DB.prepare('UPDATE siparisler SET odoo_id = ?1, odoo_ad = ?2, odoo_hata = ?3 WHERE no = ?4').bind(soId, kayit.name, fark, no).run();
  } catch (e) {
    await env.DB.prepare('UPDATE siparisler SET odoo_hata = ?1, odoo_deneme = odoo_deneme + 1 WHERE no = ?2').bind(String(e && e.message || e).slice(0, 300), no).run();
  }
}

/* zamanlanmış görev: Odoo'ya yazılamamış siparişleri yeniden dener */
export async function bekleyenleriGonder(env) {
  const r = await env.DB.prepare('SELECT no FROM siparisler WHERE odoo_id IS NULL AND odoo_deneme < 6 AND zaman < ?1 ORDER BY id LIMIT 5').bind(Date.now() - 120000).all();
  for (const x of r.results) await odooyaGonder(env, x.no);
}

export async function siparisDurumu(env) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS toplam, SUM(CASE WHEN odoo_id IS NULL THEN 1 ELSE 0 END) AS bekleyen, MAX(zaman) AS son FROM siparisler").first();
  const h = await env.DB.prepare('SELECT no, odoo_hata FROM siparisler WHERE odoo_hata IS NOT NULL ORDER BY id DESC LIMIT 3').all();
  return { toplam: r.toplam || 0, odooyaYazilmamis: r.bekleyen || 0, son: r.son || null, hatalar: h.results };
}
