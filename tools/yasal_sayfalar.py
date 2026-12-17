#!/usr/bin/env python3
"""istanbulhacumre.com yasal sayfaları (sanal POS incelemesi ve e-ticaret mevzuatı için).

Çalıştırma:  python3 tools/yasal_sayfalar.py
Çıktı:       docs/<sayfa>.html (8 sayfa) ve docs/sitemap.xml'e bu sayfalar.

Bilgi değişince (e-posta, KEP, kargo firması, ücretler) yalnız aşağıdaki SATICI ve TESLIMAT
sözlüklerini düzeltip betiği yeniden çalıştırın. Boş bırakılan isteğe bağlı bilgi (KEP, kargo
firması) sayfada hiç görünmez ya da genel ifadeyle yazılır. Aynı bilgiler sitenin alt bilgisinde
(docs/site.js, YASAL nesnesi) ve İletişim sayfasındaki "Şirket bilgileri" kutusunda da yazılı;
orada da güncelleyin.

Metinler Odoo mağazası için hazırlanan sözleşmelerden (odoo-magaza/kaynak/views/sozlesme.xml,
yasal.xml) bu sitenin sipariş akışına (sepet -> WhatsApp -> sipariş özeti -> ödeme) uyarlandı.
Dayanaklar: 6502 sayılı Kanun ve Mesafeli Sözleşmeler Yönetmeliği (1.1.2026 değişikliği dahil),
6563 sayılı Kanun ve Elektronik Ticarette Hizmet Sağlayıcı ve Aracı Hizmet Sağlayıcılar Hakkında
Yönetmelik (md. 5 künye, md. 7 işlem rehberi), 6698 sayılı KVKK md. 10 ve Aydınlatma Tebliği,
KVKK Çerez Uygulamaları Rehberi. Kaynak listesi: odoo-magaza/YASAL-KAYNAKLAR.md.
Hukuki danışmanlık yerine geçmez.
"""
import html
import pathlib
import re

KOK = pathlib.Path(__file__).resolve().parent.parent / "docs"
GUNCELLEME = "17 Aralık 2026"
# Vakıf Katılım sanal POS tanımlanınca True yapın ve betiği yeniden çalıştırın (docs/siparis.js ODEME_AYAR.kartAktif
# ve Worker KART_AKTIF ile birlikte). False iken metinler kartla ödemenin henüz açılmadığını söyler.
KART_AKTIF = False
# Yurt dışındaki hizmet sağlayıcılarla KVKK standart sözleşmeleri imzalanıp Kurum'a bildirilince True yapın.
STANDART_SOZLESME = False

SATICI = {
    "UNVAN": "İSTANBUL HURMA HAC UMRE MALZEMELERİ SAN. VE TİC. A.Ş.",
    "MARKA": "İstanbul Hac Umre Hediyelik",
    "ADRES": "Atatürk Mah. Cevherağa Cami Sk. Elif İş Merkezi No: 10-A, Ümraniye / İstanbul",
    "MAGAZA_ADRES": "Atatürk Mah. Cevherağa Cami Sk. Elif İş Merkezi No: 10-A, Ümraniye / İstanbul",
    "TELEFON": "0555 104 40 40",
    "EPOSTA": "bilgi@istanbulhacumre.com",
    "KEP": "",  # şirketin KEP adresi alınınca yazın (künyede zorunlu)
    "MERSIS": "0481147992100001",
    "SICIL": "İstanbul Ticaret Sicili Müdürlüğü, 1145054",
    "VD": "Ümraniye",
    "VKN": "4811479921",
    "SITE": "istanbulhacumre.com",
    "BANKA": "Vakıf Katılım",
    "IBAN": "TR44 0021 0000 0015 7829 7000 01",
}
TESLIMAT = {
    "HAZIRLIK": "3",          # ödeme onaylandıktan sonra kargoya verme (iş günü)
    "ODEME_SURESI": "3",      # Havale/EFT'de ödeme süresi (gün)
    "KARGO_UCRET": "299 ₺",
    "UCRETSIZ_SINIR": "10.000 ₺",
    "KARGO_FIRMASI": "",      # anlaşma yapılınca firmanın adı (ör. "Yurtiçi Kargo")
    "IADE_KARGO": "",         # iade için anlaşmalı taşıyıcı (1.1.2026'dan beri ön bilgilendirmede zorunlu)
}

SAYFALAR = [
    ("islem-rehberi", "İşlem Rehberi"),
    ("on-bilgilendirme-formu", "Ön Bilgilendirme Formu"),
    ("mesafeli-satis-sozlesmesi", "Mesafeli Satış Sözleşmesi"),
    ("teslimat-ve-odeme", "Teslimat ve Ödeme"),
    ("iade-ve-cayma", "İade ve Cayma Hakkı"),
    ("gizlilik-ve-guvenlik", "Gizlilik ve Güvenli Ödeme"),
    ("kvkk-aydinlatma-metni", "KVKK Aydınlatma Metni"),
    ("cerez-politikasi", "Çerez Politikası"),
    ("uyelik-sozlesmesi", "Üyelik Sözleşmesi"),
]
ACIKLAMA = {
    "islem-rehberi": "Sipariş adımları, hatalı bilginin düzeltilmesi, sözleşmenin saklanması ve şikâyet yolları.",
    "on-bilgilendirme-formu": "Mesafeli satışta sipariş öncesi ön bilgilendirme formu: satıcı, ürün, ödeme, teslimat ve cayma hakkı.",
    "mesafeli-satis-sozlesmesi": "İstanbul Hac Umre Hediyelik mesafeli satış sözleşmesi.",
    "teslimat-ve-odeme": "Kargo ücreti, teslim süresi, mağazadan teslim ve ödeme yöntemleri.",
    "iade-ve-cayma": "14 günlük cayma hakkı, iade adımları, istisnalar ve cayma formu.",
    "gizlilik-ve-guvenlik": "Güvenli ödeme (3D Secure), kart bilgilerinin korunması ve site güvenliği.",
    "kvkk-aydinlatma-metni": "6698 sayılı KVKK kapsamında kişisel verilerin işlenmesine ilişkin aydınlatma metni.",
    "cerez-politikasi": "Sitede kullanılan çerezler ve benzeri teknolojiler.",
    "uyelik-sozlesmesi": "İstanbul Hac Umre Hediyelik site üyeliği koşulları.",
}


def k(ad):
    """Satıcı ya da teslimat bilgisi (HTML'e kaçışlı)."""
    d = SATICI.get(ad, TESLIMAT.get(ad, ""))
    return html.escape(d)


def kargo_firmasi():
    return k("KARGO_FIRMASI") or "anlaşmalı kargo firması"


def iade_kargosu():
    return k("IADE_KARGO") or "Satıcı'nın anlaşmalı kargo firması (firma adı ve varsa iade kodu, cayma bildiriminize verilen yanıtta yazılır)"


def kep_ek(on=", KEP: "):
    return (on + k("KEP")) if k("KEP") else ""


# ---------------------------------------------------------------------------------------------
# Ortak parçalar
# ---------------------------------------------------------------------------------------------
def satici_tablosu():
    satirlar = [
        ("Unvan", k("UNVAN")),
        ("Marka", k("MARKA")),
        ("Merkez adresi", k("ADRES")),
        ("Telefon / WhatsApp", f'<a href="tel:+905551044040">{k("TELEFON")}</a>'),
        ("E-posta", f'<a href="mailto:{k("EPOSTA")}">{k("EPOSTA")}</a>'),
    ]
    if k("KEP"):
        satirlar.append(("KEP adresi", k("KEP")))
    satirlar += [
        ("MERSİS no", k("MERSIS")),
        ("Ticaret sicil", k("SICIL")),
        ("Vergi dairesi / no", f'{k("VD")} / {k("VKN")}'),
        ("İnternet sitesi", k("SITE")),
    ]
    return '<table class="kunye">' + "".join(f"<tr><th>{a}</th><td>{b}</td></tr>" for a, b in satirlar) + "</table>"


def kargo_cumlesi():
    return (f'Kargo ücreti {k("KARGO_UCRET")}\'dir (KDV dahil); {k("UCRETSIZ_SINIR")} ve üzeri siparişlerde kargo '
            f'ücretsizdir. Siparişinizi Ümraniye\'deki mağazamızdan teslim almak isterseniz kargo ücreti alınmaz.')


if KART_AKTIF:
    KART_MADDESI = f"""
 <li><b>Kredi kartı / banka kartı:</b> Ödeme, {k("BANKA")} sanal POS altyapısının 3D Secure doğrulamalı güvenli
  ödeme sayfasında alınır. Kart bilgileriniz yalnız bankanın sayfasına girilir; Satıcı'ya iletilmez ve Satıcı
  tarafından saklanmaz. Visa, Mastercard ve Troy logolu kartlar kabul edilir; taksit seçenekleri varsa ödeme
  sayfasında gösterilir. Ödeme onaylanmazsa sipariş ödenmemiş sayılır ve karttan tutar çekilmez.</li>"""
else:
    KART_MADDESI = f"""
 <li><b>Kredi kartı / banka kartı:</b> Kartla ödeme, {k("BANKA")} sanal POS altyapısı tanımlandığında sipariş
  adımlarında açılacaktır. Şu an siparişler yalnız Havale / EFT ile ödenebilir. Kartla ödeme açıldığında ödeme,
  bankanın 3D Secure doğrulamalı güvenli ödeme sayfasında alınır; kart bilgileriniz Satıcı'ya iletilmez ve
  saklanmaz.</li>"""

ODEME = f"""
<p>Ödeme yöntemi sipariş adımlarında seçilir:</p>
<ul>{KART_MADDESI}
 <li><b>Havale / EFT:</b> {k("BANKA")}, alıcı {k("UNVAN")}, IBAN {k("IBAN")}. Açıklamaya sipariş numaranızı
  yazın. Ödeme, siparişin onaylandığı günden itibaren {k("ODEME_SURESI")} gün içinde hesabımıza geçmezse sipariş
  iptal edilir; bu durumda Alıcı'ya hiçbir yükümlülük doğmaz.</li>
</ul>
<p>Fiyatlara KDV dahildir. Sitede ve sipariş adımlarında gösterilen fiyat, siparişte uygulanan fiyattır; sipariş
 onaylandıktan sonra değiştirilemez. Satış fiyatı ve kargo ücreti dışında ek ücret alınmaz. Satıcı, kart
 bilgilerinizi WhatsApp, telefon ya da e-postayla hiçbir zaman istemez.</p>
"""

TESLIMAT_METNI = f"""
<p><b>Adrese kargo:</b> Ürünler, ödeme hesabımıza geçtikten sonra en geç {k("HAZIRLIK")} iş günü içinde
 {kargo_firmasi()} ile kargoya verilir ve Alıcı'nın bildirdiği teslimat adresinde Alıcı'ya ya da gösterdiği kişiye
 teslim edilir. Yalnız Türkiye içindeki adreslere gönderim yapılır.</p>
<p><b>Mağazadan teslim:</b> Siparişte bu seçeneği işaretlerseniz ürünler, ödeme hesabımıza geçtikten sonra en geç
 {k("HAZIRLIK")} iş günü içinde {k("MAGAZA_ADRES")} adresindeki mağazamızda teslime hazırlanır. Hazır olunca sizi
 ararız; ürünleri her gün 09:00–20:00 arasında teslim alabilirsiniz. Kargo ücreti alınmaz.</p>
<p>Teslim süresi hiçbir durumda sipariş tarihinden itibaren 30 günü geçemez. {kargo_cumlesi()} Kargo takip
 bilgisi e-posta ya da WhatsApp ile iletilir.</p>
<p>Teslim alırken paketi kontrol edin. Hasarlı paketi kargo görevlisine tutanak tutturarak teslim almayabilirsiniz;
 bu durumda ürün sağlamıyla yeniden gönderilir. Tutanak tutulmamış olması ayıplı ürüne ilişkin yasal haklarınızı
 ortadan kaldırmaz.</p>
"""

CAYMA = f"""
<p>Alıcı, ürünün kendisine ya da gösterdiği kişiye teslim edildiği günden itibaren <b>14 gün</b> içinde hiçbir
 gerekçe göstermeden ve cezai şart ödemeden sözleşmeden cayabilir. Tek siparişteki ürünler ayrı ayrı teslim
 edilirse süre son ürünün teslim edildiği gün başlar. Cayma hakkı ürün teslim edilmeden önce de kullanılabilir.</p>
<p>Cayma bildirimi süre içinde <a href="mailto:{k("EPOSTA")}">{k("EPOSTA")}</a> adresine e-postayla{(", " + k("KEP") + " KEP adresine") if k("KEP") else ""},
 {k("TELEFON")} numarasına WhatsApp'tan yazılı olarak ya da {k("ADRES")} adresine posta yoluyla gönderilir. Bunun
 için <a href="iade-ve-cayma.html#cayma-formu">cayma formu</a> kullanılabilir; açık bir beyan da yeterlidir.</p>
<p>Alıcı, cayma bildirimini gönderdiği günden itibaren <b>14 gün</b> içinde ürünü {iade_kargosu()} ile Satıcı'ya
 geri gönderir ya da mağazaya elden teslim eder. Bu taşıyıcıyla yapılan iadede Alıcı'dan iade masrafı istenmez.
 Taşıyıcının Alıcı'nın bulunduğu yerde şubesi yoksa Satıcı, ürünü hiçbir ek masraf istemeden Alıcı'dan teslim
 alınmasını sağlar.</p>
<p>Satıcı, ürünün iade için Satıcı'nın belirttiği taşıyıcıya teslim edildiği günden itibaren 14 gün içinde ürün
 bedelini ve varsa teslimat masrafını tek seferde, Alıcı'ya hiçbir masraf ya da yükümlülük yüklemeden iade eder.
 Ürün başka bir yolla gönderilirse ya da mağazaya getirilirse bu süre ürünün Satıcı'ya ulaştığı gün başlar. Cayma
 hakkı ürün teslim edilmeden önce kullanılırsa ödemeler, cayma bildiriminin Satıcı'ya ulaştığı günden itibaren 14
 gün içinde iade edilir. Kartla yapılan
 ödemeler ödemenin yapıldığı karta, Havale / EFT ödemeleri Alıcı'nın bildirdiği banka hesabına iade edilir.
 İadenin kart hesabına yansıma süresi kartı veren bankaya bağlıdır.</p>
<p>Ürünün işleyişine, teknik özelliklerine ve kullanım talimatlarına uygun olmayan kullanımdan doğan değişiklik ve
 bozulmalardan Alıcı sorumludur.</p>
"""

ISTISNALAR = """
<p>Mesafeli Sözleşmeler Yönetmeliği'nin 15. maddesi uyarınca aşağıdaki ürünlerde cayma hakkı kullanılamaz:</p>
<ul>
 <li>Alıcının istekleri ya da kişisel ihtiyaçları doğrultusunda hazırlanan ürünler (ör. isim yazdırılan, ölçüye
  göre çerçevelenen ya da kişiye özel hazırlanan ürünler).</li>
 <li>Çabuk bozulabilen ya da son kullanma tarihi geçebilecek ürünler.</li>
 <li>Tesliminden sonra ambalajı, bandı, mührü ya da paketi açılmış olup iadesi sağlık ve hijyen açısından uygun
  olmayan ürünler (ör. ambalajı açılmış hurma, zemzem ve diğer gıdalar; kapağı ya da koruyucu bandı açılmış koku,
  kolonya ve esanslar; ambalajı açılmış iç giyim).</li>
 <li>Tesliminden sonra başka ürünlerle karışan ve doğası gereği ayrıştırılması mümkün olmayan ürünler.</li>
 <li>Koruyucu ambalajıyla (jelatin, bant vb.) teslim edilip tesliminden sonra bu ambalajı açılmış kitaplar
  (Kur'an-ı Kerim ve diğer basılı kitaplar). Koruyucu ambalajı olmadan teslim edilen kitaplarda cayma hakkı
  geçerlidir.</li>
</ul>
<p>Ambalajı açılmamış gıda, koku ürünleri ve kitaplarda cayma hakkı geçerlidir. Ayıplı ürünlerde Alıcı'nın yasal
 hakları bu istisnalardan etkilenmez.</p>
"""

UYUSMAZLIK = f"""
<p>Şikâyetlerinizi önce {k("TELEFON")} (telefon ve WhatsApp) ya da <a href="mailto:{k("EPOSTA")}">{k("EPOSTA")}</a>
 adresinden bize iletebilirsiniz. Ticaret Bakanlığınca her yıl ilan edilen parasal sınırlar içinde, yerleşim
 yerinizin ya da tüketici işlemini yaptığınız yerin Tüketici Hakem Heyetine; bu sınırların üzerindeki
 uyuşmazlıklarda, dava açmadan önce arabulucuya başvurma şartıyla Tüketici Mahkemesine başvurabilirsiniz. Tüketici
 Hakem Heyetine başvuru e-Devlet üzerinden Tüketici Bilgi Sistemi (TÜBİS) ile de yapılabilir.</p>
"""

SIPARIS_AKISI = f"""
<ol>
 <li><b>Sepet:</b> Mağaza sayfasında ürünleri sepete ekleyin. Sepet sayfasında adetleri değiştirebilir, ürünleri
  çıkarabilir; ara toplamı, kargo ücretini ve KDV dahil toplam tutarı görebilirsiniz. “Siparişi tamamla”ya basın.</li>
 <li><b>Üyelik:</b> Üye girişi yapabilir, üye olabilir ya da <b>üye olmadan</b> devam edebilirsiniz. Sipariş vermek
  için üyelik zorunlu değildir.</li>
 <li><b>Teslimat:</b> Ad, soyad, cep telefonu ve e-posta bilgilerinizi yazın; adrese kargo ya da mağazadan teslim
  seçeneğini seçin.</li>
 <li><b>Fatura:</b> Bireysel ya da kurumsal faturayı seçin; fatura adresi teslimat adresinden farklıysa yazın.</li>
 <li><b>Kontrol ve ödeme:</b> Bilgilerinizin, ürünlerin, kargo ücretinin ve KDV dahil toplam tutarın özeti gösterilir;
  her bölümü “Değiştir” ile düzeltebilirsiniz. Ödeme yöntemini seçin. Sizin bilgileriniz ve siparişinizdeki ürünlerle
  doldurulmuş <a href="on-bilgilendirme-formu.html">Ön Bilgilendirme Formu</a>'nu ve
  <a href="mesafeli-satis-sozlesmesi.html">Mesafeli Satış Sözleşmesi</a>'ni okuyun, iki ayrı onay kutusunu işaretleyin
  ve “Siparişi onayla”ya basın. <b>Bu düğmeye bastığınızda siparişiniz kesinleşir ve ödeme yükümlülüğü altına
  girersiniz.</b></li>
 <li><b>Sipariş onayı:</b> Sipariş numaranızın, ödeme bilgilerinin, siparişinizin ve sözleşmelerinizin yer aldığı
  kalıcı bir sipariş sayfası açılır. Bu sayfanın bağlantısını saklayabilir, yazdırabilir ya da PDF olarak
  kaydedebilirsiniz. Üyeyseniz siparişleriniz “Hesabım → Siparişlerim”de de durur.</li>
 <li><b>Teslimat:</b> Ödemeniz hesabımıza geçince ürünleriniz en geç {k("HAZIRLIK")} iş günü içinde kargoya verilir
  ya da mağazamızda teslime hazırlanır.</li>
</ol>
"""


# ---------------------------------------------------------------------------------------------
# Sayfa gövdeleri
# ---------------------------------------------------------------------------------------------
def obf_metni():
    return f"""
<p>Bu form, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca,
 siparişinizi onaylamadan önce sizi bilgilendirmek için hazırlanmıştır. Sipariş adımlarında formun 2. ve 3.
 bölümlerine sizin bilgileriniz ve siparişinizdeki ürünler, adetler ve tutarlar eklenir.</p>
<h2>1. Satıcı</h2>
{satici_tablosu()}
<h2>2. Alıcı</h2>
<div class="sp-alici"><p>Siparişte bildirdiğiniz ad soyad, teslimat ve fatura adresi, telefon ve e-posta bilgileri.</p></div>
<h2>3. Ürünlerin temel nitelikleri ve fiyatı</h2>
<p>Ürünlerin temel nitelikleri (malzeme, ölçü, içerik, menşe vb.) ürün sayfalarında ve ürün fotoğraflarında yer
 alır. Sitede gösterilen fiyatlara KDV dahildir. Siparişteki ürünler, adetleri, birim ve toplam fiyatları ile kargo
 ücreti aşağıda ve sipariş adımlarındaki özette gösterilir.</p>
<div class="sp-urunler"></div>
<h2>4. Ödeme</h2>
{ODEME}
<h2>5. Teslimat</h2>
{TESLIMAT_METNI}
<h2>6. Cayma hakkı</h2>
{CAYMA}
<h2>7. Cayma hakkının kullanılamayacağı ürünler</h2>
{ISTISNALAR}
<h2>8. Şikâyet ve itirazlar</h2>
{UYUSMAZLIK}
<h2>9. Siparişin verilmesi, düzeltilmesi ve sözleşmenin saklanması</h2>
{SIPARIS_AKISI}
<p>Siparişi onaylamadan önce her adıma geri dönüp bilgilerinizi, sepetteki ürünleri ve adetleri düzeltebilirsiniz.
 Siparişiniz, bu form ve Mesafeli Satış Sözleşmesi, onaydan sonra size verilen kalıcı sipariş sayfasında durur;
 yazdırabilir ya da PDF olarak kaydedebilirsiniz. Satıcı sipariş kayıtlarını, onay zamanını ve onayladığınız metnin
 sürümünü 3 yıl saklar. Sözleşme dili Türkçedir.</p>
<h2>10. Kişisel veriler</h2>
<p>Kişisel verileriniz <a href="kvkk-aydinlatma-metni.html">KVKK Aydınlatma Metni</a>'nde anlatıldığı şekilde
 işlenir.</p>
"""


def mss_metni():
    return f"""
<h2>Madde 1 – Taraflar</h2>
<p><b>Satıcı</b></p>
{satici_tablosu()}
<p><b>Alıcı</b></p>
<div class="sp-alici"><p>Siparişte adı soyadı, teslimat ve fatura adresi, telefonu ve e-posta adresi bildirilen kişi.</p></div>
<h2>Madde 2 – Konu</h2>
<p>Bu sözleşmenin konusu, Alıcı'nın {k("SITE")} internet sitesi üzerinden sipariş verdiği, nitelikleri ve satış
 fiyatı Madde 3'te yazılı ürünlerin satışı ve teslimidir. Tarafların hak ve yükümlülükleri 6502 sayılı Tüketicinin Korunması Hakkında Kanun
 ve Mesafeli Sözleşmeler Yönetmeliği'ne tabidir. Alıcı, siparişi onaylamadan önce
 <a href="on-bilgilendirme-formu.html">Ön Bilgilendirme Formu</a>'nu okuyup bilgi edindiğini kabul eder.</p>
<h2>Madde 3 – Ürünler, fiyat ve ödeme</h2>
<p>Siparişteki ürünler, adetleri, birim ve toplam fiyatları (KDV dahil) ile kargo ücreti aşağıda ve sipariş
 sayfasında gösterilir. Ürünlerin temel nitelikleri ürün sayfalarında yazılıdır.</p>
<div class="sp-urunler"></div>
{ODEME}
<h2>Madde 4 – Teslimat</h2>
{TESLIMAT_METNI}
<h2>Madde 5 – Satıcının yükümlülükleri</h2>
<ul>
 <li>Satıcı, ürünü sağlam, eksiksiz, siparişte belirtilen niteliklere uygun olarak ve varsa garanti belgesi ve
  kullanım kılavuzuyla teslim eder.</li>
 <li>Satıcı siparişi taahhüt ettiği sürede, her hâlde sipariş tarihinden itibaren 30 gün içinde ifa eder.</li>
 <li>Ürünün stokta bulunmaması, ifanın imkânsızlaşması sayılmaz. Satıcı, sözleşmenin ifasının imkânsızlaştığını ileri
  sürerse bunu öğrendiği tarihten itibaren 3 gün içinde Alıcı'ya yazılı olarak ya da kalıcı veri saklayıcısıyla
  bildirir ve teslimat masrafları dahil tüm ödemeleri bildirim tarihinden itibaren en geç 14 gün içinde iade eder.</li>
 <li>Ürün süresi içinde teslim edilmezse Alıcı sözleşmeyi feshedebilir; bu durumda teslimat masrafları dahil
  ödemeler, fesih bildiriminin Satıcı'ya ulaştığı tarihten itibaren 14 gün içinde iade edilir.</li>
</ul>
<h2>Madde 6 – Alıcının yükümlülükleri</h2>
<ul>
 <li>Alıcı, siparişte verdiği ad, adres, telefon ve e-posta bilgilerinin doğru olduğunu kabul eder.</li>
 <li>Alıcı, ödemeyi Madde 3'teki süre içinde yapar. Kartla ödemede kartın Alıcı'ya ait olduğunu ya da kart
  sahibinin onayıyla kullanıldığını kabul eder.</li>
</ul>
<h2>Madde 7 – Cayma hakkı</h2>
{CAYMA}
<h2>Madde 8 – Cayma hakkının kullanılamayacağı ürünler</h2>
{ISTISNALAR}
<h2>Madde 9 – Ayıplı ürün</h2>
<p>Ürün ayıplı çıkarsa Alıcı, 6502 sayılı Kanun'un 11. maddesi uyarınca; bedel iadesiyle sözleşmeden dönme, ayıp
 oranında bedel indirimi, masrafları Satıcı'ya ait olmak üzere ücretsiz onarım ya da imkân varsa ayıpsız bir
 benzeriyle değişim haklarından birini kullanabilir. Satıcı, teslimden itibaren iki yıl içinde ortaya çıkan
 ayıplardan 6502 sayılı Kanun'un 12. maddesi uyarınca sorumludur. Ayıplı ürünün gönderim masrafları Satıcı'ya
 aittir.</p>
<h2>Madde 10 – Uyuşmazlıklar</h2>
{UYUSMAZLIK}
<h2>Madde 11 – Yürürlük</h2>
<p>Bu sözleşme, Alıcı'nın ödeme adımında Ön Bilgilendirme Formu'nu ve bu sözleşmeyi okuduğunu iki ayrı kutuyu
 işaretleyerek onaylaması ve “Siparişi onayla” düğmesine basmasıyla kurulur. Siparişin onay zamanı, onaylanan metnin
 sürümü ve sipariş bilgileri Satıcı tarafından 3 yıl saklanır. Sipariş, Ön Bilgilendirme Formu ve bu sözleşme,
 onaydan sonra Alıcı'ya verilen kalıcı sipariş sayfasında durur; Alıcı bunları yazdırabilir ya da PDF olarak
 kaydedebilir.</p>
"""


def rehber_metni():
    return f"""
<p>Bu rehber, Elektronik Ticarette Hizmet Sağlayıcı ve Aracı Hizmet Sağlayıcılar Hakkında Yönetmelik uyarınca
 sitemizden nasıl sipariş verileceğini anlatır.</p>
<h2>Sipariş nasıl verilir?</h2>
{SIPARIS_AKISI}
<h2>Hatalı bilgiyi nasıl düzeltirim?</h2>
<p>Siparişi kesinleştirmeden önce her adımda düzeltme yapabilirsiniz: sepette adetleri değiştirebilir ya da ürünleri
 çıkarabilirsiniz; ödeme adımındaki özette her bölümün yanındaki “Değiştir” ile ilgili adıma dönebilirsiniz. Üst
 kısımdaki adım çubuğundan tamamladığınız adımlara geri gidebilirsiniz.
 Siparişi onayladıktan sonra fark ettiğiniz bir hata için hemen {k("TELEFON")} (WhatsApp) ya da
 <a href="mailto:{k("EPOSTA")}">{k("EPOSTA")}</a> adresinden bize ulaşın.</p>
<h2>Sözleşme saklanıyor mu, nasıl erişirim?</h2>
<p>Evet. Siparişi onayladığınızda açılan sipariş sayfasında siparişiniz, Ön Bilgilendirme Formu ve Mesafeli Satış
 Sözleşmesi sizin bilgilerinizle birlikte durur. Bu sayfanın bağlantısı size özeldir; saklayabilir, yazdırabilir ya
 da PDF olarak kaydedebilirsiniz. Üyeyseniz “Hesabım → Siparişlerim”den de açabilirsiniz. Satıcı bu kayıtları 3 yıl
 saklar; istediğiniz zaman bir örneğini isteyebilirsiniz. Genel metinler her zaman <a href="mesafeli-satis-sozlesmesi.html">Mesafeli Satış
 Sözleşmesi</a> ve <a href="on-bilgilendirme-formu.html">Ön Bilgilendirme Formu</a> sayfalarındadır.</p>
<h2>Ödeme güvenli mi?</h2>
<p>{"Kartla ödemeler" if KART_AKTIF else "Kartla ödeme açıldığında ödemeler"} {k("BANKA")}'nın 3D Secure doğrulamalı güvenli ödeme sayfasında alınır; kart bilgileriniz
 bize ulaşmaz ve saklanmaz. Ayrıntılar: <a href="gizlilik-ve-guvenlik.html">Gizlilik ve Güvenli Ödeme</a>.</p>
<h2>Üye olmak zorunda mıyım?</h2>
<p>Hayır. Üye olmadan da sipariş verebilirsiniz. Üye olursanız siparişlerinizi tek yerden takip eder, adres ve fatura
 bilgilerinizi bir sonraki siparişte hazır bulursunuz. Koşullar: <a href="uyelik-sozlesmesi.html">Üyelik
 Sözleşmesi</a>.</p>
<h2>Sorun çıkarsa</h2>
{UYUSMAZLIK}
<p>İade ve cayma için: <a href="iade-ve-cayma.html">İade ve Cayma Hakkı</a>. Kişisel verileriniz:
 <a href="kvkk-aydinlatma-metni.html">KVKK Aydınlatma Metni</a>.</p>
"""


def teslimat_metni():
    return f"""
<h2>Kargo ücreti</h2>
<p>{kargo_cumlesi()}</p>
<table class="kunye">
 <tr><th>Sipariş tutarı</th><th>Kargo ücreti</th></tr>
 <tr><td>{k("UCRETSIZ_SINIR")}'nin altında</td><td>{k("KARGO_UCRET")} (KDV dahil)</td></tr>
 <tr><td>{k("UCRETSIZ_SINIR")} ve üzeri</td><td>Ücretsiz</td></tr>
 <tr><td>Mağazadan teslim</td><td>Ücretsiz</td></tr>
</table>
<h2>Teslimat</h2>
{TESLIMAT_METNI}
<h2>Ödeme yöntemleri</h2>
{ODEME}
<h2>Fatura</h2>
<p>Siparişinizin faturası, sipariş adımında bildirdiğiniz bilgilerle adınıza (bireysel) ya da şirketiniz adına
 (kurumsal) düzenlenir ve ürünle birlikte ya da e-postayla iletilir.</p>
"""


def iade_metni():
    return f"""
<h2>Cayma hakkı</h2>
{CAYMA}
<h2>Nasıl iade ederim?</h2>
<ol>
 <li>Ürünü teslim aldığınız günden itibaren 14 gün içinde iade etmek istediğinizi
  <a href="mailto:{k("EPOSTA")}">{k("EPOSTA")}</a> adresine ya da {k("TELEFON")} numarasına WhatsApp'tan yazın.
  Aşağıdaki cayma formunu kullanabilir ya da adınızla ve siparişinizle kısa bir açıklama yazabilirsiniz.</li>
 <li>Havale / EFT ile ödediyseniz para iadesi için adınıza kayıtlı IBAN'ı bildirin. Kartla ödediyseniz iade,
  ödeme yaptığınız karta yapılır.</li>
 <li>Ürünü, bildiriminizden itibaren 14 gün içinde, mümkünse orijinal kutusuyla {iade_kargosu()} ile şu adrese
  gönderin ya da mağazamıza getirin: {k("ADRES")}. Bu kargoyla iade ücretsizdir.</li>
 <li>Ürün bedeli ve varsa ödediğiniz kargo ücreti, ürünü belirttiğimiz kargoya verdiğiniz günden (başka bir yolla
  gönderirseniz ürünün bize ulaştığı günden) itibaren en geç 14 gün içinde tek seferde iade edilir.</li>
</ol>
<h2>Cayma hakkının kullanılamayacağı ürünler</h2>
{ISTISNALAR}
<h2>Ayıplı (kusurlu) ürün</h2>
<p>Size ulaşan ürün kusurlu, hasarlı ya da siparişinizden farklıysa fotoğrafıyla birlikte bize yazın. 6502 sayılı
 Kanun'un 11. maddesi uyarınca bedel iadesiyle sözleşmeden dönme, bedel indirimi, ücretsiz onarım ya da ayıpsız
 benzeriyle değişim haklarından birini seçebilirsiniz. Teslimden itibaren iki yıl içinde ortaya çıkan ayıplardan
 sorumluyuz. Ayıplı ürünün gönderim masrafları bize aittir; bu haklar 14 günlük cayma süresiyle sınırlı değildir.</p>
<h2 id="cayma-formu">Cayma formu</h2>
<p>Bu formu yalnız sözleşmeden cayma hakkınızı kullanmak istediğinizde doldurup
 <a href="mailto:{k("EPOSTA")}">{k("EPOSTA")}</a> adresine e-postayla ya da aşağıdaki adrese gönderin. Formu
 kullanmak zorunlu değildir.</p>
<div class="form-ornek">
 <p><b>Kime:</b> {k("UNVAN")}, {k("ADRES")}, {k("EPOSTA")}</p>
 <p>Bu formla aşağıdaki ürünlerin satışına ilişkin sözleşmeden cayma hakkımı kullandığımı bildiririm.</p>
 <p>Sipariş tarihi / teslim tarihi: ...............................................</p>
 <p>Cayma hakkına konu ürünler: ...............................................</p>
 <p>Ürünlerin bedeli: ...............................................</p>
 <p>Alıcının adı soyadı: ...............................................</p>
 <p>Alıcının adresi ve telefonu: ...............................................</p>
 <p>İade için IBAN (Havale / EFT ödemelerinde): ...............................................</p>
 <p>İmza (yalnız kâğıtla gönderiliyorsa): ......................   Tarih: ......................</p>
</div>
"""


def guvenlik_metni():
    return f"""
<h2>Güvenli bağlantı</h2>
<p>{k("SITE")} sitesinin bütün sayfaları SSL/TLS sertifikasıyla şifrelenmiş HTTPS bağlantısı üzerinden açılır.
 Tarayıcınızın adres çubuğundaki kilit simgesi bağlantının şifreli olduğunu gösterir.</p>
<h2>Kartla güvenli ödeme</h2>
{"" if KART_AKTIF else '<p class="uyari-kutu">Kartla ödeme, ' + k("BANKA") + ' sanal POS altyapısı tanımlandığında açılacaktır. Şu an siparişler Havale / EFT ile ödenir. Açıldığında ödeme aşağıdaki şekilde alınır.</p>'}
<ul>
 <li>Kredi kartı ve banka kartı ödemeleri {k("BANKA")} sanal POS altyapısıyla alınır.</li>
 <li>Ödeme <b>3D Secure</b> ile doğrulanır: kartınızı veren banka, ödemeyi onaylamanız için cep telefonunuza tek
  kullanımlık bir doğrulama kodu gönderir. Kodu yalnız bankanızın doğrulama ekranına girin.</li>
 <li>Kart numaranız, son kullanma tarihi ve güvenlik kodu (CVV) doğrudan bankanın güvenli ödeme sayfasına girilir;
  Satıcı bu bilgileri görmez, almaz ve saklamaz. Kart verileri bankanın PCI DSS uyumlu sistemlerinde işlenir.</li>
 <li>Visa, Mastercard ve Troy logolu kredi kartları ile banka kartları kabul edilir.</li>
</ul>
<p class="uyari-kutu"><b>Dikkat:</b> {k("MARKA")} kart bilgilerinizi, şifrenizi ya da doğrulama kodunuzu
 WhatsApp, telefon, SMS ya da e-postayla hiçbir zaman istemez. Böyle bir talep alırsanız paylaşmayın ve
 {k("TELEFON")} numarasından bize bildirin.</p>
<h2>Kişisel verilerin gizliliği</h2>
<p>Siparişiniz için bildirdiğiniz ad, adres, telefon ve e-posta bilgileri yalnız siparişinizin teslimi,
 faturalandırılması ve sizinle iletişim için kullanılır; izniniz olmadan pazarlama amacıyla kullanılmaz ve üçüncü
 kişilere satılmaz. Hangi verilerin hangi amaçla işlendiği, kimlere aktarıldığı ve haklarınız
 <a href="kvkk-aydinlatma-metni.html">KVKK Aydınlatma Metni</a>'nde; çerezler
 <a href="cerez-politikasi.html">Çerez Politikası</a>'nda anlatılır.</p>
<h2>İletişim</h2>
{satici_tablosu()}
"""


def kvkk_metni():
    return f"""
<p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun (KVKK) 10. maddesi ve Aydınlatma Yükümlülüğünün
 Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca, {k("SITE")} internet sitesini ziyaret eden,
 sipariş veren ya da bizimle iletişim kuran kişileri bilgilendirmek için hazırlanmıştır.</p>
<h2>1. Veri sorumlusu</h2>
<p>{k("UNVAN")} (“Şirket”), {k("ADRES")}. MERSİS: {k("MERSIS")}. E-posta: {k("EPOSTA")}{kep_ek()}.</p>
<h2>2. İşlenen kişisel veriler</h2>
<ul>
 <li><b>Kimlik:</b> ad soyad; fatura için T.C. kimlik numarası (bireysel faturada isteğe bağlı), kurumsal faturada
  firma unvanı, vergi dairesi ve vergi numarası.</li>
 <li><b>İletişim:</b> telefon numarası, e-posta, teslimat ve fatura adresi.</li>
 <li><b>Müşteri işlemi:</b> sepet ve sipariş bilgileri, sipariş özeti, fatura, talep ve şikâyetler, WhatsApp,
  e-posta ya da telefonla yaptığımız yazışmalar.</li>
 <li><b>Finans:</b> ödemenin sonucu (onay, tutar, tarih) ve Havale / EFT dekont bilgileri; iade için bildirdiğiniz
  IBAN. Kart numarası, son kullanma tarihi ve güvenlik kodu Şirket'e ulaşmaz; bunları ödemeyi alan banka işler.</li>
 <li><b>Üyelik (üye olursanız):</b> e-posta adresi, ad soyad, telefon, şifrenizin geri çevrilemez özeti (şifrenizin
  kendisi saklanmaz ve kimse tarafından görülemez), üyelik tarihi, Üyelik Sözleşmesi onayı ve son siparişinizdeki
  teslimat ve fatura bilgileri.</li>
 <li><b>İşlem güvenliği:</b> sipariş verdiğinizde ve üye olduğunuzda; IP adresi, tarayıcı bilgisi, onay zamanı ve
  onayladığınız sözleşme metninin sürümü.</li>
 <li><b>Ziyaret istatistiği:</b> sayfa ziyaretleri, cihaz türü (telefon, tablet, bilgisayar), IP adresinden tahmin
  edilen şehir ve ülke. Ziyaret istatistiğinde IP adresiniz kaydedilmez; ziyaretçiler, her gün değişen gizli bir
  anahtarla üretilen ve sizi tanımlamaya yaramayan kısa bir özetle sayılır.</li>
</ul>
<h2>3. Amaçlar ve hukuki sebepler</h2>
<table>
 <tr><th>Amaç</th><th>Hukuki sebep (KVKK md. 5/2)</th></tr>
 <tr><td>Siparişin alınması, sipariş özetinin iletilmesi, ödemenin alınması ve takibi, ürünün teslimi, iade ve cayma
  işlemleri, siparişle ilgili sizinle iletişim</td><td>Sözleşmenin kurulması ve ifası (c)</td></tr>
 <tr><td>Fatura düzenlenmesi, ticari defter ve belgelerin tutulması, tüketici ve e-ticaret mevzuatından doğan
  yükümlülükler, yetkili kurumların taleplerinin karşılanması</td><td>Kanunlarda açıkça öngörülmesi ve hukuki
  yükümlülük (a, ç)</td></tr>
 <tr><td>Üyelik hesabının açılması, girişin sağlanması, siparişlerin hesapta listelenmesi ve bilgilerin bir sonraki
  siparişte hazır gelmesi</td><td>Sözleşmenin kurulması ve ifası (c)</td></tr>
 <tr><td>Sipariş ve üyelik onaylarının ispatı için IP adresi, onay zamanı ve metin sürümünün kaydı; kötüye kullanımın
  ve dolandırıcılığın önlenmesi</td><td>Hukuki yükümlülük (ç), bir hakkın tesisi ve korunması (e), meşru menfaat
  (f)</td></tr>
 <tr><td>Uyuşmazlık hâlinde hakların korunması</td><td>Bir hakkın tesisi, kullanılması ya da korunması (e)</td></tr>
 <tr><td>Sitenin güvenliği, hataların giderilmesi, kimliksiz ziyaret istatistikleri</td><td>Meşru menfaat (f)</td></tr>
</table>
<p>Pazarlama amaçlı ileti göndermiyoruz. İleride gönderirsek bunu yalnız ayrıca vereceğiniz onayla yaparız.</p>
<h2>4. Kişisel verilerin aktarılması</h2>
<p><b>Yurt içinde:</b> ürünün teslimi için kargo firmasına (ad, adres, telefon); ödeme ve iade için
 {k("BANKA")}'ya; muhasebe ve fatura işlemleri için mali müşavirimize ve elektronik fatura hizmet sağlayıcısına;
 talep hâlinde yetkili kamu kurum ve kuruluşlarına ve uyuşmazlıkta avukatımıza, amaçla sınırlı olarak.</p>
<p><b>Yurt dışında:</b> sitemiz, sipariş ve üyelik kayıtlarımız hizmet aldığımız şirketlerin yurt dışındaki
 sunucularında çalışır:</p>
<ul>
 <li>GitHub, Inc. (ABD): sitenin barındırılması,</li>
 <li>Cloudflare, Inc. (ABD): site güvenliği, ziyaret istatistiği, sipariş ve üyelik kayıtlarının tutulduğu sunucu,
  bazı yazılım kitaplıklarının dağıtımı,</li>
 <li>Contabo GmbH (Almanya merkezli): sipariş ve muhasebe yazılımımızın (Odoo) sunucusu,</li>
 <li>Umami Software, Inc. (ABD): çerezsiz ziyaret istatistiği,</li>
 <li>Google LLC (ABD): yazı tipleri; açtığınızda Google Haritalar ve YouTube,</li>
 <li>Open-Meteo (Avrupa): ana sayfadaki Mekke ve Medine hava durumu bilgisi.</li>
</ul>
<p>Sitedeki bazı içerikler (canlı yayın kaynağı, tablo görselleri) üçüncü kişilerin sunucularından yüklenir; bu
 durumda tarayıcınız o sunuculara bağlanır. WhatsApp'tan yazarsanız WhatsApp/Meta Platforms'a bağlanırsınız.
 {"Yurt dışına aktarımlar KVKK'nın 9. maddesi uyarınca Kişisel Verileri Koruma Kurulunun ilan ettiği standart sözleşmeler imzalanıp Kuruma bildirilerek yapılır." if STANDART_SOZLESME else "Yurt dışına aktarımlar, KVKK'nın 9. maddesinde sayılan uygun güvenceler sağlanarak yapılır; bu kapsamdaki standart sözleşme süreçlerimiz sürmektedir."}</p>
<h2>5. Toplama yöntemi</h2>
<p>Kişisel veriler; sitedeki sepet, sipariş ve üyelik formları, WhatsApp, e-posta ve telefon görüşmeleri, ödeme
 sağlayıcısından gelen ödeme sonucu ve ziyaret istatistiği araçlarıyla, kısmen otomatik yollarla toplanır.</p>
<h2>6. Saklama süresi</h2>
<p>Veriler, işlendikleri amaç için gereken ve ilgili mevzuatta öngörülen süre boyunca (ör. mesafeli satış kayıtları
 için 3 yıl, ticari defter ve belgeler için 10 yıl) saklanır; süre bitince silinir, yok edilir ya da anonim hâle
 getirilir. Üyelik bilgileri üyeliğiniz sürdükçe saklanır; “Hesabım” sayfasından üyeliğinizi sildiğinizde silinir
 (verdiğiniz siparişlerin kayıtları yukarıdaki yasal süreler boyunca üyelikten ayrı olarak saklanır). Üye girişi
 oturumları 30 gün sonra kendiliğinden kapanır.</p>
<h2>7. Haklarınız (KVKK md. 11)</h2>
<ul>
 <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi isteme,</li>
 <li>işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
 <li>yurt içinde ya da yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
 <li>eksik ya da yanlış işlenmişse düzeltilmesini, şartları oluşmuşsa silinmesini ya da yok edilmesini isteme ve
  bunların aktarıldığı üçüncü kişilere bildirilmesini isteme,</li>
 <li>yalnız otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuca itiraz etme,</li>
 <li>kanuna aykırı işlenmesi sebebiyle zarara uğrarsanız zararın giderilmesini talep etme.</li>
</ul>
<h2>8. Başvuru</h2>
<p>Haklarınızla ilgili başvurunuzu, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ uyarınca kimliğinizi
 tespit etmeye yarayan bilgilerle birlikte; {k("ADRES")} adresine yazılı olarak{(", " + k("KEP") + " KEP adresine") if k("KEP") else ""}
 ya da daha önce bize bildirdiğiniz e-posta adresinizden <a href="mailto:{k("EPOSTA")}">{k("EPOSTA")}</a> adresine
 gönderebilirsiniz. Başvurunuz en geç 30 gün içinde ücretsiz sonuçlandırılır; işlem ayrıca bir maliyet
 gerektirirse Kişisel Verileri Koruma Kurulunca belirlenen ücret alınabilir.</p>
"""


def cerez_metni():
    return """
<p>Çerezler, ziyaret ettiğiniz sitenin tarayıcınıza kaydettiği küçük metin dosyalarıdır. Sitemiz reklam,
 pazarlama ya da sizi başka sitelerde izleyen çerez <b>kullanmaz</b>. Siteyi gezerken tarayıcınıza yalnız sitenin
 çalışması için gereken bilgiler kaydedilir. Bu yüzden çerez onayı istemiyoruz; ileride böyle bir çerez eklersek
 önce onayınızı alırız.</p>
<h2>Tarayıcınızda saklanan bilgiler</h2>
<table>
 <tr><th>Ad</th><th>Amaç</th><th>Tür</th><th>Süre</th></tr>
 <tr><td>hu_sepet (yerel depo)</td><td>Sepetinizdeki ürünleri ve adetleri hatırlar.</td><td>Zorunlu</td><td>Siz silene kadar</td></tr>
 <tr><td>hu-cerez-bilgi (yerel depo)</td><td>Çerez bilgilendirmesini kapattığınızı hatırlar.</td><td>Zorunlu</td><td>Siz silene kadar</td></tr>
 <tr><td>hu_oturum, hu_uye (yerel depo)</td><td>Üye girişi yaptıysanız oturumunuzu ve menüde gösterilen adınızı hatırlar.</td><td>Zorunlu</td><td>Çıkış yapana kadar; oturum en çok 30 gün</td></tr>
 <tr><td>hu_siparislerim (yerel depo)</td><td>Bu cihazdan verdiğiniz siparişlerin sipariş sayfası bağlantılarını hatırlar.</td><td>Zorunlu</td><td>Siz silene kadar</td></tr>
 <tr><td>hu_siparis_form, hu_siparis_adim, hu_misafir (oturum deposu)</td><td>Sipariş adımlarında yazdığınız bilgileri sayfa yenilense de korur.</td><td>Zorunlu</td><td>Sipariş tamamlanınca ya da sekme kapanınca silinir</td></tr>
 <tr><td>Oturum deposu (sessionStorage)</td><td>Sayfa içi görünüm tercihleri (ör. açılan bölümler).</td><td>Zorunlu</td><td>Sekme kapanınca silinir</td></tr>
</table>
<p>Bu bilgiler bilgisayarınızda ya da telefonunuzda kalır; sepetiniz ve sipariş bilgileriniz siz siparişi onaylayana
 ya da WhatsApp'tan gönderene kadar bize ulaşmaz. Üye girişinde çerez kullanılmaz; oturumunuz tarayıcınızın yerel
 deposunda tutulur.</p>
<h2>Ziyaret istatistikleri</h2>
<p>Kaç kişinin hangi sayfaları ziyaret ettiğini Umami, Cloudflare Web Analytics ve kendi sayacımızla ölçüyoruz.
 Bu araçlar çerez kullanmaz, IP adresinizi saklamaz ve sizi tanımlayan bir kimlik oluşturmaz.</p>
<h2>Harita, video ve canlı yayın</h2>
<p>Konum haritası siz “Haritayı göster”e basana kadar yüklenmez. Bastığınızda harita Google Haritalar'dan yüklenir;
 canlı yayın ve videolar da siz açtığınızda YouTube'un gizlilik geliştirilmiş kipinden yüklenir. Bu durumda Google
 kendi çerezlerini kullanabilir; bunlar Google'ın gizlilik politikasına tabidir.</p>
<h2>Nasıl yönetirsiniz?</h2>
<p>Tarayıcınızın ayarlarından çerezleri ve site verilerini silebilir ya da engelleyebilirsiniz. Site verilerini
 silerseniz sepetiniz boşalır.</p>
<p>Kişisel verilerinizin işlenmesiyle ilgili ayrıntılar <a href="kvkk-aydinlatma-metni.html">KVKK Aydınlatma
 Metni</a>'nde.</p>
"""


def uyelik_metni():
    return f"""
<h2>Madde 1 – Taraflar</h2>
{satici_tablosu()}
<p><b>Üye</b>: {k("SITE")} sitesinde üyelik formunu doldurup bu sözleşmeyi kabul eden kişi.</p>
<h2>Madde 2 – Konu</h2>
<p>Bu sözleşme, sitedeki ücretsiz üyeliğin koşullarını düzenler. Üyelik isteğe bağlıdır; sipariş vermek için üye olmak
 zorunlu değildir. Üyelik, Üye'ye herhangi bir ücret ya da alım yükümlülüğü getirmez.</p>
<h2>Madde 3 – Üyelikle sağlananlar</h2>
<ul>
 <li>Verilen siparişlerin ve sözleşmelerinin “Hesabım → Siparişlerim” sayfasında listelenmesi,</li>
 <li>iletişim, teslimat ve fatura bilgilerinin bir sonraki siparişte hazır gelmesi,</li>
 <li>üyelik bilgilerinin ve şifrenin güncellenmesi, üyeliğin istenildiği zaman silinmesi.</li>
</ul>
<h2>Madde 4 – Üye'nin yükümlülükleri</h2>
<ul>
 <li>Üye, üyelik formunda doğru ve kendisine ait bilgiler verir; bilgileri değişirse günceller.</li>
 <li>Şifrenin gizliliği Üye'nin sorumluluğundadır. Üye şifresini başkalarıyla paylaşmaz; hesabının izinsiz
  kullanıldığını düşünürse şifresini değiştirir ve Şirket'e bildirir.</li>
 <li>Üye, siteyi hukuka ve bu sözleşmeye uygun kullanır; başkası adına üyelik açmaz.</li>
</ul>
<h2>Madde 5 – Şirket'in yükümlülükleri</h2>
<ul>
 <li>Şirket, şifreyi geri çevrilemez biçimde (özet olarak) saklar; şifrenin kendisini göremez. Şirket şifrenizi
  WhatsApp, telefon ya da e-postayla hiçbir zaman istemez.</li>
 <li>Şirket, üyelik bilgilerini <a href="kvkk-aydinlatma-metni.html">KVKK Aydınlatma Metni</a>'nde anlatılan amaçlarla
  işler; Üye'nin ayrıca onayı olmadan pazarlama iletisi göndermez.</li>
 <li>Şifresini unutan Üye'ye, kimliği üyelikte kayıtlı telefon numarası üzerinden doğrulandıktan sonra 24 saat
  geçerli, tek kullanımlık bir şifre yenileme bağlantısı gönderilir.</li>
</ul>
<h2>Madde 6 – Siparişler</h2>
<p>Üyelikle ya da üye olmadan verilen her sipariş, ayrıca o siparişte onaylanan
 <a href="on-bilgilendirme-formu.html">Ön Bilgilendirme Formu</a> ve
 <a href="mesafeli-satis-sozlesmesi.html">Mesafeli Satış Sözleşmesi</a>'ne tabidir. Üyelik bu metinlerdeki
 hakları (cayma hakkı dahil) hiçbir şekilde kısıtlamaz.</p>
<h2>Madde 7 – Üyeliğin sona ermesi</h2>
<p>Üye, üyeliğini istediği zaman “Hesabım → Kişisel verilerim” sayfasından ya da Şirket'e yazarak sona erdirebilir.
 Üyelik silindiğinde üyelik bilgileri silinir; verilen siparişlerin kayıtları yasal saklama süreleri boyunca
 üyelikten ayrı olarak saklanır. Şirket, gerçeğe aykırı bilgiyle açılan ya da bu sözleşmeye aykırı kullanılan
 üyeliği, Üye'ye bildirerek askıya alabilir ya da sona erdirebilir; bu durum verilmiş siparişlerden doğan hakları
 etkilemez.</p>
<h2>Madde 8 – Değişiklikler</h2>
<p>Şirket bu sözleşmeyi değiştirirse yeni metin yürürlüğe girmeden önce bu sayfada yayımlanır; değişiklikler
 ileriye dönük uygulanır. Yeni koşulları kabul etmeyen Üye üyeliğini ücretsiz olarak sona erdirebilir.</p>
<h2>Madde 9 – Uyuşmazlıklar</h2>
{UYUSMAZLIK}
<h2>Madde 10 – Yürürlük</h2>
<p>Bu sözleşme, Üye'nin üyelik formundaki onay kutusunu işaretleyip üyeliğini oluşturmasıyla kurulur. Onay zamanı ve
 onaylanan metnin sürümü kaydedilir.</p>
"""


GOVDE = {
    "islem-rehberi": rehber_metni,
    "on-bilgilendirme-formu": obf_metni,
    "mesafeli-satis-sozlesmesi": mss_metni,
    "teslimat-ve-odeme": teslimat_metni,
    "iade-ve-cayma": iade_metni,
    "gizlilik-ve-guvenlik": guvenlik_metni,
    "kvkk-aydinlatma-metni": kvkk_metni,
    "cerez-politikasi": cerez_metni,
    "uyelik-sozlesmesi": uyelik_metni,
}

SABLON = """<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{baslik} · İstanbul Hac Umre Hediyelik</title>
<meta name="description" content="{aciklama}">
<meta name="theme-color" content="#0b1630">
<link rel="canonical" href="https://istanbulhacumre.com/{ad}.html">
<meta name="robots" content="index,follow">
<link rel="icon" href="assets/ikon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="assets/ikon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Marcellus&family=Hanken+Grotesk:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="site.css">
<script defer src="https://cloud.umami.is/script.js" data-website-id="d15c5990-fcad-4725-849d-5ab605a0df60" data-domains="istanbulhacumre.com"></script>
</head>
<body>
<!-- Bu sayfa tools/yasal_sayfalar.py ile üretilir; elle düzeltmeyin. -->
<main id="icerik" class="yasal">
<header class="yasal-bas kap">
 <div class="ust-yazi">Yasal bilgiler</div>
 <h1>{baslik}</h1>
 <p class="yasal-tarih">{unvan} · Son güncelleme: {guncelleme}</p>
</header>
<article class="yasal-metin kap">
{govde}
</article>
<nav class="yasal-diger kap" aria-label="Diğer yasal sayfalar">
 <h2>Diğer yasal sayfalar</h2>
 <ul>{diger}</ul>
</nav>
</main>
<footer class="sf"></footer>
<script src="urunler-veri.js"></script>
<script src="site.js"></script>
<script>kabuk('yasal');akisKur();</script>
<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{"token": "bbf4c7b3ec144b1fbc642fa4d0952886"}}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
"""


def uret():
    for ad, baslik in SAYFALAR:
        diger = "".join(
            f'<li><a href="{a}.html"{" aria-current=\"page\"" if a == ad else ""}>{html.escape(b)}</a></li>'
            for a, b in SAYFALAR)
        sayfa = SABLON.format(baslik=html.escape(baslik), aciklama=html.escape(ACIKLAMA[ad]), ad=ad,
                              unvan=k("UNVAN"), guncelleme=GUNCELLEME, govde=GOVDE[ad]().strip(), diger=diger)
        (KOK / f"{ad}.html").write_text(sayfa, encoding="utf-8")
        print("yazıldı:", f"docs/{ad}.html")

    # sitemap: yasal sayfaları ekle (varsa günceller)
    sm = KOK / "sitemap.xml"
    s = sm.read_text(encoding="utf-8")
    s = re.sub(r"\s*<url><loc>https://istanbulhacumre\.com/(" + "|".join(a for a, _ in SAYFALAR) + r")\.html</loc>.*?</url>", "", s)
    ek = "".join(f"\n  <url><loc>https://istanbulhacumre.com/{a}.html</loc><lastmod>2026-12-16</lastmod><priority>0.3</priority></url>"
                 for a, _ in SAYFALAR)
    s = s.replace("\n</urlset>", ek + "\n</urlset>")
    sm.write_text(s, encoding="utf-8")
    print("güncellendi: docs/sitemap.xml")


if __name__ == "__main__":
    uret()
