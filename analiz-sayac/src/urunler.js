/* Canlı ürün listesi: Odoo'daki "İSTANBUL HAC UMRE" kategorisi (tools/odoo_urunler.py'nin canlı eşi).

   GET /urunler  → {guncelleme, eski, urunler: [{o, ad, kod, fiyat, kat, satis}]}
   Liste her 5 dakikada bir zamanlanmış görevle Odoo'dan tazelenir ve D1'de saklanır; istekler
   Odoo'yu beklemez. Odoo'ya ulaşılamazsa son alınan liste "eski: true" ile verilmeye devam eder
   ve hata /analiz'de görünür. tools/haric.json'daki ürünler (siteye çıkmaması istenenler) düşülür.

   Gizliler: ODOO_LOGIN, ODOO_KEY (wrangler secret). Ayarlar: ODOO_URL, ODOO_DB, ODOO_KATEGORI. */
import { basliklandir, kategori, ANA } from './katalog.js';

const HARIC_URL = 'https://raw.githubusercontent.com/istanbulpromo34-max/hacumre/main/tools/haric.json';
const ESKI_SAYILIR = 15 * 60 * 1000; // zamanlanmış görev aksarsa istek kendisi tazeler

export async function rpc(env, service, method, args) {
  const r = await fetch(env.ODOO_URL.replace(/\/$/, '') + '/jsonrpc', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'call', params: { service, method, args }, id: Date.now() }),
  });
  if (!r.ok) throw new Error('Odoo cevap vermedi (' + r.status + ')');
  const j = await r.json();
  if (j.error) throw new Error((j.error.data && j.error.data.message) || j.error.message || 'Odoo hatası');
  return j.result;
}

async function odoodanCek(env) {
  if (!env.ODOO_LOGIN || !env.ODOO_KEY) throw new Error('Odoo anahtarı kayıtlı değil');
  const uid = await rpc(env, 'common', 'authenticate', [env.ODOO_DB, env.ODOO_LOGIN, env.ODOO_KEY, {}]);
  if (!uid) throw new Error('Odoo girişi başarısız: kullanıcı adı veya API anahtarı hatalı');
  const ek = (model, method, args, kw) => rpc(env, 'object', 'execute_kw', [env.ODOO_DB, uid, env.ODOO_KEY, model, method, args, kw || {}]);
  const katAdi = env.ODOO_KATEGORI || ANA;
  const kats = await ek('product.category', 'search_read', [[['complete_name', 'ilike', katAdi]]], { fields: ['id'] });
  if (!kats.length) throw new Error(`Odoo'da '${katAdi}' kategorisi bulunamadı`);
  const liste = await ek('product.template', 'search_read', [[['categ_id', 'child_of', kats.map(k => k.id)]]],
    { fields: ['id', 'name', 'default_code', 'list_price', 'categ_id', 'sale_ok'], order: 'name asc', limit: 5000,
      /* Odoo ürün adını her dil için ayrı tutar; mağazada Türkçe ekranda düzenlenen ad tr_TR'dir.
         Bağlam verilmezse İngilizce kayıt (çoğu üründe eski ad) gelir. */
      context: { lang: env.ODOO_DIL || 'tr_TR' } });
  if (liste.length > 1500) throw new Error(`Beklenenden çok ürün geldi (${liste.length}); kategori süzgecini kontrol edin`);
  let haric = new Set();
  try {
    const h = await (await fetch(HARIC_URL, { cf: { cacheTtl: 300 } })).json();
    haric = new Set((h.urunler || []).map(u => u && u.odooId).filter(Boolean));
  } catch (e) { /* liste okunamazsa kimse düşülmez; site zaten kendi listesindekileri gösterir */ }
  return liste.filter(u => !haric.has(u.id)).map(u => {
    const ad = (u.name || '').trim();
    const alt = u.categ_id ? String(u.categ_id[1]).split(' / ').pop() : '';
    return {
      o: u.id, ad: basliklandir(ad), kod: (u.default_code || '').trim(),
      fiyat: Math.round((u.list_price || 0) * 100) / 100, kat: kategori(ad, alt), satis: !!u.sale_ok,
    };
  });
}

/* Odoo'dan çekip saklar; hata olursa son listeye dokunmadan hatayı yazar */
export async function urunleriTazele(env) {
  const simdi = Date.now();
  try {
    const urunler = await odoodanCek(env);
    await env.DB.prepare('INSERT INTO urun_onbellek (id, zaman, veri, hata, hata_zaman) VALUES (1, ?1, ?2, NULL, NULL) ' +
      'ON CONFLICT(id) DO UPDATE SET zaman = excluded.zaman, veri = excluded.veri, hata = NULL, hata_zaman = NULL')
      .bind(simdi, JSON.stringify(urunler)).run();
    return { zaman: simdi, veri: JSON.stringify(urunler), hata: null };
  } catch (e) {
    const hata = String(e && e.message || e).slice(0, 300);
    await env.DB.prepare('INSERT INTO urun_onbellek (id, zaman, veri, hata, hata_zaman) VALUES (1, 0, NULL, ?1, ?2) ' +
      'ON CONFLICT(id) DO UPDATE SET hata = excluded.hata, hata_zaman = excluded.hata_zaman').bind(hata, simdi).run();
    return null;
  }
}

export async function urunDurumu(env) {
  const s = await env.DB.prepare('SELECT zaman, hata, hata_zaman, json_array_length(veri) AS adet FROM urun_onbellek WHERE id = 1').first();
  return s ? { guncelleme: s.zaman || null, adet: s.adet || 0, hata: s.hata || null, hataZaman: s.hata_zaman || null } : null;
}

/* Sipariş tutarı için güncel liste (fiyatlar her zaman sunucudan; sitenin gönderdiğine güvenilmez) */
export async function guncelUrunler(env) {
  let s = await env.DB.prepare('SELECT zaman, veri FROM urun_onbellek WHERE id = 1').first();
  if (!s || !s.veri || Date.now() - s.zaman > ESKI_SAYILIR) {
    const yeni = await urunleriTazele(env);
    if (yeni) s = yeni;
  }
  return s && s.veri ? JSON.parse(s.veri) : null;
}

export async function urunlerVer(istek, env, ctx) {
  let s = await env.DB.prepare('SELECT zaman, veri FROM urun_onbellek WHERE id = 1').first();
  if (!s || !s.veri || Date.now() - s.zaman > ESKI_SAYILIR) {
    const yeni = await urunleriTazele(env);
    if (yeni) s = yeni;
  }
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' };
  if (!s || !s.veri) return new Response('{"hata":"Ürünler şu an alınamadı"}', { status: 503, headers: h });
  const eski = Date.now() - s.zaman > ESKI_SAYILIR;
  return new Response(`{"guncelleme":${s.zaman},"eski":${eski},"urunler":${s.veri}}`, { headers: h });
}
