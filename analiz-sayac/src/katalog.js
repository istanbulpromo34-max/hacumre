/* tools/kategori.py'nin JavaScript karşılığı: Odoo'daki ürün adını sitedeki yazıma çevirir
   (basliklandir) ve ürünü sekiz başlıktan birine yerleştirir (kategori). İki dosya birlikte
   değiştirilmeli; kural SIRASI önemlidir, üstteki kural önce bakar. */

export const ANA = 'İSTANBUL HAC UMRE';
const KIYAFET = 'İhram ve Umre Kıyafetleri';
const KITAP = "Kur'an-ı Kerim, Kitap ve Rahle";
const TESBIH = 'Tespih ve Zikirmatik';
const YOLCULUK = 'Terlik, Mest ve Yolculuk';
const KOKU = 'Koku, Kolonya ve Esans';
const HEDIYE = 'Hediyelik ve Dekoratif';
const SECCADE = 'Seccade ve Namaz Örtüsü';
const YIYECEK = 'Hurma, Zemzem ve İkramlık';

const ALT_KURAL = [
  [KITAP, ['kuran', 'yayin', 'kitap', 'mushaf', 'rahle']],
  [YIYECEK, ['hurma', 'zemzem', 'kuruyemis', 'ikram', 'gida', 'lezzet']],
  [KIYAFET, ['giyim', 'ihram', 'ferace', 'esarp', 'kiyafet', 'tesettur']],
  [YOLCULUK, ['terlik', 'ayakkab', 'mest', 'bakim', 'hijyen', 'seyahat', 'ekipman']],
  [SECCADE, ['seccade', 'namazlik', 'ortu']],
  [TESBIH, ['tesbih', 'zikir']],
  [KOKU, ['koku', 'esans', 'parfum', 'kolonya']],
];

const AD_KURAL = [
  [HEDIYE, ['zemzem takimi', 'surahi', 'saat', 'biblo', 'maket', 'dunya', 'cerceve',
    'sadaka', 'anahtarlik', 'bileklik', 'kalemlik', 'muska', 'promosyon',
    'hediyelik', 'stant', 'sarkacli',
    'termos', 'bardak', 'bellek', 'kablo', 'sarj', 'sarz', 'ayna']],
  [YIYECEK, ['hurma', 'zemzem', 'acve', 'safavi', 'sugay', 'mebrum', 'hudri', 'sukkari',
    'biskuvi', 'lokum', 'cikolata', 'kahve', 'helva', 'tahin',
    'kuruyemis', 'recel', 'fistik', 'kurabiye']],
  [SECCADE, ['seccade', 'namazlik', 'sonil', 'medine hali', 'ipek hali', 'halisi']],
  [TESBIH, ['tesbih', 'tespih', 'zikirmatik', 'kuka', 'kehribar', 'misbaha']],
  [KITAP, ['kuran', 'enam', 'hatim', 'ilmihal', 'siyer', 'kitap', 'mushaf', 'rahle',
    'hadis', 'risale', 'tecvid', 'elifba', 'hareke', 'peygamber', 'hazret',
    'padisah', 'silsilename', 'ruhussalat', 'hazineleri', 'haremeyn', 'ashab',
    'dualar', 'ibadetler', 'ahlak', 'rehberi', 'konusma', 'mukerreme']],
  [YOLCULUK, ['sabun', 'misvak', 'macun', 'sevak', 'sampuan', 'mendil', 'krem',
    'hacamat', 'ayna', 'surme', 'kerata', 'dis', 'tirnak', 'makas', 'tarak']],
  [YOLCULUK, ['terlik', 'terlig', 'mest', 'patik', 'patig', 'ayakkabi', 'corap', 'corab']],
  [KIYAFET, ['ihram', 'kemer', 'ferace', 'elbise', 'etek', 'gomlek', 'shirt', 'pantolon',
    'salvar', 'tunik', 'bluz', 'kaftan', 'cubbe', 'sal', 'esarp', 'basortu',
    'yazma', 'takke', 'sarik', 'bone', 'tesettur', 'abaya', 'atlet', 'hirka',
    'yelek', 'entari', 'bornoz', 'kiyafet', 'giyim', 'muslin', 'keten',
    'sapka', 'tulum']],
  [KOKU, ['kolonya', 'kolanya', 'esans', 'parfum', 'koku', 'difuser', 'difusor',
    'buhurdanlik', 'oil', 'aksa', 'silindir', 'hatira']],
  [YOLCULUK, ['cuzdan', 'boyunluk', 'canta', 'valiz', 'pusula', 'matara', 'kilit',
    'yastik', 'maske', 'sirt', 'poset']],
  [HEDIYE, []],
];

const TR = [['ı', 'i'], ['İ', 'i'], ['I', 'i'], ['ş', 's'], ['Ş', 's'], ['ğ', 'g'], ['Ğ', 'g'],
  ['ü', 'u'], ['Ü', 'u'], ['ö', 'o'], ['Ö', 'o'], ['ç', 'c'], ['Ç', 'c']];
export function sadelestir(s) {
  s = s || '';
  for (const [a, b] of TR) s = s.split(a).join(b);
  return s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

function eslestir(metin, kurallar) {
  const kelimeler = new Set(metin.match(/[a-z0-9]+/g) || []);
  for (const [baslik, anahtarlar] of kurallar) {
    if (!anahtarlar.length) return baslik;
    for (const a of anahtarlar) if (kelimeler.has(a) || (a.length >= 4 && metin.includes(a))) return baslik;
  }
  return null;
}

export function kategori(ad, altkat = '') {
  const adli = sadelestir(ad);
  const kelimeler = new Set(adli.match(/[a-z0-9']+/g) || []);
  for (const [baslik, anahtarlar] of AD_KURAL) {
    if (!anahtarlar.length) break;
    for (const a of anahtarlar) if (kelimeler.has(a) || (a.length >= 4 && adli.includes(a))) return baslik;
  }
  const alt = sadelestir(altkat);
  if (alt && alt !== sadelestir(ANA)) {
    const bulunan = eslestir(alt, ALT_KURAL);
    if (bulunan) return bulunan;
  }
  return HEDIYE;
}

const BIRIM = new Set(['ML', 'CC', 'GR', 'KG', 'LT', 'MT', 'CM', 'MM', 'TL', 'DNC', 'XL', 'XXL', '3D', 'USB', 'LED', 'CD']);
const trKucuk = s => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
const trBuyuk = s => s.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
const harf = c => /\p{L}/u.test(c || '');

/* Tamamı büyük harfle girilmiş ürün adlarını Türkçe yazımına çevirir */
export function basliklandir(ad) {
  ad = (ad || '').trim().replace(/\s+/g, ' ');
  const cikti = [];
  for (const kelime of ad.split(' ')) {
    if (![...kelime].some(harf) || kelime !== trBuyuk(kelime)) { cikti.push(kelime); continue; }
    const yeni = [];
    for (const p of kelime.split(/([-./])/)) {
      const ilk = [...p][0];
      if (!p || !harf(ilk)) yeni.push(p);
      else if (BIRIM.has(trBuyuk(p))) yeni.push(trBuyuk(p));
      else if ([...p].length === 1 && yeni.length && yeni[yeni.length - 1] === '-') yeni.push(trKucuk(p));
      else yeni.push(trBuyuk(ilk) + trKucuk(p.slice(ilk.length)));
    }
    cikti.push(yeni.join(''));
  }
  return tespih(cikti.join(' '));
}

/* TDK yazımı: boncuk dizisi "tespih"tir; Odoo'daki kayıt değişmez, yalnız sitedeki ad */
function tespih(s) {
  return (s || '').replace(/Tesbih/g, 'Tespih').replace(/TESBİH/g, 'TESPİH').replace(/tesbih/g, 'tespih');
}
