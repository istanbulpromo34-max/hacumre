/* İstanbul Hac Umre Hediyelik — ortak betik */
const WA='905551044040';
/* Mağaza bilgileri: bütün sayfalarda tek kaynaktan */
const MAGAZA={
 ad:'İstanbul Hac Umre Hediyelik',
 adres:'Atatürk Mah. Cevherağa Cami Sk. Elif İş Merkezi No: 10-A, Ümraniye / İstanbul',
 kisaAdres:'Cevherağa Cami Sk. No: 10-A, Ümraniye',
 saat:'Her gün 09:00–20:00',
 tel:'0555 104 40 40',telLink:'tel:+905551044040',
 puan:'5,0',yorum:'182 yorum',
 harita:'https://maps.app.goo.gl/6nQusZ3VK2vwh3cd6',
 yorumYap:'https://g.page/r/CSGI4w4tcT1CEBM/review',
 instagram:'https://www.instagram.com/istanbulhacumrehediyelik/'
};
/* Şirket künyesi, kargo ücreti ve yasal sayfalar (E-Ticaret Yönetmeliği md. 5, Mesafeli Sözleşmeler
   Yönetmeliği). Aynı bilgiler tools/yasal_sayfalar.py'de (yasal sayfalar) ve iletisim.html'de; birlikte değiştirin. */
const YASAL={
 unvan:'İSTANBUL HURMA HAC UMRE MALZEMELERİ SAN. VE TİC. A.Ş.',
 adres:'Atatürk Mah. Cevherağa Cami Sk. Elif İş Merkezi No: 10-A, Ümraniye / İstanbul',
 mersis:'0481147992100001',sicil:'1145054',vd:'Ümraniye',vkn:'4811479921',
 eposta:'bilgi@istanbulhacumre.com',kep:'',
 kargo:299,ucretsizSinir:10000,
 sayfalar:[['islem-rehberi','İşlem Rehberi'],['on-bilgilendirme-formu','Ön Bilgilendirme Formu'],['mesafeli-satis-sozlesmesi','Mesafeli Satış Sözleşmesi'],
  ['teslimat-ve-odeme','Teslimat ve Ödeme'],['iade-ve-cayma','İade ve Cayma'],['gizlilik-ve-guvenlik','Gizlilik ve Güvenli Ödeme'],
  ['kvkk-aydinlatma-metni','KVKK Aydınlatma Metni'],['cerez-politikasi','Çerez Politikası'],['uyelik-sozlesmesi','Üyelik Sözleşmesi']]
};
const KATEGORILER=[
 {ad:'İhram ve Umre Kıyafetleri',gorsel:'assets/g/kat-kiyafet.jpg',acik:'İhram, ihram kemeri, umre feracesi, eşarp, takke ve çocuk kıyafetleri.'},
 {ad:'Terlik, Mest ve Yolculuk',gorsel:'assets/g/kat-malzeme.jpg',acik:'Terlik, deri mest, tavaf çorabı, misvak, kokusuz sabun ve boyun çantası.'},
 {ad:'Seccade ve Namaz Örtüsü',gorsel:'assets/g/kat-seccade.jpg',acik:'Şönil, velür ve goblen seccadeler; cep seccadesi ve çocuk seccadesi.'},
 {ad:'Tespih ve Zikirmatik',gorsel:'assets/g/kat-tesbih.jpg',acik:'Kuka, kehribar ve doğal taş tespihler; sesli ve pusulalı zikirmatikler.'},
 {ad:"Kur'an-ı Kerim, Kitap ve Rahle",gorsel:'assets/g/kat-kuran.jpg',acik:'Kur\'an-ı Kerim, Enam-ı Şerif, hatim setleri, ilmihal ve ahşap rahleler.'},
 {ad:'Koku, Kolonya ve Esans',gorsel:'assets/g/kat-koku.jpg',acik:'Esans, kolonya, oda ve araç kokuları, difüzör ve buhurdanlıklar.'},
 {ad:'Hurma, Zemzem ve İkramlık',gorsel:'assets/g/kat-hurma.jpg',acik:'Acve, Safavi ve Mebrum hurmalar; zemzem takımları ve hurmalı ikramlıklar.'},
 {ad:'Hediyelik ve Dekoratif',gorsel:'assets/g/kat-hediyelik.jpg',acik:'Kâbe maketleri, bibloları, duvar saatleri, çerçeveler ve sadaka kutuları.'}
];
/* Örnek ürünler — gerçek liste gelince değişecek. İsteğe bağlı kadraj: görselin hangi bölümü görünsün ('50% 30%') */
const URUNLER=window.URUNLER||[
 {id:'ihram-havlu',ad:'Havlu İhram Takımı',fiyat:450,kat:'Hac Umre Kıyafetleri',gorsel:'assets/u/ihram.jpg',acik:'Pamuklu, nefes alan iki parça havlu ihram.'},
 {id:'ferace',ad:'Umre Feracesi',fiyat:900,kat:'Hac Umre Kıyafetleri',gorsel:'assets/u/ferace.jpg',acik:'Hafif, bol kesim ve terletmeyen kumaş.'},
 {id:'esarp',ad:'Pamuklu Eşarp ve Bone',fiyat:250,kat:'Hac Umre Kıyafetleri',gorsel:'assets/u/esarp.jpg',acik:'Nefes alan pamuklu eşarp ve bone takımı.'},
 {id:'ihram-kemer',ad:'İhram Kemeri',fiyat:180,kat:'Hac Umre Malzemeleri',gorsel:'assets/u/kemer.jpg',acik:'Fermuarlı cepli, ayarlanabilir kemer.'},
 {id:'terlik',ad:'İhram Terliği',fiyat:220,kat:'Hac Umre Malzemeleri',gorsel:'assets/u/terlik.jpg',acik:'Ayak üstü ve topuğu açık, cırt bantla ayarlanır, kaymaz taban.'},
 {id:'bel-cantasi',ad:'Boyun Çantası',fiyat:280,kat:'Hac Umre Malzemeleri',gorsel:'assets/u/canta.jpg',acik:'Pasaport ve para için fermuarlı, ince çanta.'},
 {id:'kokusuz-sabun',ad:'Kokusuz Bakım Seti',fiyat:200,kat:'Hac Umre Malzemeleri',gorsel:'assets/u/bakim.jpg',acik:'İhramlıyken kullanılabilen kokusuz sabun, şampuan ve ıslak mendil.'},
 {id:'misvak',ad:'Misvak',fiyat:60,kat:'Hac Umre Malzemeleri',gorsel:'assets/u/misvak.jpg',acik:'Doğal erak ağacından misvak.'},
 {id:'seccade',ad:'Seyahat Seccadesi',fiyat:300,kat:'İslami Hediyelik',gorsel:'assets/u/seccade.jpg',acik:'Katlanır, hafif cep seccadesi.'},
 {id:'tesbih',ad:'Tespih',fiyat:120,kat:'İslami Hediyelik',gorsel:'assets/u/tesbih.jpg',acik:'33\'lük, püsküllü tespih.'},
 {id:'zikirmatik',ad:'Zikirmatik',fiyat:90,kat:'İslami Hediyelik',gorsel:'assets/u/zikirmatik.jpg',acik:'Parmağa takılan dijital sayaç.'},
 {id:'hurma',ad:'Medine Hurması 1 kg',fiyat:650,kat:'Hurma ve Zemzem',gorsel:'assets/u/hurma.jpg',acik:'Seçme Medine hurması.'},
 {id:'zemzem',ad:'Zemzem 5 L',fiyat:400,kat:'Hurma ve Zemzem',gorsel:'assets/u/zemzem.jpg',acik:'Dönüş ikramları için zemzem.'}
];
const TL=n=>n.toLocaleString('tr-TR')+' ₺';
/* Görseller WebP olarak sunulur; açılamazsa aynı adlı JPG'ye düşülür */
const resim=y=>/^assets\/(u|g)\/[^/]+\.jpg$/.test(y||'')?y.replace(/\.jpg$/,'.webp'):y;
const RESIM_YEDEK=`onerror="this.onerror=null;this.src=this.src.replace(/\\.webp$/,'.jpg')"`;
/* Kartlarda ve ızgaralarda telefon boyutundaki kopya (en uzun kenar 700px) kullanılır;
   büyütme penceresinde tam boy görsel açılır. Kopyalar tools/kucuk_gorsel.py ile üretilir. */
const kucuk=y=>/^assets\/(u|g)\/[^/]+\.(webp|jpg|jpeg|png)$/i.test(y||'')
 ? y.replace(/^assets\/(u|g)\//,'assets/$1/k/').replace(/\.(jpg|jpeg|png)$/i,'.webp') : y;
/* Telefon ızgarası için daha da küçük kopya (en uzun kenar 400px, ~15 KB).
   Kartlar <picture> ile telefonda bunu, masaüstünde k/ kopyasını indirir;
   tam boy görsel yalnızca ürüne girilince açılır. */
const mini=y=>/^assets\/(u|g)\/[^/]+\.(webp|jpg|jpeg|png)$/i.test(y||'')
 ? y.replace(/^assets\/(u|g)\//,'assets/$1/m/').replace(/\.(jpg|jpeg|png)$/i,'.webp') : y;
/* Görsel açılamazsa sırayla yedeklere düşer: tam boy → yedeğin küçüğü → yedeğin tam boyu */
function gorselYedek(img){
 const kalan=(img.dataset.yedekler||'').split('|').filter(Boolean);
 if(!kalan.length){img.onerror=null;return}
 img.dataset.yedekler=kalan.slice(1).join('|');
 /* <picture> içindeyse önce boy seçenekleri kalkmalı, yoksa yeni src yok sayılır */
 const p=img.parentElement;
 if(p&&p.tagName==='PICTURE')p.querySelectorAll('source').forEach(k=>k.remove());
 img.removeAttribute('srcset');
 img.src=kalan[0];
}
/* Ziyaretçi olayları: Umami Cloud (çerezsiz, kişisel veri yok). Panel: cloud.umami.is.
   olay('Ad',{ozellik}) sayaç henüz yüklenmediyse sırada bekler; reklam engelleyici sayacı
   engellerse sessizce düşer, siteyi hiç etkilemez. */
const _olaySira=[];
function olay(ad,veri,ek){sayac(ad,veri&&Object.values(veri)[0],ek);try{if(window.umami&&umami.track)umami.track(ad,veri);else if(_olaySira.length<30)_olaySira.push([ad,veri])}catch(e){}}
(()=>{let n=0;const bosalt=()=>{if(window.umami&&umami.track){_olaySira.splice(0).forEach(([a,v])=>{try{umami.track(a,v)}catch(e){}})}else if(++n<15)setTimeout(bosalt,1000)};
 addEventListener('load',bosalt)})();
const SAYFA_ADI=({'':'Ana sayfa',index:'Ana sayfa',urunler:'Ürünler',tablolar:'Tablolar',iletisim:'İletişim',tur:'Dijital tur',sepet:'Sepet',siparis:'Sipariş','siparis-onay':'Sipariş onayı'})[location.pathname.split('/').pop().replace(/\.html$/,'')]||location.pathname;
/* Kendi sayacımız: Cloudflare hesabındaki küçük bir Worker (kaynak: analiz-sayac/), istanbulhacumre.com/analiz
   sayfasını besler. Çerez yok; yalnız gerçek sitede ve beş müşteri sayfasında çalışır. Sayfa açıkken dakikada
   bir "nabız" gider: /analiz'deki "Şu an sitede" sayısı buradan gelir. */
const SAYAC='https://hacumre-analiz.analiz-sayac.workers.dev/o';
const CIHAZ=(()=>{const u=navigator.userAgent;
 if(/iPad|Tablet|PlayBook|Silk/i.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)||(/Android/i.test(u)&&!/Mobile/i.test(u)))return'Tablet';
 return /Mobi|iPhone|iPod|Android/i.test(u)?'Telefon':'Bilgisayar'})();
function sayac(a,d,ek){
 if(!/^(www\.)?istanbulhacumre\.com$/.test(location.hostname)||SAYFA_ADI.charAt(0)==='/')return;
 try{const b=JSON.stringify(Object.assign({a,s:SAYFA_ADI,c:CIHAZ,d:d==null?undefined:String(d)},ek));
  if(!(navigator.sendBeacon&&navigator.sendBeacon(SAYAC,b)))fetch(SAYAC,{method:'POST',body:b,keepalive:true,mode:'no-cors'})}catch(e){}}
sayac('Sayfa görüntülendi');
setInterval(()=>{if(!document.hidden)sayac('Nabız')},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sayac('Nabız')});
/* Sitedeki her WhatsApp bağlantısı (sağ alttaki düğme, alt bilgi, iletişim). Kendi olayını
   ayrıca gönderen bağlantılar data-olay-yok taşır. */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href*="wa.me/"]');
 if(a&&!a.hasAttribute('data-olay-yok'))olay("WhatsApp'a tıklandı",{sayfa:SAYFA_ADI})},true);
/* Site üyeliği: oturum tarayıcının yerel deposunda (hu_oturum); çerez yok. Sunucu: analiz-sayac/src/hesap.js */
const HESAP_API='https://hacumre-analiz.analiz-sayac.workers.dev/hesap';
const Hesap={
 oturum(){try{return localStorage.getItem('hu_oturum')}catch(e){return null}},
 uye(){try{return JSON.parse(localStorage.getItem('hu_uye')||'null')}catch(e){return null}},
 kaydet(o,u){try{if(o)localStorage.setItem('hu_oturum',o);localStorage.setItem('hu_uye',JSON.stringify(u))}catch(e){}Hesap.ikon()},
 temizle(){try{localStorage.removeItem('hu_oturum');localStorage.removeItem('hu_uye')}catch(e){}Hesap.ikon()},
 async istek(yol,govde){const o=Hesap.oturum();
  const r=await fetch(HESAP_API+yol,{method:govde?'POST':'GET',headers:Object.assign(govde?{'Content-Type':'application/json'}:{},o?{Authorization:'Bearer '+o}:{}),body:govde?JSON.stringify(govde):undefined});
  const j=await r.json().catch(()=>({}));if(r.status===401&&o&&!/^\/(giris|kayit)$/.test(yol))Hesap.temizle();
  if(!r.ok){const e=new Error(j.hata||'İşlem şu an yapılamadı.');e.durum=r.status;throw e}return j},
 ikon(){const u=Hesap.oturum()&&Hesap.uye();document.querySelectorAll('.hesap-ikon').forEach(a=>{a.href=u?'hesabim.html':'giris.html';
  a.setAttribute('aria-label',u?'Hesabım':'Giriş yap ya da üye ol');a.title=u?'Hesabım':'Giriş yap / Üye ol';a.classList.toggle('girisli',!!u);
  const y=a.querySelector('.hy');if(y)y.textContent=u?'Hesabım':'Giriş yap'})}
};
const KISI_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.8-3.8 3.6-6 7.2-6s6.4 2.2 7.2 6"/></svg>';
const depo={al(k,v){try{return JSON.parse(localStorage.getItem(k)||v)}catch(e){return JSON.parse(v)}},yaz(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const WA_SVG='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.3 5.2 4.6 1.9.8 2.7.9 3.6.7.6-.1 1.9-.8 2.1-1.5.3-.7.3-1.3.2-1.5l-.2-.3z"/></svg>';
const OYNAT_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.4 5.2v13.6a1 1 0 0 0 1.53.85l10.7-6.8a1 1 0 0 0 0-1.7L9.93 4.35A1 1 0 0 0 8.4 5.2z"/></svg>';
const FILM = {video:'assets/tanitim/film.mp4', videoM:'assets/tanitim/film-m.mp4', kapak:'assets/tanitim/kapak.webp', sure:'1:38'};
let _filmKat=null,_filmVid=null,_filmOdak=null;
function filmKur(){
 if(_filmKat)return;
 _filmKat=document.createElement('div');_filmKat.className='film-kat';
 _filmKat.setAttribute('role','dialog');_filmKat.setAttribute('aria-modal','true');
 _filmKat.setAttribute('aria-label','İstanbul Hac Umre tanıtım filmi');
 _filmKat.innerHTML='<button class="film-kapat" type="button" aria-label="Kapat"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'+
  '<video playsinline controls preload="none" poster="'+FILM.kapak+'"><source src="'+(innerWidth<=720?FILM.videoM:FILM.video)+'" type="video/mp4">Tarayıcınız videoyu oynatamıyor.</video>';
 _filmVid=_filmKat.querySelector('video');
 _filmKat.addEventListener('click',e=>{if(e.target===_filmKat)filmKapat()});
 _filmKat.querySelector('.film-kapat').addEventListener('click',filmKapat);
 _filmVid.addEventListener('playing',()=>{if(!_filmVid._sayildi){_filmVid._sayildi=1;olay('Tanıtım filmi başladı')}});
 _filmVid.addEventListener('ended',()=>{olay('Tanıtım filmi sonuna kadar izlendi');filmKapat()});
 document.body.append(_filmKat);
}
function filmAc(){
 filmKur();_filmOdak=document.activeElement;
 document.documentElement.classList.add('kilit');try{lenis&&lenis.stop()}catch(e){}
 requestAnimationFrame(()=>{_filmKat.classList.add('acik');
  const o=_filmVid.play();if(o&&o.catch)o.catch(()=>{});
  _filmKat.querySelector('.film-kapat').focus()});
}
function filmKapat(){
 if(!_filmKat||!_filmKat.classList.contains('acik'))return;
 _filmKat.classList.remove('acik');try{_filmVid.pause()}catch(e){}
 document.documentElement.classList.remove('kilit');try{lenis&&lenis.start()}catch(e){}
 if(_filmOdak&&_filmOdak.focus)_filmOdak.focus();
}
/* Canlı yayınlar: Mescid-i Haram'dan (Kâbe-i Muazzama) Suudi Kur'an-ı Kerim kanalının, Mescid-i
   Nebevî'den Suudi Sünnet kanalının 24 saatlik yayını. Katmanın üstünden ikisi arasında geçilir.
   1) Önce kendi oynatıcımızda m3u8 (HLS) akışı açılır. Adres win.holol.com: yayınları yıllardır
      aktaran özel bir Suudi sunucu; resmî ya da izinli bir kaynak değil, her an kapanabilir.
      Safari ve iPhone akışı kendisi oynatır; diğer tarayıcılarda düğmeye basılınca hls.js yüklenir.
   2) Akış hata verirse ya da 12 sn içinde görüntü gelmezse resmî YouTube kanalına geçilir
      (@SaudiQuranTv, @SaudiSunnahTv). YouTube kanal adresiyle gömmeyi kaldırdığı için yayın
      video kimliğiyle gömülür; kanal yayını yeniden başlatırsa kimlik değişir. Güncel kimlik:
      aşağıdaki yt adresi açılınca adres çubuğundaki ?v= değeri (ytVideo'ya yazılır).
   3) O da açılmazsa "YouTube'da canlı izleyin" düğmesi çıkar.
   Oynatıcı yalnız düğmeye basılınca yüklenir, kapanınca kaldırılır: sayfa açılışı yavaşlamaz,
   arka planda yayın akıp veri harcamaz. */
const CANLI={
 hlsjs:'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.light.min.js',
 hlsjsSri:'sha384-0bYHYkbmOP6iiZzFtBJL9Ox92c1iYZ+IaqCJDK+gitswr+vB5aTlwLZC16yyAzdh',
 bekle:12000,
 yerler:{
  mekke:{ad:'Kâbe-i Muazzama',etiket:'Mekke-i Mükerreme',kapak:'assets/g/k/kabe3.webp',
   m3u8:'https://win.holol.com/live/quran/playlist.m3u8',
   ytVideo:'IsJTAdC3-Jw',
   yt:'https://www.youtube.com/@SaudiQuranTv/live',
   alt:'Mescid-i Haram, Mekke-i Mükerreme · Suudi Kur\'an-ı Kerim kanalı'},
  medine:{ad:'Mescid-i Nebevî',etiket:'Medine-i Münevvere',kapak:'assets/g/k/medine.webp',
   m3u8:'https://win.holol.com/live/sunnah/playlist.m3u8',
   ytVideo:'10aUPlTW8wQ',
   yt:'https://www.youtube.com/@SaudiSunnahTv/live',
   alt:'Mescid-i Nebevî, Medine-i Münevvere · Suudi Sünnet kanalı'}}};
/* _canliSira: her açılış, geçiş ve kapanışta artar; eski açılıştan geç gelen geri çağrılar yok sayılır */
let _canliKat=null,_canliOdak=null,_canliSira=0,_canliHls=null,_hlsYuk=null,_ytYuk=null,_canliYer='mekke',_canliGecmis=false;
function betikYukle(src,sri){return new Promise((ok,hata)=>{
 const s=document.createElement('script');s.src=src;if(sri){s.integrity=sri;s.crossOrigin='anonymous'}
 s.onload=ok;s.onerror=()=>{s.remove();hata()};document.head.append(s)})}
function hlsYukle(){
 if(window.Hls)return Promise.resolve();
 if(!_hlsYuk)_hlsYuk=betikYukle(CANLI.hlsjs,CANLI.hlsjsSri).catch(e=>{_hlsYuk=null;throw e});
 return _hlsYuk;
}
function ytYukle(){
 if(window.YT&&YT.Player)return Promise.resolve();
 if(!_ytYuk)_ytYuk=new Promise((ok,hata)=>{
  const once=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{if(once)once();ok()};
  betikYukle('https://www.youtube.com/iframe_api').catch(()=>{_ytYuk=null;hata()})});
 return _ytYuk;
}
function canliTemizle(kutu){
 if(_canliHls){try{_canliHls.destroy()}catch(e){}_canliHls=null}
 const v=kutu.querySelector('video');
 if(v){try{v.pause()}catch(e){}v.removeAttribute('src');try{v.load()}catch(e){}}
 kutu.innerHTML='';
}
/* 1. adım: m3u8 akışı */
function canliHls(kutu,sira,y){
 let zaman=0,gecti=false;
 const gec=()=>{if(gecti||sira!==_canliSira)return;gecti=true;clearTimeout(zaman);canliTemizle(kutu);canliYt(kutu,sira,y)};
 kutu.innerHTML='<video playsinline controls autoplay preload="auto" aria-label="'+y.ad+' canlı yayını"></video>';
 const v=kutu.firstChild;
 zaman=setTimeout(gec,CANLI.bekle);
 v.addEventListener('loadeddata',()=>clearTimeout(zaman),{once:true});
 /* tarayıcı sesli başlatmaya izin vermezse sessiz başlar; ses oynatıcıdan açılır */
 const oynat=()=>{const o=v.play();if(o&&o.catch)o.catch(()=>{v.muted=true;v.play().catch(()=>{})})};
 if(v.canPlayType('application/vnd.apple.mpegurl')){
  v.addEventListener('error',gec);v.src=y.m3u8;oynat();return}
 hlsYukle().then(()=>{
  if(gecti||sira!==_canliSira)return;
  if(!Hls.isSupported()){gec();return}
  const h=_canliHls=new Hls({maxBufferLength:20});
  /* yayın sırasında akış koparsa da (kurtarılamayan hata) YouTube'a geçilir */
  h.on(Hls.Events.ERROR,(e,d)=>{if(d.fatal)gec()});
  h.on(Hls.Events.MANIFEST_PARSED,oynat);
  h.loadSource(y.m3u8);h.attachMedia(v);
 },gec);
}
/* 2. adım: resmî YouTube yayını */
function canliYt(kutu,sira,y){
 kutu.innerHTML='<div></div>';
 ytYukle().then(()=>{
  if(sira!==_canliSira)return;
  new YT.Player(kutu.firstChild,{host:'https://www.youtube-nocookie.com',videoId:y.ytVideo,
   playerVars:{autoplay:1,playsinline:1,rel:0,hl:'tr'},
   events:{onError:()=>{if(sira===_canliSira)canliYedek(kutu,y)}}});
 },()=>{if(sira===_canliSira)canliYedek(kutu,y)});
}
/* 3. adım: YouTube'a yönlendiren kart */
function canliYedek(kutu,y){
 kutu.innerHTML='<div class="canli-yedek"><p>Canlı yayın şu an sitemizde açılamadı.<br>Aynı yayını YouTube\'da izleyebilirsiniz.</p>'+
  '<a class="btn altin" href="'+y.yt+'" target="_blank" rel="noopener">YouTube\'da canlı izleyin</a></div>';
}
/* Seçili yayını başlatır; açılışta ve katmandaki Mekke/Medine geçişinde tıklamanın içinde çağrılır */
function canliBaslat(yer){
 const y=CANLI.yerler[yer]||CANLI.yerler.mekke;_canliYer=CANLI.yerler[yer]?yer:'mekke';
 _canliKat.setAttribute('aria-label',y.ad+' canlı yayını');
 _canliKat.querySelectorAll('[data-yer]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.yer===_canliYer?'true':'false'));
 _canliKat.querySelector('.canli-yazi').textContent=y.alt;
 _canliKat.querySelector('.canli-alt a').href=y.yt;
 const kutu=_canliKat.querySelector('.canli-oynatici');
 _canliSira++;canliTemizle(kutu);canliHls(kutu,_canliSira,y);
 olay('Canlı yayın açıldı',{yer:_canliYer==='medine'?'Medine':'Mekke'});
 /* telefonun kilit ekranında ve bildirimde yayının adı ve fotoğrafı görünür */
 if('mediaSession' in navigator&&window.MediaMetadata){try{navigator.mediaSession.metadata=new MediaMetadata({
  title:y.ad+' · Canlı yayın',artist:y.alt.split(' · ')[0],album:'İstanbul Hac Umre Hediyelik',
  artwork:[{src:new URL(y.kapak,location.href).href,sizes:'700x394',type:'image/webp'}]})}catch(e){}}
}
function canliAc(e){
 if(!_canliKat){
  _canliKat=document.createElement('div');_canliKat.className='film-kat canli-kat';
  _canliKat.setAttribute('role','dialog');_canliKat.setAttribute('aria-modal','true');
  const sec=Object.keys(CANLI.yerler).map(k=>'<button type="button" data-yer="'+k+'" aria-pressed="false">'+CANLI.yerler[k].etiket+'</button>').join('');
  _canliKat.innerHTML='<button class="film-kapat" type="button" aria-label="Kapat"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'+
   '<div class="canli-cerceve"><div class="canli-sec" role="group" aria-label="Canlı yayın seçin">'+sec+'</div><div class="canli-oynatici"></div>'+
   '<p class="canli-alt"><span><i class="canli-nokta" aria-hidden="true"></i><span class="canli-yazi"></span></span>'+
   '<a href="#" target="_blank" rel="noopener">Açılmazsa YouTube\'da izleyin</a></p></div>';
  _canliKat.addEventListener('click',e=>{if(e.target===_canliKat)canliKapat()});
  _canliKat.querySelector('.film-kapat').addEventListener('click',canliKapat);
  _canliKat.querySelectorAll('[data-yer]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.yer!==_canliYer)canliBaslat(b.dataset.yer)}));
  document.body.append(_canliKat);
 }
 _canliOdak=document.activeElement;
 /* tıklamanın içinde başlatılır: iPhone sesli oynatmaya yalnız böyle izin verir */
 canliBaslat(e&&e.currentTarget&&e.currentTarget.dataset?e.currentTarget.dataset.canli:'mekke');
 /* telefondaki geri tuşu (ve geri hareketi) sayfadan çıkmak yerine yayını kapatsın */
 if(!_canliGecmis){try{history.pushState({canli:1},'');_canliGecmis=true}catch(e){}}
 document.documentElement.classList.add('kilit');try{lenis&&lenis.stop()}catch(e){}
 requestAnimationFrame(()=>{_canliKat.classList.add('acik');_canliKat.querySelector('.film-kapat').focus()});
}
function canliKapat(){
 if(!_canliKat||!_canliKat.classList.contains('acik'))return;
 _canliKat.classList.remove('acik');
 /* oynatıcıyı hemen kaldır ki yayın arka planda akıp veri harcamasın */
 _canliSira++;canliTemizle(_canliKat.querySelector('.canli-oynatici'));
 if('mediaSession' in navigator){try{navigator.mediaSession.metadata=null}catch(e){}}
 document.documentElement.classList.remove('kilit');try{lenis&&lenis.start()}catch(e){}
 if(_canliOdak&&_canliOdak.focus)_canliOdak.focus();
 /* X, Esc ya da boşluğa dokunarak kapandıysa açılışta eklenen geçmiş adımı geri alınır */
 if(_canliGecmis){_canliGecmis=false;try{history.back()}catch(e){}}
}
addEventListener('popstate',()=>{if(_canliGecmis){_canliGecmis=false;canliKapat()}});
addEventListener('keydown',e=>{if(e.key==='Escape'){filmKapat();canliKapat()}});
/* Sepet tutarı: sepet bu sekmede şimdiye kadarki en yüksek tutarını aştığında (art arda
   tıklamalar 1,5 sn beklenip tek kayıt olur) /analiz'deki "oluşturulan en yüksek sepet" için gider. */
let _sepetBekle=null;
function sepetTutarIzle(){clearTimeout(_sepetBekle);_sepetBekle=setTimeout(()=>{try{
 if(typeof URUNLER==='undefined')return;const t=Sepet.toplam();let en=0;try{en=+sessionStorage.getItem('hu-sepet-en')||0}catch(e){}
 if(t>en){try{sessionStorage.setItem('hu-sepet-en',t)}catch(e){}sayac('Sepet tutarı',Sepet.cesit(),{t,x:Sepet.icerik()})}}catch(e){}},1500)}
/* Sepet */
const Sepet={
 al(){return depo.al('hu_sepet','{}')},
 yaz(s){depo.yaz('hu_sepet',s);Sepet.ciz();document.dispatchEvent(new CustomEvent('sepet'));sepetTutarIzle()},
 ekle(id,n=1){const s=Sepet.al(),once=s[id]||0;s[id]=once+n;if(s[id]<=0)delete s[id];Sepet.yaz(s);
  if(!once&&n>0){const u=typeof URUNLER!=='undefined'&&URUNLER.find(x=>x.id===id);olay('Sepete eklendi',{urun:u?u.ad:id})}},
 kaldir(id){const s=Sepet.al();delete s[id];Sepet.yaz(s)},
 bosalt(){Sepet.yaz({})},
 adet(id){return Sepet.al()[id]||0},
 sayi(){return Object.values(Sepet.al()).reduce((a,b)=>a+b,0)},
 cesit(){return Sepet.kalemler().length},
 kalemler(){const s=Sepet.al();return Object.keys(s).map(id=>({u:URUNLER.find(u=>u.id===id),n:s[id]})).filter(k=>k.u)},
 toplam(){return Sepet.kalemler().reduce((a,{u,n})=>a+u.fiyat*n,0)},
 ozet(){const c=Sepet.cesit(),n=Sepet.sayi();return c===n?`${n} ürün`:`${c} çeşit · ${n} adet`},
 kargo(magazadan){const t=Sepet.toplam();return magazadan||!t||t>=YASAL.ucretsizSinir?0:YASAL.kargo},
 genelToplam(magazadan){return Sepet.toplam()+Sepet.kargo(magazadan)},
 waMetin(){const k=Sepet.kalemler();let t='Merhaba, sitenizdeki sepetimdeki ürünler hakkında bilgi almak istiyorum:\n\n';
  k.forEach(({u,n})=>{t+=`• ${u.ad} × ${n} — ${TL(u.fiyat*n)}\n`});
  const kg=Sepet.kargo();
  return t+`\nAra toplam: ${TL(Sepet.toplam())}\nKargo: ${kg?TL(kg)+' (mağazadan teslimde ücretsiz)':'Ücretsiz'}\nToplam (KDV dahil): ${TL(Sepet.genelToplam())}`},
 icerik(){return Sepet.kalemler().map(({u,n})=>u.ad+' ×'+n).join(', ').slice(0,500)},
 gonder(){
  olay("Sepet WhatsApp'tan gönderildi",{cesit:Sepet.cesit()},{t:Sepet.toplam(),x:Sepet.icerik()});window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(Sepet.waMetin()),'_blank','noopener')},
 ciz(){
  const n=Sepet.sayi(),btn=document.querySelector('.sepetbtn');
  if(btn){const b=btn.querySelector('b');if(b.textContent!=String(n)&&n>0){b.classList.remove('yeni');void b.offsetWidth;b.classList.add('yeni')}b.textContent=n;b.classList.toggle('var',n>0);btn.classList.toggle('dolu',n>0);btn.setAttribute('aria-label',n?`Sepetim, ${Sepet.ozet()}`:'Sepetim, boş')}
  const L=document.querySelector('.cekmece .liste');if(!L)return;const k=Sepet.kalemler();
  document.querySelector('.cekmece .alt').hidden=!k.length;
  if(!k.length){
   const urunSayfasi=/urunler\.html/.test(location.pathname);
   L.innerHTML=`<div class="bos"><p>Sepetiniz henüz boş.</p><a class="btn cam" href="urunler.html" ${urunSayfasi?'data-kapat':''}>Ürünlere göz atın</a></div>`;return}
  L.innerHTML=k.map(({u,n})=>`<div class="satir"><img src="${mini(resim(u.gorsel))}" data-tam="${resim(u.gorsel)}" alt="" decoding="async" style="object-position:${u.kadraj||'50% 50%'}" onerror="if(this.dataset.tam){this.src=this.dataset.tam;this.dataset.tam=''}else{this.onerror=null;${u.yedek?`this.src='${u.yedek}'`:`this.src=this.src.replace(/\\.webp$/,'.jpg')`}}"><div class="s-bilgi"><div class="ad">${u.ad}</div><small>${TL(u.fiyat)}</small>
  <button type="button" class="kaldir" data-kaldir="${u.id}">Kaldır</button></div>
  <div class="adet"><button type="button" aria-label="${u.ad} adedini azalt" data-adet="${u.id}" data-d="-1">−</button><b aria-live="polite">${n}</b><button type="button" aria-label="${u.ad} adedini artır" data-adet="${u.id}" data-d="1">+</button></div></div>`).join('');
  document.querySelector('.cekmece .ara-t').textContent=TL(Sepet.toplam());
  const kg=Sepet.kargo();document.querySelector('.cekmece .kargo-t').textContent=kg?TL(kg):'Ücretsiz';
  document.querySelector('.cekmece .toplam b').textContent=TL(Sepet.genelToplam());
  document.querySelector('.cekmece .ozet-sayi').textContent=Sepet.ozet()}
};
function toast(m,eylem){let t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.append(t)}
 t.innerHTML='<span>'+m+'</span>'+(eylem?'<button type="button">'+eylem[0]+'</button>':'');
 if(eylem)t.querySelector('button').onclick=eylem[1];
 t.classList.add('on');clearTimeout(t._z);t._z=setTimeout(()=>t.classList.remove('on'),2600)}
/* Çantanın çevresinde altın ışık halkası (zıplama yerine) */
function parlat(e){if(!e)return;e.classList.add('isil');e.classList.remove('parla');void e.offsetWidth;e.classList.add('parla')}
/* Ürün görseli kavis çizerek sepete uçar, sepetin ağzına gelince içine düşer
   (alt kenarı sepetin ağzında kaybolur), sepet hafifçe parlar. Görünür bir sepet
   hedefi (örneğin Ürünlerimiz'deki alt çubuk) varsa oraya, yoksa köşedeki düğmeye. */
function sepeteUcur(kaynak,zorHedef){
 const adaylar=[...document.querySelectorAll('[data-sepet-hedef],.sepetbtn')]
  .filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&s.visibility!=='hidden'&&+s.opacity>.3&&r.bottom>0&&r.top<innerHeight});
 const hedef=zorHedef||adaylar[0];if(!hedef||!kaynak)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){parlat(hedef);return}
 const a=kaynak.getBoundingClientRect(),b=hedef.getBoundingClientRect();
 const k=document.createElement('img');k.src=kaynak.currentSrc||kaynak.src;k.className='ucan';k.alt='';
 if(kaynak.style.objectPosition)k.style.objectPosition=kaynak.style.objectPosition;
 const s=Math.min(a.width,a.height,150);
 Object.assign(k.style,{left:(a.left+a.width/2-s/2)+'px',top:(a.top+a.height/2-s/2)+'px',width:s+'px',height:s+'px'});
 document.body.append(k);
 /* Sepetin yeri uçuş sırasında değişebilir (çubuk genişliği yumuşakça değişirken),
    bu yüzden hedef her karede yeniden okunur: görsel her zaman tam sepetin ağzına düşer. */
 const ax=a.left+a.width/2, ay=a.top+a.height/2, SURE=860, T1=.78;
 const ez=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2, ici=t=>t*t*t;
 const t0=performance.now();
 const bitti=()=>{k.remove();
  const h=hedef.isConnected?hedef:(document.querySelector('[data-sepet-hedef]')||hedef);
  parlat(h);
  /* sepet ürünü "yakalar": ikon bir an hafifçe aşağı iner ve geri gelir */
  const ik=h.querySelector('svg')||h;
  ik.animate([{transform:'none'},{transform:'translateY(2px) scale(.94)'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.3,.7,.3,1)'});
  const say=h.querySelector('.c-say,b');
  if(say)say.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:360,delay:60,easing:'cubic-bezier(.3,.7,.3,1)'});
 };
 const kare=an=>{
  const t=Math.min(1,(an-t0)/SURE);
  const hb=(hedef.isConnected?hedef:(document.querySelector('[data-sepet-hedef]')||hedef)).getBoundingClientRect();
  const e=Math.max(.06,hb.width*.38/s), mx=hb.left+hb.width/2, agiz=hb.top+hb.height*.44;
  const ustY=agiz-s*e/2;                       // görselin alt kenarı sepetin ağzında
  let x,y,sc,kes=0;
  if(t<T1){const u=ez(t/T1),kavis=Math.min(160,Math.max(70,Math.abs(mx-ax)*.25+60));
   const px=(ax+mx)/2, py=Math.min(ay,ustY)-kavis;                    // kavisin tepe noktası
   x=(1-u)*(1-u)*ax+2*(1-u)*u*px+u*u*mx; y=(1-u)*(1-u)*ay+2*(1-u)*u*py+u*u*ustY;
   sc=1+(e-1)*Math.min(1,u*1.15)}
  else{const u=ici((t-T1)/(1-T1));x=mx;sc=e;y=ustY+u*s*e;kes=u*100}  // aşağı inerken alt kısmı ağızda kaybolur
  k.style.transform=`translate(${x-ax}px,${y-ay}px) scale(${sc})`;
  k.style.clipPath=`inset(0 0 ${kes}% 0 round ${14+16*Math.min(1,t/T1)}%)`;
  if(t<1)requestAnimationFrame(kare);else bitti()};
 requestAnimationFrame(kare);
}
let _oncekiOdak=null;
function cekmeceAc(){const c=document.querySelector('.cekmece');if(!c)return;_oncekiOdak=document.activeElement;c.classList.add('acik');c.querySelector('.pan').setAttribute('aria-hidden','false');
 document.documentElement.classList.add('kilit');try{lenis&&lenis.stop()}catch(e){}
 setTimeout(()=>c.querySelector('.kapat').focus(),60)}
function cekmeceKapat(){const c=document.querySelector('.cekmece');if(!c||!c.classList.contains('acik'))return;c.classList.remove('acik');c.querySelector('.pan').setAttribute('aria-hidden','true');
 document.documentElement.classList.remove('kilit');try{lenis&&lenis.start()}catch(e){}
 if(_oncekiOdak&&_oncekiOdak.focus)_oncekiOdak.focus()}
/* Altbilgi bağlantılarının yanındaki küçük altın ikonlar (tek çizgi ailesi) */
const F_IKON={
 ev:'<path d="M3.6 10.4 12 4l8.4 6.4"/><path d="M5.7 9.4V19a.9.9 0 0 0 .9.9h3.3v-4.6h4.2v4.6h3.3a.9.9 0 0 0 .9-.9V9.4"/>',
 canta:'<path d="M5 7h14l-1.5 12h-11z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
 kisi:'<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.8-3.8 3.6-6 7.2-6s6.4 2.2 7.2 6"/>',
 cerceve:'<rect x="4" y="4" width="16" height="16" rx="1.5"/><rect x="7.5" y="7.5" width="9" height="9" rx=".8"/>',
 kabe:'<path d="M4 8.5 12 5l8 3.5v9L12 21l-8-3.5z"/><path d="M4 11.5l8 3.5 8-3.5"/>',
 konum:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
 tel:'<path d="M6.6 3.6a1.6 1.6 0 0 1 2.2.6l1.4 2.5a1.6 1.6 0 0 1-.4 2l-1 .9a9.4 9.4 0 0 0 4.1 4.1l.9-1a1.6 1.6 0 0 1 2-.4l2.5 1.4a1.6 1.6 0 0 1 .6 2.2l-.8 1.4a2.6 2.6 0 0 1-2.9 1.2C9.8 19 5 14.2 3.6 8.4a2.6 2.6 0 0 1 1.2-2.9z"/>',
 wa:'<path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6z"/><path d="M9.3 9.2c.3 1.9 1.6 3.4 3.5 4.1l1-1 1.6.8-.3 1.2c-2.8.3-6-2.6-6.2-5.3l1.2-.4.8 1.5z"/>',
 insta:'<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.6" cy="7.4" r=".6" fill="currentColor"/>'
};
const fl=(href,ik,ad,dis)=>`<a href="${href}"${dis?' target="_blank" rel="noopener"':''}><svg class="f-ik" viewBox="0 0 24 24" aria-hidden="true">${F_IKON[ik]}</svg><span>${ad}</span></a>`;
/* Menü, çekmece, sabit WhatsApp ve altbilgi */
function kabuk(aktif){
 const nav=document.createElement('nav');nav.className='nav';nav.setAttribute('aria-label','Ana menü');
 const on=k=>aktif===k?' class="on" aria-current="page"':'';
 nav.innerHTML=`<a class="logo" href="index.html" aria-label="${MAGAZA.ad}, ana sayfa"><img src="assets/logo-nav.png" alt="" width="128" height="31"></a>
 <a href="index.html" class="ev${aktif==='ana'?' on':''}"${aktif==='ana'?' aria-current="page"':''} aria-label="Ana sayfa" title="Ana sayfa"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.6 10.4 12 4l8.4 6.4"/><path d="M5.7 9.4V19a.9.9 0 0 0 .9.9h3.3v-4.6h4.2v4.6h3.3a.9.9 0 0 0 .9-.9V9.4"/></svg><span class="uzun">Ana Sayfa</span></a>
 <a href="urunler.html" class="magaza${aktif==='urun'?' on':''}"${aktif==='urun'?' aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>Mağaza</a>
 <a href="tablolar.html"${on('tablo')}><span class="uzun">Tablo Eserleri</span><span class="kisa">Tablolar</span></a>
 <a href="iletisim.html"${on('ilet')}>İletişim</a>
 <a href="tur.html" class="tur${aktif==='tur'?' on':''}"${aktif==='tur'?' aria-current="page"':''}>Dijital Tur</a>
 <a href="giris.html" class="hesap-ikon${aktif==='hesap'?' on':''}">${KISI_SVG}<span class="hy">Giriş yap</span></a>`;
 document.body.prepend(nav);
 /* Dijital Tur'a parmak değdiği anda sayfayı önceden getir: dokunup bıraktığında
    sayfa hazır olsun, geçiş anında açılsın. (Sesin kendiliğinden başlaması ayrı
    bir konu: tarayıcı sesi, çalınacağı sayfadaki bir dokunuşa bağlıyor.) */
 if(aktif!=='tur'){
  const tl=nav.querySelector('a[href="tur.html"]');
  if(tl){const getir=()=>{if(tl._on)return;tl._on=1;
    const l=document.createElement('link');l.rel='prefetch';l.href='tur.html';document.head.append(l)};
   ['pointerdown','touchstart','mouseenter'].forEach(t=>tl.addEventListener(t,getir,{once:true,passive:true}))}
 }
 const ml=document.createElement('a');ml.className='mlogo';ml.href='index.html';ml.setAttribute('aria-label',MAGAZA.ad+', ana sayfa');ml.innerHTML='<img src="assets/logo-nav.png" alt="" width="128" height="31">';
 document.body.prepend(ml);
 const mh=document.createElement('a');mh.className='hesap-ikon mhesap';mh.href='giris.html';mh.innerHTML=KISI_SVG;document.body.prepend(mh);Hesap.ikon();
 const gec=document.createElement('a');gec.className='icerige-gec';gec.href='#icerik';gec.textContent='İçeriğe geç';document.body.prepend(gec);
 const ust=()=>{ml.classList.toggle('gizli',scrollY>160);mh.classList.toggle('gizli',scrollY>160)};
 /* Telefonda kabuk: aşağı kaydırırken çekilir, yukarı kaydırınca / başta / sonda döner.
    Böylece menü ve WhatsApp düğmesi okunan metnin üstünü kapatmıyor. */
 let sonY=scrollY,birikim=0,bekle=false;
 const kabukDurum=()=>{
  const y=Math.max(0,scrollY),fark=y-sonY;sonY=y;
  if(innerWidth>720||document.documentElement.classList.contains('kilit')){
   document.body.classList.remove('kabuk-gizli');birikim=0;return}
  const dip=y+innerHeight>=document.documentElement.scrollHeight-80;
  if(y<140||dip){document.body.classList.remove('kabuk-gizli');birikim=0;return}
  birikim=(fark>0)===(birikim>0)?birikim+fark:fark;
  if(birikim>60)document.body.classList.add('kabuk-gizli');
  else if(birikim<-40)document.body.classList.remove('kabuk-gizli')};
 addEventListener('scroll',()=>{ust();if(bekle)return;bekle=true;
  requestAnimationFrame(()=>{kabukDurum();bekle=false})},{passive:true});
 ust();
 /* çekmece */
 const c=document.createElement('div');c.className='cekmece';
 c.innerHTML=`<div class="perde"></div><aside class="pan" role="dialog" aria-modal="true" aria-labelledby="cekmece-baslik" aria-hidden="true" data-lenis-prevent><div class="pan-bas"><h3 id="cekmece-baslik">Sepetim</h3><button type="button" class="kapat" aria-label="Sepeti kapat">×</button></div>
 <p class="pan-not">Siparişinizi sitemizden güvenle tamamlayın: teslimat ve fatura bilgilerinizi girin, kartla (3D Secure) ya da Havale/EFT ile ödeyin.</p>
 <div class="liste"></div>
 <div class="alt"><div class="tutarlar"><div><span>Ara toplam <small class="ozet-sayi"></small></span><b class="ara-t"></b></div>
 <div><span>Kargo</span><b class="kargo-t"></b></div>
 <p class="kargo-not">Kargo ${TL(YASAL.kargo)}; ${TL(YASAL.ucretsizSinir)} ve üzeri siparişlerde ve mağazadan teslimde ücretsiz.</p></div>
 <div class="toplam"><span>Toplam <small>KDV dahil</small></span><b></b></div>
 <a class="btn altin tamamla" href="siparis.html">Siparişi tamamla<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
 <div class="alt-ikili"><a class="btn cam" href="sepet.html">Sepete git</a><button class="btn cam wa-sor" type="button" onclick="Sepet.gonder()">${WA_SVG}WhatsApp'tan sor</button></div>
 <p class="yasal-not">Ödeme adımında Ön Bilgilendirme Formu'nu ve Mesafeli Satış Sözleşmesi'ni onaylayarak siparişinizi tamamlarsınız. <a href="islem-rehberi.html">Nasıl sipariş verilir?</a></p>
 <button class="bosalt" type="button">Sepeti boşalt</button></div></aside>`;
 document.body.append(c);
  c.querySelector('.perde').onclick=cekmeceKapat;c.querySelector('.kapat').onclick=cekmeceKapat;
 const bos=c.querySelector('.bosalt');
 bos.onclick=()=>{if(bos.classList.contains('emin')){bos.classList.remove('emin');bos.textContent='Sepeti boşalt';Sepet.bosalt();c.querySelector('.kapat').focus();return}
  bos.classList.add('emin');bos.textContent='Emin misiniz? Evet, boşalt';clearTimeout(bos._z);bos._z=setTimeout(()=>{bos.classList.remove('emin');bos.textContent='Sepeti boşalt'},4000)};
 c.addEventListener('click',e=>{
  const a=e.target.closest('[data-adet]');
  if(a){const id=a.dataset.adet,d=a.dataset.d;Sepet.ekle(id,+d);
   const ayni=c.querySelector(`[data-adet="${id}"][data-d="${d}"]`)||c.querySelector('[data-adet]')||c.querySelector('.kapat');ayni&&ayni.focus();return}
  const k=e.target.closest('[data-kaldir]');
  if(k){Sepet.kaldir(k.dataset.kaldir);const s=c.querySelector('[data-kaldir]')||c.querySelector('.bos a')||c.querySelector('.kapat');s&&s.focus();return}
  if(e.target.closest('[data-kapat]')){e.preventDefault();cekmeceKapat()}
 });
 addEventListener('keydown',e=>{
  if(!c.classList.contains('acik'))return;
  if(e.key==='Escape'){cekmeceKapat();return}
  if(e.key==='Tab'){const f=[...c.querySelectorAll('button,a[href]')].filter(x=>x.offsetParent!==null);if(!f.length)return;
   const i=f.indexOf(document.activeElement);
   if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus()}
   else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}
 });
 /* çanta düğmesi: menü yerine sağ altta, doluyken görünür */
 const sb=document.createElement('button');sb.type='button';sb.className='sepetbtn sepet-sabit';
 sb.setAttribute('aria-label','Sepetim, boş');
 sb.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 7h14l-1.5 11h-11z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><b aria-hidden="true">0</b>';
 sb.onclick=cekmeceAc;document.body.append(sb);
 /* sabit WhatsApp */
 const wa=document.createElement('a');wa.className='wa-sabit';wa.href='https://wa.me/'+WA+'?text='+encodeURIComponent('Merhaba, sitenizden yazıyorum.');wa.target='_blank';wa.rel='noopener';wa.setAttribute('aria-label',"WhatsApp'tan yazın");
 wa.innerHTML=WA_SVG;document.body.append(wa);
 /* tanıtım filmi düğmesi (WhatsApp'ın üstünde) */
 const fb=document.createElement('button');fb.type='button';fb.className='film-sabit';
 fb.setAttribute('aria-label','Tanıtım filmini izleyin');
 fb.innerHTML='<span class="ipucu">Tanıtım filmi</span>'+OYNAT_SVG;
 fb.addEventListener('click',filmAc);document.body.append(fb);
 /* Bölüm içindeki "tanıtım filmi" düğmeleri (telefonda yüzen düğme yerine bunlar kullanılır) */
 document.querySelectorAll('[data-film]').forEach(b=>b.addEventListener('click',filmAc));
 /* "Kâbe'yi canlı izleyin" düğmeleri */
 document.querySelectorAll('[data-canli]').forEach(b=>b.addEventListener('click',canliAc));
 /* altbilgi */
 const f=document.querySelector('footer.sf');
 if(f){const notlar=[...f.querySelectorAll('.f-not')];
 f.innerHTML=`<div class="f-ust"><div class="f-blok"><a class="f-logo" href="index.html" aria-label="${MAGAZA.ad}, ana sayfa"><img src="assets/logo-alt.png" alt="" width="184" height="44" loading="lazy"></a><p>${MAGAZA.adres}<br>${MAGAZA.saat}</p></div>
 <nav class="f-blok f-menu" aria-label="Alt menü">${fl('index.html','ev','Ana Sayfa')}${fl('urunler.html','canta','Mağaza')}${fl('tablolar.html','cerceve','Tablo Eserleri')}${fl('tur.html','kabe','Dijital Umre Turu')}${fl('iletisim.html','konum','İletişim')}${fl('giris.html','kisi','Üye girişi / Hesabım')}</nav>
 <div class="f-blok f-menu">${fl(MAGAZA.telLink,'tel',MAGAZA.tel)}${fl('https://wa.me/'+WA,'wa','WhatsApp',1)}${fl(MAGAZA.instagram,'insta','Instagram',1)}</div></div>
 <div class="f-yasal"><nav class="f-yasal-menu" aria-label="Yasal bilgiler">${YASAL.sayfalar.map(([a,b])=>`<a href="${a}.html">${b}</a>`).join('')}</nav>
 <div class="f-odeme"><span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>Güvenli ödeme</span><ul class="f-logolar" aria-label="Kabul edilen kartlar ve ödeme altyapısı">
 <li class="vk"><img src="assets/odeme/vakif-katilim.svg" alt="Vakıf Katılım sanal POS" width="99" height="22" loading="lazy"></li>
 <li><img src="assets/odeme/visa.svg" alt="Visa" width="49" height="16" loading="lazy"></li>
 <li class="mc"><img src="assets/odeme/mastercard.svg" alt="Mastercard" width="36" height="22" loading="lazy"></li>
 <li class="troy"><img src="assets/odeme/troy.png" alt="Troy" width="42" height="15" loading="lazy"></li>
 <li class="ds">3D<br>Secure</li><li class="ds">SSL<br>Güvenli</li></ul></div>
 <p class="f-kunye">${YASAL.unvan} · ${YASAL.adres} · MERSİS: ${YASAL.mersis} · Ticaret Sicil No: ${YASAL.sicil} · ${YASAL.vd} V.D. ${YASAL.vkn} · Tel: ${MAGAZA.tel} · E-posta: <a href="mailto:${YASAL.eposta}">${YASAL.eposta}</a>${YASAL.kep?' · KEP: '+YASAL.kep:''}</p></div>
 <div class="f-promo"><a href="https://www.istanbulpromo.com/" target="_blank" rel="noopener"><img src="assets/istanbulpromo-acik.png" alt="İstanbul Promo" width="103" height="52" loading="lazy"><span><b>Kurumsal hediyelik ve promosyon ajansımız</b>Firmanıza özel baskılı hediye ve promosyon ürünleri: istanbulpromo.com ↗</span></a></div>
 <p class="f-telif">© ${new Date().getFullYear()} ${MAGAZA.ad}</p>`;
 notlar.forEach(n=>f.append(n))}
 /* Harita: Google çerezleri ziyaretçi istemeden yüklenmesin diye "Haritayı göster"e basınca yüklenir */
 document.querySelectorAll('.harita iframe[data-src]').forEach(fr=>{const b=document.createElement('button');b.type='button';b.className='harita-ac';
  b.innerHTML="<b>Haritayı göster</b><small>Harita Google Haritalar'dan yüklenir; Google kendi çerezlerini kullanabilir.</small>";
  b.onclick=()=>{fr.src=fr.dataset.src;b.remove()};fr.parentElement.append(b)});
 /* Çerez bilgilendirmesi: sitede izleme çerezi yok, bu yalnız bilgi; bir kez gösterilir */
 try{if(!localStorage.getItem('hu-cerez-bilgi')){const cb=document.createElement('div');cb.className='cerez-bilgi';cb.setAttribute('role','region');cb.setAttribute('aria-label','Çerez bilgilendirmesi');
  cb.innerHTML='<p>Sitemiz reklam ya da takip çerezi kullanmaz; yalnız sepetiniz gibi zorunlu bilgileri tarayıcınızda saklar. <a href="cerez-politikasi.html">Çerez Politikası</a> · <a href="kvkk-aydinlatma-metni.html">KVKK</a></p><button type="button">Tamam</button>';
  cb.querySelector('button').onclick=()=>{try{localStorage.setItem('hu-cerez-bilgi','1')}catch(e){}cb.remove()};document.body.append(cb)}}catch(e){}
 Sepet.ciz();
}
/* Kaydırmayla beliren öğeler hemen, yumuşak kaydırma kütüphane yüklenince */
let lenis=null,yumusakY=scrollY;
function akisKur(){
 const azHareket=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const lenisKur=()=>{if(lenis||azHareket||!window.Lenis)return;
  lenis=new Lenis({lerp:.085,wheelMultiplier:.9,smoothWheel:true});
  const raf=t=>{lenis.raf(t);requestAnimationFrame(raf)};requestAnimationFrame(raf)};
 lenisKur();if(!lenis)addEventListener('load',lenisKur);
 /* Kaydırmaya bağlı ışık ve derinlik döngüsü: kaydırma durunca ve sekme arka plana geçince durur,
    böylece telefonun işlemcisi ve pili boşuna çalışmaz. */
 const metaller=[...document.querySelectorAll('.metal[data-isik]')];
 let calisiyor=false;
 const dongu=()=>{
  if(document.hidden){calisiyor=false;return}
  const hedef=scrollY,fark=hedef-yumusakY,son=Math.abs(fark)<.3;
  yumusakY=son?hedef:yumusakY+fark*.14;
  document.documentElement.style.setProperty('--sy',yumusakY.toFixed(1));
  for(const e of metaller){const r=e.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;
   const p=1-(r.top+r.height)/(innerHeight+r.height);
   e.style.setProperty('--isik',(Math.max(0,Math.min(1,p))*100).toFixed(1)+'%')}
  if(son){calisiyor=false;return}
  requestAnimationFrame(dongu)};
 const uyandir=()=>{if(calisiyor||document.hidden)return;calisiyor=true;requestAnimationFrame(dongu)};
 addEventListener('scroll',uyandir,{passive:true});addEventListener('resize',uyandir);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)uyandir()});
 uyandir();
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('gel');io.unobserve(e.target)}}),{threshold:.08,rootMargin:'0px 0px -6% 0px'});
 document.querySelectorAll('[data-gel]').forEach(e=>io.observe(e));
}

/* Damlacık arama kutusu (telefon). sayfa: .arama-yer içindeki .arama kullanılır.
   Eşik iki yönlüdür: yukarı çıkarken 10px'te tutunur, geri inerken 22px'te bırakır;
   böylece eşik çevresinde gidip gelip titremez. */
function damlaArama(){
 const yer=document.querySelector('.arama-yer'),kutu=yer&&yer.querySelector('.arama'),gir=kutu&&kutu.querySelector('input');
 if(!kutu||!gir)return;
 kutu.classList.add('damla');
 let sabit=false;
 const tel=()=>innerWidth<=720;
 const birak=()=>{sabit=false;kutu.classList.remove('acik','donuyor');kutu.style.width='';document.body.classList.remove('ara-sabit')};
 const tutun=()=>{
  const r=kutu.getBoundingClientRect();
  document.documentElement.style.setProperty('--damla-sag',Math.max(12,Math.round(innerWidth-r.right))+'px');
  sabit=true;
  /* Tutunduğu an, kutunun o anki genişliğiyle başla; sonraki karede damlaya küçül */
  kutu.classList.add('donuyor');kutu.style.width=r.width+'px';
  document.body.classList.add('ara-sabit');
  void kutu.offsetWidth;
  kutu.classList.remove('donuyor');
  requestAnimationFrame(()=>{kutu.style.width=''});
 };
 let bekle=false;
 const bak=()=>{bekle=false;
  if(!tel()){if(sabit)birak();return}
  const t=yer.getBoundingClientRect().top;
  if(!sabit&&t<=10)tutun();
  else if(sabit&&t>22&&!kutu.classList.contains('acik'))birak();
  else if(sabit&&t>22&&kutu.classList.contains('acik')&&document.activeElement!==gir)birak();
 };
 addEventListener('scroll',()=>{if(bekle)return;bekle=true;requestAnimationFrame(bak)},{passive:true});
 addEventListener('resize',()=>{if(!tel()&&sabit)birak();bak()});
 /* Küçük hâline dokununca açılır ve imleç kutuya girer */
 const ac=()=>{if(sabit)kutu.classList.add('acik')};
 const kapa=()=>{if(!gir.value.trim())kutu.classList.remove('acik')};
 kutu.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;ac();
  if(document.activeElement!==gir)setTimeout(()=>gir.focus(),10)});
 gir.addEventListener('focus',ac);
 gir.addEventListener('blur',()=>setTimeout(kapa,160));
 let sonY=scrollY;
 addEventListener('scroll',()=>{if(Math.abs(scrollY-sonY)<40)return;sonY=scrollY;
  /* Yazarken kapanmaz: iOS klavyeyi açarken sayfayı kaydırıyor */
  if(document.activeElement===gir)return;
  if(kutu.classList.contains('acik'))kapa()},{passive:true});
 bak();
}

/* Arama sonuçları: sonuç gelince listenin başı görünür olsun; Enter / Ara tuşunda
   klavye de kapansın. Telefonda sağ üstteki arama damlasının altında kalacak şekilde. */
function aramaSonucunaGit(gir,hedef,klavyeKapat){
 if(!hedef)return;
 if(klavyeKapat&&gir)gir.blur();
 const ust=innerWidth<=720?66:96;
 const y=hedef.getBoundingClientRect().top+scrollY-ust;
 /* Zaten görünür ve yakınsa kaydırma yapma (yazarken sayfa zıplamasın) */
 const r=hedef.getBoundingClientRect();
 if(!klavyeKapat&&r.top>=ust-4&&r.top<innerHeight*.45)return;
 if(window.lenis)lenis.scrollTo(Math.max(0,y),{duration:.6});else scrollTo({top:Math.max(0,y),behavior:'smooth'});
}
function aramaKlavyesi(gir,hedef){
 if(!gir)return;
 gir.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();setTimeout(()=>aramaSonucunaGit(gir,hedef(),true),160)}});
}

/* Canlı ürünler: ad, fiyat ve satışta olup olmadığı Odoo'dan gelir (sayaç servisi /urunler; Odoo'ya
   dakikada bir sorulur; tarayıcı 30 sn önbellekte tutar). Sayfa önce kayıtlı listeyle (urunler-veri.js) hemen açılır; canlı liste
   gelince URUNLER yerinde güncellenir ve 'urunler-guncel' olayı gider. Odoo'da satıştan kalkan ya da
   silinen ürün siteden düşer; Odoo'ya yeni eklenen ürün, stüdyo fotoğrafı gelene dek kategori
   görseliyle görünür. Servis cevap vermez ya da liste şüpheli kısa gelirse kayıtlı liste kalır. */
const URUN_API='https://hacumre-analiz.analiz-sayac.workers.dev/urunler';
if(window.URUNLER&&URUNLER.length&&URUNLER[0].o&&window.fetch){
 fetch(URUN_API).then(r=>r.ok?r.json():null).then(v=>{
  if(!v||!Array.isArray(v.urunler)||v.urunler.length<URUNLER.length*.5)return;
  const canli=new Map(v.urunler.map(u=>[u.o,u]));let degisti=false;
  for(let i=URUNLER.length-1;i>=0;i--){const u=URUNLER[i],c=u.o&&canli.get(u.o);if(!u.o)continue;
   if(!c||!c.satis){URUNLER.splice(i,1);degisti=true;continue}
   for(const k of['ad','fiyat','kod','kat'])if(c[k]!==u[k]){u[k]=c[k];degisti=true}
   canli.delete(u.o)}
  for(const c of canli.values()){if(!c.satis)continue;
   const kg=(KATEGORILER.find(k=>k.ad===c.kat)||{}).gorsel||'assets/g/masa.jpg';
   URUNLER.push({id:'o'+c.o,o:c.o,ad:c.ad,kod:c.kod,fiyat:c.fiyat,kat:c.kat,acik:'',gorsel:kg,yedek:kg,odooFoto:false});degisti=true}
  if(degisti){try{Sepet.ciz()}catch(e){}document.dispatchEvent(new CustomEvent('urunler-guncel'))}
 }).catch(()=>{});
}
