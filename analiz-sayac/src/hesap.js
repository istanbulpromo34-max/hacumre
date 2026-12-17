/* Site üyeliği (istanbulhacumre.com/giris.html, hesabim.html, sifre-yenile.html).

   POST /hesap/kayit      {ad, soyad, tel, eposta, sifre, sozlesme:{kabul:true, surum}} → {oturum, uye}
   POST /hesap/giris      {eposta, sifre} → {oturum, uye}
   GET  /hesap/ben        (Authorization: Bearer <oturum>) → {uye, siparisler}
   POST /hesap/guncelle   {ad, soyad, tel, [eskiSifre, yeniSifre]}
   POST /hesap/cikis      oturumu kapatır
   POST /hesap/sil        {sifre} → üyelik ve oturumlar silinir; siparişler yasal süre boyunca üyeden bağımsız kalır
   POST /hesap/sifirla    {anahtar, sifre} → yeni şifre (bağlantı 24 saat geçerli, tek kullanımlık)
   POST /hesap/sifirlama-linki  (X-Sifre: panel şifresi) {eposta} → mağaza çalışanı için sıfırlama bağlantısı

   Şifre PBKDF2-SHA256 (100.000 tur, üyeye özel tuz) ile saklanır; oturum anahtarının yalnız SHA-256
   özeti tutulur. Çerez kullanılmaz: oturum tarayıcının yerel deposunda (hu_oturum) durur. */
const OTURUM_GUN = 30, SIFIRLAMA_SAAT = 24, TUR = 100000;
class Hata extends Error { constructor(m, d = 400) { super(m); this.durum = d; } }

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rastgele = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const ozet = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
async function sifreOzet(sifre, tuz) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sifre), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(tuz), iterations: TUR }, k, 256));
}
function esit(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let f = 0; for (let i = 0; i < a.length; i++) f |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return f === 0;
}
const yazi = (v, ad, en, enaz = 1) => {
  const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  if (s.length < enaz) throw new Hata(`${ad} eksik.`);
  if (s.length > en) throw new Hata(`${ad} çok uzun.`);
  return s;
};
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
function sifreDenetle(s) {
  if (typeof s !== 'string' || s.length < 8) throw new Hata('Şifre en az 8 karakter olmalı.');
  if (s.length > 128) throw new Hata('Şifre çok uzun.');
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s) || !/\d/.test(s)) throw new Hata('Şifrede en az bir harf ve bir rakam olmalı.');
  return s;
}
const uyeVer = u => ({ ad: u.ad, soyad: u.soyad, tel: u.tel, eposta: u.eposta, sonAdres: u.son_adres ? JSON.parse(u.son_adres) : null });

/* Authorization: Bearer → üye (yoksa null) */
export async function oturumUye(istek, env) {
  const m = /^Bearer ([a-f0-9]{64})$/.exec(istek.headers.get('Authorization') || '');
  if (!m) return null;
  const a = await ozet(m[1]);
  const r = await env.DB.prepare('SELECT u.*, o.anahtar AS oturum FROM oturumlar o JOIN uyeler u ON u.id = o.uye_id WHERE o.anahtar = ?1 AND o.son > ?2').bind(a, Date.now()).first();
  return r || null;
}
async function oturumAc(env, uyeId) {
  const t = rastgele(32), simdi = Date.now();
  await env.DB.prepare('INSERT INTO oturumlar (anahtar, uye_id, zaman, son) VALUES (?1, ?2, ?3, ?4)').bind(await ozet(t), uyeId, simdi, simdi + OTURUM_GUN * 86400000).run();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM oturumlar WHERE son < ?1').bind(simdi).run();
  return t;
}
/* deneme sınırı: adres + e-posta başına saatte 10 yanlış giriş */
async function sinir(env, anahtar, artir) {
  const k = 'h|' + anahtar + '|' + new Date().toISOString().slice(0, 13);
  if (artir) { await env.DB.prepare('INSERT INTO girisler (anahtar, sayi) VALUES (?1, 1) ON CONFLICT(anahtar) DO UPDATE SET sayi = sayi + 1').bind(k).run(); return; }
  const n = await env.DB.prepare('SELECT sayi FROM girisler WHERE anahtar = ?1').bind(k).first('sayi');
  if (n >= 10) throw new Hata('Çok sayıda hatalı deneme yapıldı. Lütfen bir saat sonra yeniden deneyin.', 429);
}

export async function hesapIstek(istek, env, yol, h, json, panelSifresi) {
  try {
    const g = istek.method === 'POST' ? await istek.json().catch(() => ({})) : {};
    const ip = istek.headers.get('CF-Connecting-IP') || '';
    const simdi = Date.now();

    if (yol === '/hesap/kayit' && istek.method === 'POST') {
      const s = g.sozlesme || {};
      if (s.kabul !== true) throw new Hata('Üyelik Sözleşmesi kabul edilmeli.');
      const ad = yazi(g.ad, 'Ad', 60), soyad = yazi(g.soyad, 'Soyad', 60), tel = telefon(g.tel), ep = eposta(g.eposta), sifre = sifreDenetle(g.sifre);
      await sinir(env, 'kayit|' + ip, false);
      if (await env.DB.prepare('SELECT id FROM uyeler WHERE eposta = ?1').bind(ep).first('id')) {
        await sinir(env, 'kayit|' + ip, true);
        throw new Hata('Bu e-posta adresiyle bir üyelik var. Giriş yapın ya da şifrenizi yenileyin.', 409);
      }
      const tuz = rastgele(16);
      const r = await env.DB.prepare('INSERT INTO uyeler (eposta, ad, soyad, tel, sifre, zaman, sozlesme) VALUES (?1,?2,?3,?4,?5,?6,?7)')
        .bind(ep, ad, soyad, tel, tuz + ':' + await sifreOzet(sifre, tuz), simdi, JSON.stringify({ surum: String(s.surum || '').slice(0, 40), zaman: simdi, ip })).run();
      const id = r.meta.last_row_id;
      return json({ oturum: await oturumAc(env, id), uye: { ad, soyad, tel, eposta: ep, sonAdres: null } }, 201, h);
    }

    if (yol === '/hesap/giris' && istek.method === 'POST') {
      const ep = eposta(g.eposta), sifre = typeof g.sifre === 'string' ? g.sifre.slice(0, 128) : '';
      await sinir(env, ip, false); await sinir(env, ep, false);
      const u = await env.DB.prepare('SELECT * FROM uyeler WHERE eposta = ?1').bind(ep).first();
      const [tuz, beklenen] = u ? u.sifre.split(':') : ['0000', 'x'];
      const dogru = esit(await sifreOzet(sifre, tuz), beklenen);
      if (!u || !dogru) { await sinir(env, ip, true); await sinir(env, ep, true); throw new Hata('E-posta adresi ya da şifre yanlış.', 401); }
      return json({ oturum: await oturumAc(env, u.id), uye: uyeVer(u) }, 200, h);
    }

    if (yol === '/hesap/sifirla' && istek.method === 'POST') {
      const a = typeof g.anahtar === 'string' && /^[a-f0-9]{64}$/.test(g.anahtar) ? await ozet(g.anahtar) : '';
      const sifre = sifreDenetle(g.sifre);
      const u = a && await env.DB.prepare('SELECT * FROM uyeler WHERE sifirlama = ?1 AND sifirlama_zaman > ?2').bind(a, simdi - SIFIRLAMA_SAAT * 3600000).first();
      if (!u) throw new Hata('Bağlantının süresi dolmuş ya da daha önce kullanılmış. Bizden yeni bir bağlantı isteyin.', 400);
      const tuz = rastgele(16);
      await env.DB.batch([
        env.DB.prepare('UPDATE uyeler SET sifre = ?1, sifirlama = NULL, sifirlama_zaman = NULL WHERE id = ?2').bind(tuz + ':' + await sifreOzet(sifre, tuz), u.id),
        env.DB.prepare('DELETE FROM oturumlar WHERE uye_id = ?1').bind(u.id),
      ]);
      return json({ oturum: await oturumAc(env, u.id), uye: uyeVer(u) }, 200, h);
    }

    if (yol === '/hesap/sifirlama-linki' && istek.method === 'POST') {
      if (!panelSifresi || !esit(istek.headers.get('X-Sifre') || '', panelSifresi)) throw new Hata('Şifre yanlış.', 401);
      const ep = eposta(g.eposta);
      const u = await env.DB.prepare('SELECT id, ad, soyad, tel FROM uyeler WHERE eposta = ?1').bind(ep).first();
      if (!u) throw new Hata('Bu e-postayla üye yok.', 404);
      const t = rastgele(32);
      await env.DB.prepare('UPDATE uyeler SET sifirlama = ?1, sifirlama_zaman = ?2 WHERE id = ?3').bind(await ozet(t), simdi, u.id).run();
      return json({ ad: u.ad + ' ' + u.soyad, tel: u.tel, link: 'https://istanbulhacumre.com/sifre-yenile.html#' + t, gecerlilik: SIFIRLAMA_SAAT + ' saat' }, 200, h);
    }

    /* buradan sonrası oturum ister */
    const u = await oturumUye(istek, env);
    if (!u) throw new Hata('Oturumunuz kapanmış. Lütfen yeniden giriş yapın.', 401);

    if (yol === '/hesap/ben' && istek.method === 'GET') {
      const s = await env.DB.prepare('SELECT no, anahtar, zaman, durum, odeme, toplam FROM siparisler WHERE uye_id = ?1 ORDER BY id DESC LIMIT 50').bind(u.id).all();
      return json({ uye: uyeVer(u), siparisler: s.results }, 200, h);
    }
    if (yol === '/hesap/cikis' && istek.method === 'POST') {
      await env.DB.prepare('DELETE FROM oturumlar WHERE anahtar = ?1').bind(u.oturum).run();
      return json({ tamam: true }, 200, h);
    }
    if (yol === '/hesap/guncelle' && istek.method === 'POST') {
      const ad = yazi(g.ad, 'Ad', 60), soyad = yazi(g.soyad, 'Soyad', 60), tel = telefon(g.tel);
      const islem = [env.DB.prepare('UPDATE uyeler SET ad = ?1, soyad = ?2, tel = ?3 WHERE id = ?4').bind(ad, soyad, tel, u.id)];
      if (g.yeniSifre) {
        const [tuz, beklenen] = u.sifre.split(':');
        if (!esit(await sifreOzet(String(g.eskiSifre || '').slice(0, 128), tuz), beklenen)) throw new Hata('Mevcut şifreniz yanlış.', 401);
        const yt = rastgele(16);
        islem.push(env.DB.prepare('UPDATE uyeler SET sifre = ?1 WHERE id = ?2').bind(yt + ':' + await sifreOzet(sifreDenetle(g.yeniSifre), yt), u.id));
        islem.push(env.DB.prepare('DELETE FROM oturumlar WHERE uye_id = ?1 AND anahtar != ?2').bind(u.id, u.oturum));
      }
      await env.DB.batch(islem);
      return json({ uye: { ...uyeVer(u), ad, soyad, tel } }, 200, h);
    }
    if (yol === '/hesap/sil' && istek.method === 'POST') {
      const [tuz, beklenen] = u.sifre.split(':');
      if (!esit(await sifreOzet(String(g.sifre || '').slice(0, 128), tuz), beklenen)) throw new Hata('Şifreniz yanlış.', 401);
      await env.DB.batch([
        env.DB.prepare('UPDATE siparisler SET uye_id = NULL WHERE uye_id = ?1').bind(u.id),
        env.DB.prepare('DELETE FROM oturumlar WHERE uye_id = ?1').bind(u.id),
        env.DB.prepare('DELETE FROM uyeler WHERE id = ?1').bind(u.id),
      ]);
      return json({ tamam: true }, 200, h);
    }
    throw new Hata('Bulunamadı.', 404);
  } catch (e) {
    if (e instanceof Hata) return json({ hata: e.message }, e.durum, h);
    return json({ hata: 'İşlem şu an yapılamadı; lütfen biraz sonra yeniden deneyin.' }, 500, h);
  }
}
