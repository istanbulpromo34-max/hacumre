/* İstanbul Hac Umre — ziyaretçi sayacı ve istanbulhacumre.com/analiz sayfasının verisi.
   Cloudflare Worker + D1 (kullanıcının Cloudflare hesabı, ücretsiz katman).

   POST /o      Siteden gelen olay (navigator.sendBeacon, düz metin JSON: {a, s, d}).
                Çerez yok, IP saklanmaz: ziyaretçi, her gün değişen gizli tuzla
                IP + tarayıcı bilgisinden üretilen kısa bir özetle tanınır. Bu yüzden
                aynı kişi farklı günlerde ayrı ziyaretçi sayılır.
   GET  /urunler  Odoo'dan canlı ürün listesi (ad, fiyat, satış durumu); bkz. urunler.js.
   POST/GET /siparis  Sitedeki sipariş adımları; bkz. siparis.js.
   /hesap/…     Site üyeliği (kayıt, giriş, Hesabım); bkz. hesap.js.
   GET  /ozet   /analiz sayfasının verisi. "X-Sifre" başlığı ANALIZ_SIFRE gizli
                değeriyle eşleşmeli; saatte 10 yanlış denemeden sonra o adres bekletilir.

   Geçmiş günler bir kez özetlenip "ozetler" tablosunda saklanır; bugün her istekte
   ham olaylardan hesaplanır. Böylece D1'in ücretsiz okuma sınırı aşılmaz. */

import { urunlerVer, urunleriTazele, urunDurumu } from './urunler.js';
import { siparisAl, siparisVer, bekleyenleriGonder, siparisDurumu } from './siparis.js';
import { hesapIstek } from './hesap.js';

const SITELER = ['https://istanbulhacumre.com', 'https://www.istanbulhacumre.com'];
/* /ozet'e yerel önizlemeden de bakılabilsin (şifre yine gerekir) */
const PANEL_KOKENLER = [...SITELER, 'http://127.0.0.1:8765'];
/* sipariş adımları: site + yerel önizleme (deneme) */
const SIPARIS_KOKENLER = [...SITELER, 'http://localhost:8790', 'http://127.0.0.1:8790'];

const SAYFALAR = new Set(['Ana sayfa', 'Ürünler', 'Tablolar', 'İletişim', 'Dijital tur', 'Sepet', 'Sipariş', 'Sipariş onayı']);
const NABIZ = 'Nabız';
const GORUNTULEME = 'Sayfa görüntülendi';
const OLAYLAR = new Set([
  GORUNTULEME,
  'Sepete eklendi', 'Sepet tutarı', "Sepet WhatsApp'tan gönderildi", "Ürün WhatsApp'tan soruldu",
  'Tablo incelendi', "Tablo WhatsApp'tan soruldu",
  'Tanıtım filmi başladı', 'Tanıtım filmi sonuna kadar izlendi',
  'Mekke 1880 videosu başladı', 'Mekke 1880 videosu sonuna kadar izlendi',
  'Canlı yayın açıldı', 'Dijital turda geçen süre',
  "Tur ihtiyaç listesi WhatsApp'tan gönderildi", "WhatsApp'a tıklandı",
  'Siparişe geçildi', 'Sipariş adımı', 'Sipariş verildi',
]);
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime/i;
const OZET_SURUM = 2;
const SEPET_GONDER = "Sepet WhatsApp'tan gönderildi";
const SEPET_OLAYLARI = new Set(['Sepete eklendi', 'Sepet tutarı', SEPET_GONDER]);
const CIHAZLAR = new Set(['Telefon', 'Tablet', 'Bilgisayar']);
/* Tarayıcı bildirmezse cihaz türü tarayıcı bilgisinden tahmin edilir */
function cihazBul(ua) {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'Tablet';
  if (/Mobi|iPhone|iPod|Android|Windows Phone/i.test(ua)) return 'Telefon';
  return 'Bilgisayar';
}
const AKTIF_MS = 2 * 60 * 1000;

const gunu = ms => new Date(ms + 3 * 3600 * 1000).toISOString().slice(0, 10); // İstanbul (UTC+3)
const kirp = (v, n) => (typeof v === 'string' ? v.slice(0, n) : v == null ? null : String(v).slice(0, n));

async function ozetle(metin) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin));
  return [...new Uint8Array(b)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
}
function esit(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let f = 0; for (let i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return f === 0;
}
function cors(istek, izinli) {
  const k = istek.headers.get('Origin');
  const h = { 'Vary': 'Origin' };
  if (k && izinli.includes(k)) {
    h['Access-Control-Allow-Origin'] = k;
    h['Access-Control-Allow-Headers'] = 'X-Sifre, Content-Type, Authorization';
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}
const json = (veri, durum, h) => new Response(JSON.stringify(veri), {
  status: durum, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h },
});

/* ---------- olay kaydı ---------- */
async function olayKaydet(istek, env) {
  const kok = istek.headers.get('Origin') || '';
  const gonderen = istek.headers.get('Referer') || '';
  if (!SITELER.includes(kok) && !SITELER.some(s => gonderen.startsWith(s + '/'))) return new Response(null, { status: 204 });
  const ua = istek.headers.get('User-Agent') || '';
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let g; try { g = JSON.parse((await istek.text()).slice(0, 2000)); } catch (e) { return new Response(null, { status: 400 }); }
  const ad = kirp(g.a, 60), sayfa = SAYFALAR.has(g.s) ? g.s : null, deger = kirp(g.d, 120);
  const cf = istek.cf || {};
  const sehir = kirp(cf.city, 60), ulke = kirp(cf.country, 2);
  const cihaz = CIHAZLAR.has(g.c) ? g.c : cihazBul(ua);
  const t = Number(g.t), tutar = SEPET_OLAYLARI.has(ad) && Number.isFinite(t) && t > 0 && t < 1e7 ? Math.round(t) : null;
  const detay = SEPET_OLAYLARI.has(ad) ? kirp(g.x, 500) : null;
  if (ad !== NABIZ && !OLAYLAR.has(ad)) return new Response(null, { status: 204 });

  const simdi = Date.now(), gun = gunu(simdi);
  const ip = istek.headers.get('CF-Connecting-IP') || '';
  const ziyaretci = await ozetle(env.TUZ + '|' + gun + '|' + ip + '|' + ua);
  const ifadeler = [
    env.DB.prepare('INSERT INTO aktif (ziyaretci, zaman, sayfa) VALUES (?1, ?2, ?3) ON CONFLICT(ziyaretci) DO UPDATE SET zaman = excluded.zaman, sayfa = excluded.sayfa')
      .bind(ziyaretci, simdi, sayfa),
  ];
  if (ad !== NABIZ) {
    ifadeler.push(env.DB.prepare('INSERT INTO olaylar (zaman, gun, ziyaretci, ad, sayfa, deger, sehir, ulke, cihaz, tutar, detay) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)')
      .bind(simdi, gun, ziyaretci, ad, sayfa, deger, sehir, ulke, cihaz, tutar, detay));
  }
  await env.DB.batch(ifadeler);
  return new Response(null, { status: 204 });
}

/* ---------- özet ---------- */
function bosOzet() {
  return { ziyaretci: 0, goruntuleme: 0, sayfalar: {}, olay: {}, deger: {}, kisiDeger: {}, sepetBirakan: 0,
    sehirler: {}, ulkeler: {}, cihazlar: {}, gonderilenTutar: 0, gonderilenSepet: 0, enYuksekGonderilen: null, enYuksekOlusturulan: null };
}
function topla(a, b) { // b'yi a'nın üstüne ekler (iç içe sayılar)
  for (const [k, v] of Object.entries(b)) {
    if (k.startsWith('enYuksek')) { if (v && (!a[k] || v.tutar > a[k].tutar)) a[k] = v; continue; }
    if (typeof v === 'number') a[k] = (a[k] || 0) + v;
    else if (v && typeof v === 'object') topla(a[k] || (a[k] = {}), v);
  }
  return a;
}
/* Tek günün ham olaylarından özet. "kişi" sayıları o günün ziyaretçi özetine göre tekildir. */
function gunOzeti(satirlar) {
  const o = bosOzet();
  const herkes = new Set(), sayfaKisi = {}, olayKisi = {}, kisiDeger = {};
  const ekleyen = new Set(), gonderen = new Set(), yer = {};
  const sepetKaydi = x => ({ tutar: x.tutar, detay: x.detay, zaman: x.zaman, sehir: x.sehir, ulke: x.ulke, cihaz: x.cihaz });
  for (const x of satirlar) {
    const { ziyaretci: z, ad, sayfa, deger } = x;
    herkes.add(z);
    if (!yer[z] && (x.ulke || x.cihaz)) yer[z] = x;
    if (x.tutar && SEPET_OLAYLARI.has(ad)) {
      if (!o.enYuksekOlusturulan || x.tutar > o.enYuksekOlusturulan.tutar) o.enYuksekOlusturulan = sepetKaydi(x);
      if (ad === SEPET_GONDER) {
        o.gonderilenTutar += x.tutar; o.gonderilenSepet++;
        if (!o.enYuksekGonderilen || x.tutar > o.enYuksekGonderilen.tutar) o.enYuksekGonderilen = sepetKaydi(x);
      }
    }
    if (ad === GORUNTULEME) {
      o.goruntuleme++;
      const s = sayfa || 'Diğer';
      (o.sayfalar[s] || (o.sayfalar[s] = { goruntuleme: 0, ziyaretci: 0 })).goruntuleme++;
      (sayfaKisi[s] || (sayfaKisi[s] = new Set())).add(z);
      continue;
    }
    (o.olay[ad] || (o.olay[ad] = { kez: 0, kisi: 0 })).kez++;
    (olayKisi[ad] || (olayKisi[ad] = new Set())).add(z);
    if (deger) {
      const d = o.deger[ad] || (o.deger[ad] = {});
      d[deger] = (d[deger] || 0) + 1;
      const kd = kisiDeger[ad] || (kisiDeger[ad] = {});
      (kd[deger] || (kd[deger] = new Set())).add(z);
    }
    if (ad === 'Sepete eklendi') ekleyen.add(z);
    if (ad === "Sepet WhatsApp'tan gönderildi") gonderen.add(z);
  }
  o.ziyaretci = herkes.size;
  for (const [s, k] of Object.entries(sayfaKisi)) o.sayfalar[s].ziyaretci = k.size;
  for (const [a, k] of Object.entries(olayKisi)) o.olay[a].kisi = k.size;
  for (const [a, m] of Object.entries(kisiDeger)) {
    o.kisiDeger[a] = {}; for (const [d, k] of Object.entries(m)) o.kisiDeger[a][d] = k.size;
  }
  for (const z of ekleyen) if (!gonderen.has(z)) o.sepetBirakan++;
  for (const x of Object.values(yer)) {
    const ulke = x.ulke || '??', sehir = x.sehir ? x.sehir + (x.ulke && x.ulke !== 'TR' ? ', ' + x.ulke : '') : 'Bilinmiyor';
    o.ulkeler[ulke] = (o.ulkeler[ulke] || 0) + 1;
    o.sehirler[sehir] = (o.sehirler[sehir] || 0) + 1;
    if (x.cihaz) o.cihazlar[x.cihaz] = (o.cihazlar[x.cihaz] || 0) + 1;
  }
  return o;
}
function gunler(bas, son) { // bas..son dahil, 'YYYY-MM-DD'
  const l = []; let t = Date.parse(bas + 'T00:00:00Z'); const s = Date.parse(son + 'T00:00:00Z');
  for (; t <= s; t += 86400000) l.push(new Date(t).toISOString().slice(0, 10));
  return l;
}

async function ozetVer(istek, env) {
  const h = cors(istek, PANEL_KOKENLER);
  const ip = istek.headers.get('CF-Connecting-IP') || '';
  const saat = new Date().toISOString().slice(0, 13);
  const anahtar = (await ozetle('giris|' + ip)) + '|' + saat;
  const deneme = await env.DB.prepare('SELECT sayi FROM girisler WHERE anahtar = ?1').bind(anahtar).first('sayi');
  if (deneme >= 10) return json({ hata: 'Çok fazla yanlış deneme. Bir saat sonra yeniden deneyin.' }, 429, h);
  if (!env.ANALIZ_SIFRE || !esit(istek.headers.get('X-Sifre') || '', env.ANALIZ_SIFRE)) {
    await env.DB.prepare('INSERT INTO girisler (anahtar, sayi) VALUES (?1, 1) ON CONFLICT(anahtar) DO UPDATE SET sayi = sayi + 1').bind(anahtar).run();
    return json({ hata: 'Şifre yanlış.' }, 401, h);
  }

  const simdi = Date.now(), bugun = gunu(simdi);
  const aralik = new URL(istek.url).searchParams.get('aralik') || 'bugun';
  let bas = bugun, son = bugun;
  if (aralik === 'dun') { bas = son = gunu(simdi - 86400000); }
  else if (aralik === '7') bas = gunu(simdi - 6 * 86400000);
  else if (aralik === '30') bas = gunu(simdi - 29 * 86400000);
  else if (aralik === 'tum') bas = (await env.DB.prepare('SELECT MIN(gun) AS g FROM olaylar').first('g')) || bugun;
  const liste = gunler(bas, son);
  const gecmis = liste.filter(g => g < bugun);

  /* geçmiş günlerin özetleri: saklı olanlar okunur, eksikler bir kez hesaplanıp saklanır */
  const sakli = {};
  if (gecmis.length) {
    const r = await env.DB.prepare('SELECT gun, surum, veri FROM ozetler WHERE gun >= ?1 AND gun <= ?2').bind(gecmis[0], gecmis[gecmis.length - 1]).all();
    for (const x of r.results) if (x.surum === OZET_SURUM) sakli[x.gun] = JSON.parse(x.veri);
    const eksik = gecmis.filter(g => !sakli[g]);
    if (eksik.length) {
      const ham = await env.DB.prepare('SELECT gun, zaman, ziyaretci, ad, sayfa, deger, sehir, ulke, cihaz, tutar, detay FROM olaylar WHERE gun >= ?1 AND gun <= ?2')
        .bind(eksik[0], eksik[eksik.length - 1]).all();
      const gruplu = {}; for (const x of ham.results) (gruplu[x.gun] || (gruplu[x.gun] = [])).push(x);
      const yaz = [];
      for (const g of eksik) {
        sakli[g] = gunOzeti(gruplu[g] || []);
        yaz.push(env.DB.prepare('INSERT OR REPLACE INTO ozetler (gun, surum, veri) VALUES (?1, ?2, ?3)').bind(g, OZET_SURUM, JSON.stringify(sakli[g])));
      }
      if (yaz.length) await env.DB.batch(yaz);
    }
  }
  if (liste.includes(bugun)) {
    const r = await env.DB.prepare('SELECT zaman, ziyaretci, ad, sayfa, deger, sehir, ulke, cihaz, tutar, detay FROM olaylar WHERE gun = ?1').bind(bugun).all();
    sakli[bugun] = gunOzeti(r.results);
  }

  const toplam = bosOzet();
  const gunluk = [];
  for (const g of liste) { const o = sakli[g] || bosOzet(); topla(toplam, o); gunluk.push({ gun: g, ziyaretci: o.ziyaretci, goruntuleme: o.goruntuleme }); }

  const [aktif, akis] = await env.DB.batch([
    env.DB.prepare('SELECT sayfa, COUNT(*) AS n FROM aktif WHERE zaman > ?1 GROUP BY sayfa').bind(simdi - AKTIF_MS),
    env.DB.prepare('SELECT zaman, ad, sayfa, deger, sehir, ulke, cihaz, tutar FROM olaylar WHERE ad != ?1 ORDER BY id DESC LIMIT 25').bind('Sepet tutarı'),
  ]);
  const simdiSayfa = {}; let simdiToplam = 0;
  for (const x of aktif.results) { simdiSayfa[x.sayfa || 'Diğer'] = x.n; simdiToplam += x.n; }
  /* eski kayıtları ara sıra temizle */
  if (Math.random() < 0.05) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM aktif WHERE zaman < ?1').bind(simdi - 86400000),
      env.DB.prepare('DELETE FROM girisler WHERE anahtar NOT LIKE ?1').bind('%|' + saat),
    ]);
  }
  const urun = await urunDurumu(env);
  let siparis = null; try { siparis = await siparisDurumu(env); } catch (e) { /* tablo henüz yoksa */ }
  return json({ aralik, bas, son, bugun, simdi: { toplam: simdiToplam, sayfalar: simdiSayfa }, ozet: toplam, gunluk, akis: akis.results, urun, siparis }, 200, h);
}

export default {
  async fetch(istek, env, ctx) {
    const yol = new URL(istek.url).pathname;
    const siparisYolu = yol === '/siparis' || yol.startsWith('/hesap/');
    if (istek.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(istek, siparisYolu ? SIPARIS_KOKENLER : PANEL_KOKENLER) });
    try {
      if (yol === '/o' && istek.method === 'POST') return await olayKaydet(istek, env);
      if (yol === '/ozet' && istek.method === 'GET') return await ozetVer(istek, env);
      if (yol === '/urunler' && istek.method === 'GET') return await urunlerVer(istek, env, ctx);
      if (siparisYolu) {
        const h = cors(istek, SIPARIS_KOKENLER);
        if (!h['Access-Control-Allow-Origin']) return json({ hata: 'İzin yok.' }, 403, h);
        if (yol.startsWith('/hesap/')) return await hesapIstek(istek, env, yol, h, json, env.ANALIZ_SIFRE);
        if (istek.method === 'POST') return await siparisAl(istek, env, ctx, h, json);
        if (istek.method === 'GET') return await siparisVer(istek, env, h, json);
      }
    } catch (e) {
      return json({ hata: 'Sunucu hatası' }, 500, cors(istek, PANEL_KOKENLER));
    }
    return new Response('İstanbul Hac Umre sayacı', { status: 404 });
  },
  /* her dakika ürünleri Odoo'dan tazele (wrangler.toml → triggers); Odoo'ya yazılamamış siparişler
     ise 5 dakikada bir yeniden denenir (6 deneme hakkı yaklaşık yarım saate yayılsın diye) */
  async scheduled(olay, env, ctx) {
    ctx.waitUntil(urunleriTazele(env));
    if (new Date(olay.scheduledTime || Date.now()).getUTCMinutes() % 5 === 0)
      ctx.waitUntil(bekleyenleriGonder(env).catch(() => {}));
  },
};
