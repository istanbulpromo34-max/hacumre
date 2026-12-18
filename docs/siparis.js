/* Sipariş adımları: sepet.html (1) → siparis.html (2 teslimat, 3 fatura, 4 ödeme) → siparis-onay.html (5).
   Sipariş, Cloudflare'deki kendi Worker'ımıza (analiz-sayac/src/siparis.js) gider: tutar orada Odoo
   fiyatlarıyla yeniden hesaplanır, sipariş kaydedilir ve Odoo'da taslak teklif açılır.
   Kartla ödeme Vakıf Katılım sanal POS'u tanımlanınca açılır (ODEME_AYAR.kartAktif + Worker KART_AKTIF). */
const ODEME_AYAR={
 kartAktif:false,
 api:'https://hacumre-analiz.analiz-sayac.workers.dev/siparis',
 havaleGun:3,
 hazirlikGun:3,
 banka:'Vakıf Katılım',iban:'TR44 0021 0000 0015 7829 7000 01'
};
const ILLER=['Adana','Adıyaman','Afyonkarahisar','Ağrı','Aksaray','Amasya','Ankara','Antalya','Ardahan','Artvin','Aydın','Balıkesir','Bartın','Batman','Bayburt','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Düzce','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Iğdır','Isparta','İstanbul','İzmir','Kahramanmaraş','Karabük','Karaman','Kars','Kastamonu','Kayseri','Kilis','Kırıkkale','Kırklareli','Kırşehir','Kocaeli','Konya','Kütahya','Malatya','Manisa','Mardin','Mersin','Muğla','Muş','Nevşehir','Niğde','Ordu','Osmaniye','Rize','Sakarya','Samsun','Siirt','Sinop','Sivas','Şanlıurfa','Şırnak','Tekirdağ','Tokat','Trabzon','Tunceli','Uşak','Van','Yalova','Yozgat','Zonguldak'];

const kac=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const TL2=n=>Number(n).toLocaleString('tr-TR',{minimumFractionDigits:Number(n)%1?2:0,maximumFractionDigits:2})+' ₺';
const tarihYaz=ms=>new Date(ms).toLocaleString('tr-TR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
const gunYaz=ms=>new Date(ms).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric',weekday:'long'});

/* ---------- adım göstergesi ---------- */
const ADIM_ADLARI=['Sepet','Üyelik','Teslimat','Fatura','Ödeme','Onay'];
const ADIM_LINK=['sepet.html','giris.html?devam=siparis','siparis.html#teslimat','siparis.html#fatura','siparis.html#odeme',''];
function adimCiz(el,aktif,tamamlanan){
 el.innerHTML=ADIM_ADLARI.map((a,i)=>{const n=i+1,bitti=n<aktif||(tamamlanan&&n<=tamamlanan&&n!==aktif),
  ic=`<i aria-hidden="true">${bitti?'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>':n}</i><span>${a}</span>`;
  const cls=n===aktif?'on':bitti?'bitti':'';
  return `<li class="${cls}"${n===aktif?' aria-current="step"':''}>${bitti&&ADIM_LINK[i]&&aktif<6?`<a href="${ADIM_LINK[i]}" data-adim="${n}">${ic}</a>`:ic}</li>`}).join('');
}

/* ---------- güvenli ödeme şeridi ---------- */
const GUVEN_HTML=`<ul class="sp-guven">
 <li><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>256 bit SSL ile şifreli bağlantı</li>
 <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6Z"/><path d="m9 12 2 2 4-4"/></svg>${ODEME_AYAR.kartAktif?'3D Secure ile güvenli kart ödemesi':'Havale / EFT ile ödeme · kartla ödeme yakında'}</li>
 <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg>14 gün içinde cayma hakkı</li>
 <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/></svg>${ODEME_AYAR.hazirlikGun} iş günü içinde kargoda</li>
</ul>
<div class="logolar" aria-label="Kabul edilen kartlar"><img src="assets/odeme/vakif-katilim.svg" alt="Vakıf Katılım" width="99" height="22"><img src="assets/odeme/visa.svg" alt="Visa" width="49" height="16"><img class="mc" src="assets/odeme/mastercard.svg" alt="Mastercard" width="36" height="22"><img src="assets/odeme/troy.png" alt="Troy" width="42" height="15"></div>`;

/* ---------- sipariş özeti (sağ sütun) ---------- */
function ozetHTML(magazadan,{duzenle=true}={}){
 const k=Sepet.kalemler(),ara=Sepet.toplam(),kg=Sepet.kargo(magazadan),kalan=YASAL.ucretsizSinir-ara;
 return `<h2>Sipariş özeti</h2>
 <ul class="oz-liste">${k.map(({u,n})=>`<li><img src="${mini(resim(u.gorsel))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${u.yedek||'assets/g/masa.jpg'}'"><span><b>${kac(u.ad)}</b><small>${n} adet × ${TL2(u.fiyat)}</small></span><em>${TL2(u.fiyat*n)}</em></li>`).join('')}</ul>
 ${duzenle?'<a class="oz-duzenle" href="sepet.html">Sepeti düzenle</a>':''}
 <dl class="oz-tutar"><div><dt>Ara toplam</dt><dd>${TL2(ara)}</dd></div>
 <div><dt>Kargo${magazadan?' <small>(mağazadan teslim)</small>':''}</dt><dd>${kg?TL2(kg):'Ücretsiz'}</dd></div>
 ${!magazadan&&kalan>0?`<p class="oz-kargo-not">${TL2(kalan)} daha ekleyin, kargo ücretsiz olsun.</p>`:''}
 <div class="oz-genel"><dt>Toplam <small>KDV dahil</small></dt><dd>${TL2(ara+kg)}</dd></div></dl>`;
}

/* ===================================================================== 1. SEPET */
function sepetSayfasi(){
 adimCiz(document.getElementById('adimlar'),1);
 const L=document.getElementById('sepetListe'),O=document.getElementById('ozet');
 const ciz=()=>{
  const k=Sepet.kalemler();
  if(!k.length){L.innerHTML=`<div class="od-bos"><p>Sepetiniz henüz boş.</p><a class="btn altin" href="urunler.html">Mağazaya göz atın</a></div>`;
   O.innerHTML=GUVEN_HTML;return}
  const fiyatsiz=k.filter(({u})=>!(u.fiyat>0));
  L.innerHTML=`<ul class="sp-liste">${k.map(({u,n})=>`<li class="sp-satir">
   <img src="${mini(resim(u.gorsel))}" alt="" onerror="this.onerror=null;this.src='${u.yedek||'assets/g/masa.jpg'}'">
   <div class="sp-bilgi"><b>${kac(u.ad)}</b><small>Birim fiyat ${u.fiyat>0?TL2(u.fiyat):'—'} · KDV dahil${u.kod?' · Ürün kodu '+kac(u.kod):''}</small>
    <button type="button" class="sp-kaldir" data-kaldir="${kac(u.id)}">Kaldır</button></div>
   <div class="sp-adet" role="group" aria-label="${kac(u.ad)} adedi"><button type="button" data-adet="${kac(u.id)}" data-d="-1" aria-label="Azalt">−</button><b aria-live="polite">${n}</b><button type="button" data-adet="${kac(u.id)}" data-d="1" aria-label="Artır"${n>=99?' disabled':''}>+</button></div>
   <em class="sp-tutar">${u.fiyat>0?TL2(u.fiyat*n):''}</em></li>`).join('')}</ul>
   ${fiyatsiz.length?`<p class="od-uyari">Fiyatı belirlenmemiş ürün sepetinizde: ${fiyatsiz.map(({u})=>kac(u.ad)).join(', ')}. Bu ürünleri çıkarın ya da WhatsApp'tan sorun.</p>`:''}
   <p class="sp-not">Fiyatlara KDV dahildir. Sitede gösterilen fiyat, siparişinizde uygulanan fiyattır. Gönderim yalnız Türkiye içi adreslere yapılır.</p>
   <div class="sp-alt"><a class="sp-geri" href="urunler.html">← Alışverişe devam et</a><button type="button" class="btn cam wa-sor" id="waSor">${WA_SVG}WhatsApp'tan sor</button></div>`;
  O.innerHTML=ozetHTML(false,{duzenle:false})+
   `<a class="btn altin genis ${fiyatsiz.length?'pasif':''}" href="siparis.html" id="devam"${fiyatsiz.length?' aria-disabled="true"':''}>Siparişi tamamla</a>
   <p class="oz-bilgi">Sonraki adımda üye girişi yapabilir ya da üye olmadan devam edebilirsiniz; ardından teslimat ve fatura bilgilerinizi girersiniz. Kargo ${TL2(YASAL.kargo)}; ${TL2(YASAL.ucretsizSinir)} ve üzeri siparişlerde ve mağazadan teslimde ücretsiz.</p>`+GUVEN_HTML;
  const d=document.getElementById('devam');d.onclick=e=>{if(fiyatsiz.length){e.preventDefault();return}olay('Siparişe geçildi',{tutar:Sepet.toplam()})};
  document.getElementById('waSor').onclick=()=>Sepet.gonder();
 };
 L.addEventListener('click',e=>{const a=e.target.closest('[data-adet]'),r=e.target.closest('[data-kaldir]');
  if(a)Sepet.ekle(a.dataset.adet,+a.dataset.d);if(r)Sepet.kaldir(r.dataset.kaldir)});
 document.addEventListener('sepet',ciz);document.addEventListener('urunler-guncel',ciz);ciz();
}

/* form alanı hata gösterimi (tüm sipariş ve üyelik formları) */
function alanHata(el,m){const k=el.closest('.alan')||el.closest('.kutucuk')||el.parentElement;k.classList.toggle('hatali',!!m);let p=k.querySelector('.alan-hata');
 if(m){if(!p){p=document.createElement('p');p.className='alan-hata';p.setAttribute('role','alert');k.append(p)}p.textContent=m}else if(p)p.remove();
 el.setAttribute('aria-invalid',m?'true':'false');return !m}

/* ===================================================================== 3-5. SİPARİŞ */
const FORM_KEY='hu_siparis_form';
const formAl=()=>{try{return JSON.parse(sessionStorage.getItem(FORM_KEY)||'{}')}catch(e){return{}}};
const formYaz=v=>{try{sessionStorage.setItem(FORM_KEY,JSON.stringify(v))}catch(e){}};

function tcknGecerli(t){if(!/^[1-9]\d{10}$/.test(t))return false;const d=[...t].map(Number);
 const tek=d[0]+d[2]+d[4]+d[6]+d[8],cift=d[1]+d[3]+d[5]+d[7];if(((tek*7-cift)%10+10)%10!==d[9])return false;
 return d.slice(0,10).reduce((a,b)=>a+b,0)%10===d[10]}
const telTemiz=v=>{let d=String(v||'').replace(/\D/g,'');if(d.startsWith('90'))d=d.slice(2);if(d.startsWith('0'))d=d.slice(1);return d};

/* sözleşme metinleri: yasal sayfaların gövdesi alınır, sipariş bilgileri yerleştirilir */
const _metin={};
async function metinAl(ad){if(_metin[ad])return _metin[ad];
 const h=await (await fetch(ad+'.html',{cache:'no-cache'})).text();
 const d=new DOMParser().parseFromString(h,'text/html'),m=d.querySelector('.yasal-metin'),t=d.querySelector('.yasal-tarih');
 return _metin[ad]={html:m?m.innerHTML:'',surum:(t&&(t.textContent.match(/Son güncelleme:\s*(.+)$/)||[])[1]||'').trim()}}
function aliciHTML(v){const m=v.musteri,t=v.teslimat,f=v.fatura;
 const adr=a=>a&&a.adres?`${kac(a.adres)}, ${kac(a.ilce)} / ${kac(a.il)}${a.posta?' '+kac(a.posta):''}`:'';
 return `<table class="kunye"><tr><th>Adı soyadı</th><td>${kac(m.ad+' '+m.soyad)}</td></tr>
 <tr><th>Teslimat</th><td>${t.yontem==='magaza'?'Mağazadan teslim: '+kac(MAGAZA.adres):adr(t)}</td></tr>
 <tr><th>Telefon</th><td>${kac(m.tel)}</td></tr><tr><th>E-posta</th><td>${kac(m.eposta)}</td></tr>
 <tr><th>Fatura</th><td>${f.tur==='kurumsal'?`${kac(f.unvan)}, ${kac(f.vd)} V.D. ${kac(f.vkn)}`:`${kac(f.ad)}${f.tckn?', T.C. '+kac(f.tckn):''}`}<br>${adr(f)}</td></tr></table>`}
function urunlerHTML(v,{kalemler,ara,kargo,toplam,odeme,zaman}){
 return `<table><tr><th>Ürün</th><th>Adet</th><th>Birim fiyat</th><th>Tutar</th></tr>
 ${kalemler.map(k=>`<tr><td>${kac(k.ad)}${k.kod?` <small>(${kac(k.kod)})</small>`:''}</td><td>${k.n}</td><td>${TL2(k.fiyat)}</td><td>${TL2(k.fiyat*k.n)}</td></tr>`).join('')}
 <tr><td colspan="3">Ara toplam</td><td>${TL2(ara)}</td></tr>
 <tr><td colspan="3">Kargo (${v.teslimat.yontem==='magaza'?'mağazadan teslim':'adrese teslim'})</td><td>${kargo?TL2(kargo):'Ücretsiz'}</td></tr>
 <tr><td colspan="3"><b>Toplam (KDV dahil)</b></td><td><b>${TL2(toplam)}</b></td></tr></table>
 <p>Ödeme yöntemi: <b>${odeme==='kart'?`Kredi / banka kartı (${ODEME_AYAR.banka} 3D Secure)`:`Havale / EFT (${ODEME_AYAR.havaleGun} gün içinde)`}</b>. Sipariş tarihi: ${tarihYaz(zaman||Date.now())}.</p>`}
async function sozlesmeDoldur(kutu,ad,v,tutar){
 const m=await metinAl(ad);kutu.innerHTML=m.html;
 kutu.querySelectorAll('.sp-alici').forEach(x=>x.innerHTML=aliciHTML(v));
 kutu.querySelectorAll('.sp-urunler').forEach(x=>x.innerHTML=urunlerHTML(v,tutar));
 return m.surum}

function siparisSayfasi(){
 const F=document.getElementById('siparisForm'),O=document.getElementById('ozet'),A=document.getElementById('adimlar');
 if(!Sepet.kalemler().length){location.replace('sepet.html');return}
 const uye=Hesap.oturum()&&Hesap.uye();
 if(!uye&&sessionStorage.getItem('hu_misafir')!=='1'){location.replace('giris.html?devam=siparis');return}
 const il=F.querySelectorAll('select[data-il]');il.forEach(s=>s.insertAdjacentHTML('beforeend',ILLER.map(x=>`<option>${x}</option>`).join('')));
 /* kayıtlı form değerlerini geri yükle */
 const kay=formAl();
 F.querySelectorAll('input,select,textarea').forEach(el=>{if(!el.name||!(el.name in kay))return;
  if(el.type==='radio')el.checked=kay[el.name]===el.value;else if(el.type==='checkbox')el.checked=!!kay[el.name];else el.value=kay[el.name]});
 /* üyeyse boş alanları üyelik bilgileri ve son siparişteki adresle doldur */
 const doldur=u=>{if(!u)return;const bos=n=>F.elements[n]&&!F.elements[n].value;
  [['ad',u.ad],['soyad',u.soyad],['tel',u.tel],['eposta',u.eposta]].forEach(([n,v])=>{if(bos(n)&&v)F.elements[n].value=v});
  const a=u.sonAdres;if(a&&a.teslimat&&a.teslimat.yontem==='kargo'&&bos('adres')){['il','ilce','adres','posta'].forEach(n=>{if(a.teslimat[n])F.elements[n].value=a.teslimat[n]})}
  if(a&&a.fatura&&!kay.ftur){const f=a.fatura;F.querySelectorAll('input[name=ftur]').forEach(r=>r.checked=r.value===f.tur);
   if(f.tur==='kurumsal'){['unvan','vd','vkn'].forEach(n=>{if(bos(n)&&f[n])F.elements[n].value=f[n]});F.elements.efatura.checked=!!f.efatura}
   else{if(bos('fad')&&f.ad)F.elements.fad.value=f.ad;if(bos('tckn')&&f.tckn)F.elements.tckn.value=f.tckn}
   if(!f.ayni&&f.adres){F.elements.ayni.checked=false;if(bos('fil'))F.elements.fil.value=f.il||'';if(bos('filce'))F.elements.filce.value=f.ilce||'';if(bos('fadres'))F.elements.fadres.value=f.adres||''}}};
 doldur(uye);
 const kimlik=document.getElementById('kimlikSatir');
 kimlik.innerHTML=uye?`${KISI_SVG}<span><b>${kac(uye.ad+' '+uye.soyad)}</b> olarak sipariş veriyorsunuz.</span><a href="hesabim.html">Hesabım</a>`
  :`${KISI_SVG}<span>Üye olmadan devam ediyorsunuz.</span><a href="giris.html?devam=siparis">Giriş yap / Üye ol</a>`;
 if(uye)Hesap.istek('/ben').then(j=>{Hesap.kaydet(null,j.uye);doldur(j.uye);gorunum()}).catch(e=>{if(e.durum===401)location.replace('giris.html?devam=siparis')});
 const deger=n=>{const el=F.elements[n];if(!el)return'';if(el instanceof RadioNodeList)return el.value;return el.type==='checkbox'?el.checked:el.value.trim()};
 const kaydet=()=>{const v={};F.querySelectorAll('input,select,textarea').forEach(el=>{if(!el.name||['obf','mss'].includes(el.name))return;
  if(el.type==='radio'){if(el.checked)v[el.name]=el.value}else v[el.name]=el.type==='checkbox'?el.checked:el.value});formYaz(v)};
 F.addEventListener('input',()=>{kaydet();gorunum()});F.addEventListener('change',()=>{kaydet();gorunum()});

 const magazadan=()=>deger('yontem')==='magaza';
 const gorunum=()=>{
  const mz=magazadan();
  F.querySelector('#adresAlan').hidden=mz;F.querySelector('#ayniSatir').hidden=mz;
  const ayni=!mz&&deger('ayni');F.querySelector('#faturaAdres').hidden=ayni;
  const kur=deger('ftur')==='kurumsal';F.querySelector('#bireyselAlan').hidden=kur;F.querySelector('#kurumsalAlan').hidden=!kur;
  const kart=deger('odeme')==='kart';F.querySelector('#kartAlan').classList.toggle('acik',kart);F.querySelector('#havaleAlan').classList.toggle('acik',!kart);
  document.getElementById('onayDugme').innerHTML=`${kart?'Ödemeye geç':'Siparişi onayla'} · ${TL2(Sepet.genelToplam(mz))}`;
  O.innerHTML=ozetHTML(mz)+GUVEN_HTML};

 /* kart: banka onayına kadar kapalı */
 if(!ODEME_AYAR.kartAktif){const r=F.querySelector('input[name=odeme][value=kart]');r.disabled=true;if(r.checked){r.checked=false;F.querySelector('input[name=odeme][value=havale]').checked=true}
  F.querySelector('#kartAlan').classList.add('kapali')}
 F.querySelector('#ibanKopyala').onclick=e=>{navigator.clipboard&&navigator.clipboard.writeText(ODEME_AYAR.iban.replace(/\s/g,''));e.currentTarget.textContent='Kopyalandı'};

 /* alan denetimi */
 const hata=alanHata;
 const kontrol={
  ad:v=>v.length>=2||'Adınızı yazın.',soyad:v=>v.length>=2||'Soyadınızı yazın.',
  tel:v=>/^5\d{9}$/.test(telTemiz(v))||'Cep telefonunuzu 05XX XXX XX XX biçiminde yazın.',
  eposta:v=>/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)||'Geçerli bir e-posta adresi yazın.',
  il:v=>ILLER.includes(v)||'İl seçin.',ilce:v=>v.length>=2||'İlçe yazın.',adres:v=>v.length>=10||'Mahalle, sokak, bina ve daire numarasıyla açık adresinizi yazın.',
  fad:v=>v.length>=3||'Fatura için ad soyad yazın.',tckn:v=>!v||tcknGecerli(v.replace(/\D/g,''))||'T.C. kimlik numarası geçerli değil.',
  unvan:v=>v.length>=3||'Firma unvanını yazın.',vd:v=>v.length>=2||'Vergi dairesini yazın.',
  vkn:v=>{const d=v.replace(/\D/g,'');return /^\d{10}$/.test(d)||(d.length===11&&tcknGecerli(d))||'Vergi numarası 10 haneli olmalı.'},
  fil:v=>ILLER.includes(v)||'İl seçin.',filce:v=>v.length>=2||'İlçe yazın.',fadres:v=>v.length>=10||'Fatura adresini yazın.'};
 const adimAlanlari={
  teslimat:()=>['ad','soyad','tel','eposta',...(magazadan()?[]:['il','ilce','adres'])],
  fatura:()=>[...(deger('ftur')==='kurumsal'?['unvan','vd','vkn']:['fad','tckn']),...(!magazadan()&&deger('ayni')?[]:['fil','filce','fadres'])]};
 const denetle=adim=>{let ilk=null;for(const n of adimAlanlari[adim]()){const el=F.elements[n],s=kontrol[n](el.value.trim());
  if(!hata(el,s===true?'':s)&&!ilk)ilk=el}if(ilk){ilk.focus();ilk.scrollIntoView({block:'center',behavior:'smooth'})}return !ilk};
 F.querySelectorAll('input,select,textarea').forEach(el=>el.addEventListener('blur',()=>{if(kontrol[el.name]&&el.closest('.alan.hatali')){const s=kontrol[el.name](el.value.trim());hata(el,s===true?'':s)}}));

 /* adımlar arası geçiş (#teslimat, #fatura, #odeme) */
 const SIRA=['teslimat','fatura','odeme'];let enIleri=Number(sessionStorage.getItem('hu_siparis_adim')||0);
 const goster=(ad,kaydir=true)=>{let i=SIRA.indexOf(ad);if(i<0)i=0;if(i>enIleri)i=enIleri;
  if(SIRA[i]==='fatura'&&!F.elements.fad.value)F.elements.fad.value=(deger('ad')+' '+deger('soyad')).trim();
  SIRA.forEach((s,j)=>{const b=document.getElementById('adim-'+s);b.hidden=j!==i});
  adimCiz(A,i+3,enIleri+3);document.title=`${['Teslimat','Fatura','Ödeme'][i]} · Sipariş · İstanbul Hac Umre Hediyelik`;
  if(SIRA[i]==='odeme')odemeHazirla();
  if(kaydir)scrollTo({top:0,behavior:'smooth'});
  const h=document.querySelector(`#adim-${SIRA[i]} h2`);if(h&&kaydir){h.setAttribute('tabindex','-1');h.focus({preventScroll:true})}
  if(location.hash!=='#'+SIRA[i])history.replaceState(null,'','#'+SIRA[i]);
  olay('Sipariş adımı',{adim:SIRA[i]})};
 const ileri=(simdi,sonra)=>{if(!denetle(simdi))return;enIleri=Math.max(enIleri,SIRA.indexOf(sonra));sessionStorage.setItem('hu_siparis_adim',enIleri);
  history.pushState(null,'','#'+sonra);goster(sonra)};
 F.querySelector('#teslimatDevam').onclick=()=>ileri('teslimat','fatura');
 F.querySelector('#faturaDevam').onclick=()=>ileri('fatura','odeme');
 F.querySelectorAll('[data-git]').forEach(b=>b.onclick=()=>{history.pushState(null,'','#'+b.dataset.git);goster(b.dataset.git)});
 addEventListener('hashchange',()=>goster(location.hash.slice(1),false));
 addEventListener('popstate',()=>goster(location.hash.slice(1),false));
 A.addEventListener('click',e=>{const a=e.target.closest('a[data-adim]');if(!a||a.getAttribute('href')==='sepet.html')return;e.preventDefault();
  if(a.dataset.adim<3)return;const ad=SIRA[a.dataset.adim-3];history.pushState(null,'','#'+ad);goster(ad)});
 /* fatura adı varsayılanı: teslimattaki ad soyad */
 F.elements.ad.addEventListener('change',()=>{if(!F.elements.fad.value)F.elements.fad.value=(deger('ad')+' '+deger('soyad')).trim()});
 F.elements.soyad.addEventListener('change',()=>{if(!F.elements.fad.value||F.elements.fad.value===deger('ad'))F.elements.fad.value=(deger('ad')+' '+deger('soyad')).trim()});

 /* sipariş verisi */
 const veri=()=>{const mz=magazadan(),kur=deger('ftur')==='kurumsal',ayni=!mz&&deger('ayni');
  const t={yontem:mz?'magaza':'kargo',il:deger('il'),ilce:deger('ilce'),adres:deger('adres'),posta:deger('posta')};
  const f={tur:kur?'kurumsal':'bireysel',ayni,ad:deger('fad')||`${deger('ad')} ${deger('soyad')}`,tckn:deger('tckn').replace(/\D/g,''),
   unvan:deger('unvan'),vd:deger('vd'),vkn:deger('vkn').replace(/\D/g,''),efatura:deger('efatura'),
   ...(ayni?{il:t.il,ilce:t.ilce,adres:t.adres,posta:t.posta}:{il:deger('fil'),ilce:deger('filce'),adres:deger('fadres')})};
  return {musteri:{ad:deger('ad'),soyad:deger('soyad'),tel:deger('tel'),eposta:deger('eposta')},teslimat:t,fatura:f,not:deger('not'),odeme:deger('odeme')||'havale'}};
 const tutarlar=()=>{const mz=magazadan();return{kalemler:Sepet.kalemler().map(({u,n})=>({o:u.o,id:u.id,ad:u.ad,kod:u.kod,fiyat:u.fiyat,n})),
  ara:Sepet.toplam(),kargo:Sepet.kargo(mz),toplam:Sepet.genelToplam(mz),odeme:deger('odeme')||'havale',zaman:Date.now()}};
 let surum='';
 async function odemeHazirla(){
  const v=veri(),t=tutarlar();
  document.getElementById('kontrolOzet').innerHTML=`<div><h3>Teslimat</h3><p>${kac(v.musteri.ad+' '+v.musteri.soyad)} · ${kac(v.musteri.tel)} · ${kac(v.musteri.eposta)}<br>${v.teslimat.yontem==='magaza'?'Mağazadan teslim — '+kac(MAGAZA.adres):`${kac(v.teslimat.adres)}, ${kac(v.teslimat.ilce)} / ${kac(v.teslimat.il)}`}</p><button type="button" class="duz" data-git2="teslimat">Değiştir</button></div>
   <div><h3>Fatura</h3><p>${v.fatura.tur==='kurumsal'?`${kac(v.fatura.unvan)} · ${kac(v.fatura.vd)} V.D. ${kac(v.fatura.vkn)}`:`${kac(v.fatura.ad)}${v.fatura.tckn?' · T.C. '+kac(v.fatura.tckn):''}`}<br>${kac(v.fatura.adres)}, ${kac(v.fatura.ilce)} / ${kac(v.fatura.il)}</p><button type="button" class="duz" data-git2="fatura">Değiştir</button></div>`;
  document.querySelectorAll('[data-git2]').forEach(b=>b.onclick=()=>{history.pushState(null,'','#'+b.dataset.git2);goster(b.dataset.git2)});
  try{const [a]=await Promise.all([sozlesmeDoldur(document.getElementById('obfKutu'),'on-bilgilendirme-formu',v,t),sozlesmeDoldur(document.getElementById('mssKutu'),'mesafeli-satis-sozlesmesi',v,t)]);surum=a}
  catch(e){document.getElementById('obfKutu').innerHTML='<p>Metin yüklenemedi. <a href="on-bilgilendirme-formu.html" target="_blank">Ön Bilgilendirme Formu</a> · <a href="mesafeli-satis-sozlesmesi.html" target="_blank">Mesafeli Satış Sözleşmesi</a></p>'}
 }
 /* ödeme yöntemi ya da teslimat değişince sözleşme metnindeki tutar da değişsin */
 F.addEventListener('change',e=>{if(['odeme','yontem'].includes(e.target.name)&&!document.getElementById('adim-odeme').hidden)odemeHazirla()});

 /* gönder */
 const durum=document.getElementById('onayDurum');
 F.addEventListener('submit',async e=>{e.preventDefault();
  if(!denetle('teslimat')){goster('teslimat');return}if(!denetle('fatura')){goster('fatura');return}
  const obf=F.elements.obf,mss=F.elements.mss;let tamam=true;
  [obf,mss].forEach(c=>{if(!hata(c,c.checked?'':'Devam etmek için bu kutuyu işaretleyin.'))tamam=false});
  if(!tamam){(obf.checked?mss:obf).focus();return}
  const b=document.getElementById('onayDugme');b.disabled=true;b.classList.add('bekle');durum.textContent='Siparişiniz kaydediliyor…';durum.className='onay-durum';
  const v=veri(),t=tutarlar();
  try{
   const ot=Hesap.oturum();
   const r=await fetch(ODEME_AYAR.api,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},ot?{Authorization:'Bearer '+ot}:{}),body:JSON.stringify({...v,
    kalemler:t.kalemler.map(k=>({o:k.o,id:k.id,n:k.n})),toplam:t.toplam,onay:{obf:true,mss:true,surum}})});
   const j=await r.json().catch(()=>({}));
   if(r.status===409&&j.fiyatlar){for(const u of URUNLER)if(j.fiyatlar[u.o]!=null)u.fiyat=j.fiyatlar[u.o];
    if(j.kaldir)Sepet.kaldir(j.kaldir);Sepet.ciz();gorunum();odemeHazirla();F.elements.obf.checked=F.elements.mss.checked=false;
    throw new Error(j.hata+` Yeni toplam: ${TL2(Sepet.genelToplam(magazadan()))}.`)}
   if(r.status===409&&j.kaldir){Sepet.kaldir(j.kaldir);gorunum();throw new Error(j.hata)}
   if(!r.ok||!j.no)throw new Error(j.hata||'Sipariş şu an alınamadı; lütfen 0555 104 40 40 numarasından bize ulaşın.');
   olay('Sipariş verildi',{tutar:j.toplam},{tutar:Math.round(j.toplam),detay:t.kalemler.map(k=>`${k.ad} ×${k.n}`).join(', ').slice(0,300)});
   try{const l=JSON.parse(localStorage.getItem('hu_siparislerim')||'[]');l.unshift({no:j.no,k:j.anahtar,z:j.zaman,t:j.toplam});localStorage.setItem('hu_siparislerim',JSON.stringify(l.slice(0,10)))}catch(_){}
   Sepet.bosalt();sessionStorage.removeItem(FORM_KEY);sessionStorage.removeItem('hu_siparis_adim');sessionStorage.removeItem('hu_misafir');
   location.href=`siparis-onay.html?no=${encodeURIComponent(j.no)}&k=${encodeURIComponent(j.anahtar)}`;
  }catch(err){durum.textContent=err.message;durum.className='onay-durum hata';b.disabled=false;b.classList.remove('bekle')}
 });

 document.addEventListener('sepet',()=>{if(!Sepet.kalemler().length)location.replace('sepet.html');gorunum()});
 document.addEventListener('urunler-guncel',gorunum);
 gorunum();goster(location.hash.slice(1)||'teslimat',false);
}

/* ===================================================================== 5. ONAY */
async function onaySayfasi(){
 adimCiz(document.getElementById('adimlar'),6,6);
 const K=document.getElementById('onayIcerik'),p=new URLSearchParams(location.search);
 const no=p.get('no')||'',k=p.get('k')||'';
 let s;
 try{const r=await fetch(`${ODEME_AYAR.api}?no=${encodeURIComponent(no)}&k=${encodeURIComponent(k)}`);s=await r.json();if(!r.ok)throw new Error(s.hata||'Sipariş bulunamadı.')}
 catch(e){K.innerHTML=`<div class="od-bos"><p>${kac(e.message)} Bağlantıyı eksiksiz açtığınızdan emin olun ya da bize ${MAGAZA.tel} numarasından ulaşın.</p><a class="btn altin" href="urunler.html">Mağazaya dön</a></div>`;return}
 const havale=s.odeme==='havale',bekliyor=s.durum==='Ödeme bekleniyor';
 const link=location.href;
 const waMetin=havale?`Merhaba, ${s.no} numaralı siparişimin ödemesini yaptım, dekontu gönderiyorum. Toplam: ${TL2(s.toplam)}`:`Merhaba, ${s.no} numaralı siparişim hakkında yazıyorum.`;
 K.innerHTML=`<section class="on-bas"><div class="on-tik" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>
  <h1>Siparişiniz alındı</h1><p class="on-no">Sipariş numaranız <b>${kac(s.no)}</b></p>
  <p>${tarihYaz(s.zaman)} · Durum: <b>${kac(s.durum)}</b></p></section>
  ${havale&&bekliyor?`<section class="on-kutu havale"><h2>Ödemenizi Havale / EFT ile yapın</h2>
   <dl><div><dt>Tutar</dt><dd><b>${TL2(s.toplam)}</b></dd></div><div><dt>Banka</dt><dd>${ODEME_AYAR.banka}</dd></div>
   <div><dt>Alıcı</dt><dd>${kac(YASAL.unvan)}</dd></div><div><dt>IBAN</dt><dd class="iban">${ODEME_AYAR.iban} <button type="button" class="duz" id="ibanK">Kopyala</button></dd></div>
   <div><dt>Açıklama</dt><dd><b>${kac(s.no)}</b> (sipariş numaranızı yazın)</dd></div><div><dt>Son ödeme</dt><dd>${gunYaz(s.sonOdeme)}</dd></div></dl>
   <p>Ödemeniz bu tarihe kadar hesabımıza geçmezse sipariş iptal edilir; size hiçbir yükümlülük doğmaz.</p>
   <a class="btn wa" href="https://wa.me/${WA}?text=${encodeURIComponent(waMetin+'\n'+link)}" target="_blank" rel="noopener" data-olay-yok>${WA_SVG}Dekontu WhatsApp'tan gönderin</a></section>`:''}
  <section class="on-kutu"><h2>Bundan sonra</h2><ol class="on-adim">
   <li>${havale?'Ödemeniz hesabımıza geçince size haber veririz.':'Kart ödemeniz onaylandı.'}</li>
   <li>${s.teslimat.yontem==='magaza'?`Ürünleriniz en geç ${ODEME_AYAR.hazirlikGun} iş günü içinde mağazamızda hazır olur; hazır olunca sizi ararız.`:`Ürünleriniz ödemeden sonra en geç ${ODEME_AYAR.hazirlikGun} iş günü içinde kargoya verilir; kargo takip numarasını size iletiriz.`}</li>
   <li>Teslim aldığınız günden itibaren 14 gün içinde <a href="iade-ve-cayma.html">cayma hakkınızı</a> kullanabilirsiniz.</li></ol></section>
  <section class="on-kutu"><h2>Sipariş bilgileri</h2><div class="on-detay" id="onDetay"></div></section>
  <section class="on-kutu"><h2>Sözleşmeleriniz</h2>
   <p>Onayladığınız Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi aşağıdadır. Bu sayfanın bağlantısı sözleşmelerinizin kalıcı kopyasıdır; kaydetmenizi ya da PDF olarak indirmenizi öneririz. Sözleşmelerin bir kopyası tarafımızca 3 yıl saklanır.</p>
   <div class="on-dugmeler"><button type="button" class="btn cam" id="yazdir">Yazdır / PDF olarak kaydet</button><button type="button" class="btn cam" id="linkKopyala">Bağlantıyı kopyala</button></div>
   <details class="on-soz"><summary>Ön Bilgilendirme Formu</summary><div class="yasal-metin" id="obfKutu"></div></details>
   <details class="on-soz"><summary>Mesafeli Satış Sözleşmesi</summary><div class="yasal-metin" id="mssKutu"></div></details>
   <p class="on-kucuk">Onay zamanı: ${tarihYaz(s.sozlesme&&s.sozlesme.zaman||s.zaman)} · Metin sürümü: ${kac(s.sozlesme&&s.sozlesme.surum||'')}</p></section>
  <div class="on-alt"><a class="btn altin" href="urunler.html">Alışverişe devam et</a>${Hesap.oturum()?'<a class="btn cam" href="hesabim.html#siparislerim">Siparişlerim</a>':''}<a class="btn cam" href="https://wa.me/${WA}?text=${encodeURIComponent(`Merhaba, ${s.no} numaralı siparişim hakkında yazıyorum.\n${link}`)}" target="_blank" rel="noopener">${WA_SVG}Bize yazın</a></div>`;
 const tut={kalemler:s.kalemler,ara:s.ara,kargo:s.kargo,toplam:s.toplam,odeme:s.odeme,zaman:s.zaman};
 document.getElementById('onDetay').innerHTML=urunlerHTML(s,tut)+aliciHTML(s)+(s.not?`<p>Notunuz: ${kac(s.not)}</p>`:'');
 const ib=document.getElementById('ibanK');if(ib)ib.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(ODEME_AYAR.iban.replace(/\s/g,''));ib.textContent='Kopyalandı'};
 document.getElementById('linkKopyala').onclick=e=>{navigator.clipboard&&navigator.clipboard.writeText(link);e.currentTarget.textContent='Kopyalandı'};
 document.getElementById('yazdir').onclick=()=>{document.querySelectorAll('.on-soz').forEach(d=>d.open=true);setTimeout(()=>print(),100)};
 try{await Promise.all([sozlesmeDoldur(document.getElementById('obfKutu'),'on-bilgilendirme-formu',s,tut),sozlesmeDoldur(document.getElementById('mssKutu'),'mesafeli-satis-sozlesmesi',s,tut)])}catch(e){}
}

/* ===================================================================== 2. ÜYELİK (giris.html) */
function sifreGoster(kok){kok.querySelectorAll('.sifre-goz').forEach(b=>b.onclick=()=>{const i=b.previousElementSibling;i.type=i.type==='password'?'text':'password';
 b.textContent=i.type==='password'?'Göster':'Gizle';b.setAttribute('aria-pressed',i.type==='text')})}
function girisSayfasi(){
 const p=new URLSearchParams(location.search),siparis=p.get('devam')==='siparis';
 const hedef=siparis?'siparis.html':'hesabim.html';
 const A=document.getElementById('adimlar');
 if(siparis){A.hidden=false;adimCiz(A,2);document.getElementById('girisBaslik').textContent='Siparişinize nasıl devam etmek istersiniz?';
  document.getElementById('girisAlt').textContent='Üye girişi yapabilir, üye olabilir ya da üye olmadan siparişinizi tamamlayabilirsiniz.';
  document.getElementById('misafirKart').hidden=false;document.getElementById('kayitDugme').textContent='Üye ol ve devam et';
  if(!Sepet.kalemler().length){location.replace('sepet.html');return}}
 const uye=Hesap.oturum()&&Hesap.uye();
 if(uye){if(!siparis){location.replace('hesabim.html');return}
  document.getElementById('girisIcerik').innerHTML=`<section class="g-kart g-tek"><h2>${kac(uye.ad)}, hoş geldiniz</h2><p>${kac(uye.eposta)} olarak giriş yaptınız.</p>
   <div class="g-dugmeler"><a class="btn altin" href="siparis.html">Siparişe devam et</a><button type="button" class="btn cam" id="cikisYap">Farklı hesapla giriş</button></div></section>`;
  document.getElementById('cikisYap').onclick=async()=>{try{await Hesap.istek('/cikis',{})}catch(e){}Hesap.temizle();location.reload()};return}
 sifreGoster(document);
 const G=document.getElementById('girisForm'),K=document.getElementById('kayitForm');
 const durum=(f,m,hata)=>{const d=f.querySelector('.form-durum');d.textContent=m||'';d.classList.toggle('hata',!!hata)};
 G.addEventListener('submit',async e=>{e.preventDefault();const ep=G.elements.eposta,sf=G.elements.sifre;
  let ok=alanHata(ep,/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(ep.value.trim())?'':'E-posta adresinizi yazın.');ok=alanHata(sf,sf.value?'':'Şifrenizi yazın.')&&ok;if(!ok)return;
  const b=G.querySelector('button[type=submit]');b.disabled=true;durum(G,'Giriş yapılıyor…');
  try{const j=await Hesap.istek('/giris',{eposta:ep.value.trim(),sifre:sf.value});Hesap.kaydet(j.oturum,j.uye);olay('Sipariş adımı',{adim:'giriş'});location.href=hedef}
  catch(err){durum(G,err.message,true);b.disabled=false}});
 K.addEventListener('submit',async e=>{e.preventDefault();const f=K.elements;
  const k={ad:v=>v.length>=2||'Adınızı yazın.',soyad:v=>v.length>=2||'Soyadınızı yazın.',tel:v=>/^5\d{9}$/.test(telTemiz(v))||'Cep telefonunuzu 05XX XXX XX XX biçiminde yazın.',
   eposta:v=>/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)||'Geçerli bir e-posta adresi yazın.',
   sifre:v=>(v.length>=8&&/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(v)&&/\d/.test(v))||'En az 8 karakter; en az bir harf ve bir rakam.'};
  let ilk=null;for(const n in k){const s=k[n](f[n].value.trim());if(!alanHata(f[n],s===true?'':s)&&!ilk)ilk=f[n]}
  if(!alanHata(f.uyelik,f.uyelik.checked?'':'Üye olmak için Üyelik Sözleşmesi\'ni kabul etmelisiniz.')&&!ilk)ilk=f.uyelik;
  if(ilk){ilk.focus();return}
  const b=document.getElementById('kayitDugme');b.disabled=true;durum(K,'Üyeliğiniz oluşturuluyor…');
  try{const m=await metinAl('uyelik-sozlesmesi').catch(()=>({surum:''}));
   const j=await Hesap.istek('/kayit',{ad:f.ad.value.trim(),soyad:f.soyad.value.trim(),tel:f.tel.value.trim(),eposta:f.eposta.value.trim(),sifre:f.sifre.value,sozlesme:{kabul:true,surum:m.surum}});
   Hesap.kaydet(j.oturum,j.uye);olay('Sipariş adımı',{adim:'üye oldu'});location.href=hedef}
  catch(err){durum(K,err.message,true);b.disabled=false}});
 document.getElementById('misafirDugme').onclick=()=>{sessionStorage.setItem('hu_misafir','1');olay('Sipariş adımı',{adim:'üyeliksiz'});location.href='siparis.html'};
 const unut=document.getElementById('unuttum');unut.onclick=()=>{const k=document.getElementById('unuttumKutu');k.hidden=!k.hidden;
  const ep=G.elements.eposta.value.trim();k.querySelector('a').href=`https://wa.me/${WA}?text=${encodeURIComponent('Merhaba, üyelik şifremi yenilemek istiyorum.'+(ep?' Üyelik e-postam: '+ep:''))}`};
}

/* ===================================================================== HESABIM (hesabim.html) */
async function hesabimSayfasi(){
 if(!Hesap.oturum()){location.replace('giris.html');return}
 const u0=Hesap.uye();const hos=document.getElementById('hosgeldin');if(u0)hos.textContent=`${u0.ad} ${u0.soyad} · ${u0.eposta}`;
 sifreGoster(document);
 const durum=(f,m,hata)=>{const d=f.querySelector('.form-durum');d.textContent=m||'';d.classList.toggle('hata',!!hata)};
 let j;try{j=await Hesap.istek('/ben')}catch(e){if(e.durum===401){location.replace('giris.html');return}document.getElementById('siparisListe').textContent=e.message;return}
 Hesap.kaydet(null,j.uye);const u=j.uye;hos.textContent=`${u.ad} ${u.soyad} · ${u.eposta}`;
 const B=document.getElementById('bilgiForm');B.elements.ad.value=u.ad;B.elements.soyad.value=u.soyad;B.elements.tel.value=u.tel;B.elements.eposta.value=u.eposta;
 document.getElementById('siparisListe').innerHTML=j.siparisler.length?`<table class="sp-tablo"><tr><th>Sipariş no</th><th>Tarih</th><th>Tutar</th><th>Durum</th><th></th></tr>
  ${j.siparisler.map(s=>`<tr><td>${kac(s.no)}</td><td>${new Date(s.zaman).toLocaleDateString('tr-TR')}</td><td>${TL2(s.toplam)}</td><td>${kac(s.durum)}</td><td><a href="siparis-onay.html?no=${encodeURIComponent(s.no)}&k=${encodeURIComponent(s.anahtar)}">Ayrıntı ve sözleşme</a></td></tr>`).join('')}</table>`
  :'<p>Henüz siparişiniz yok. <a href="urunler.html">Mağazaya göz atın</a></p>';
 B.addEventListener('submit',async e=>{e.preventDefault();const f=B.elements;
  if(!alanHata(f.ad,f.ad.value.trim().length>=2?'':'Adınızı yazın.')|!alanHata(f.soyad,f.soyad.value.trim().length>=2?'':'Soyadınızı yazın.')|!alanHata(f.tel,/^5\d{9}$/.test(telTemiz(f.tel.value))?'':'Cep telefonunuzu 05XX XXX XX XX biçiminde yazın.'))return;
  durum(B,'Kaydediliyor…');try{const r=await Hesap.istek('/guncelle',{ad:f.ad.value.trim(),soyad:f.soyad.value.trim(),tel:f.tel.value.trim()});Hesap.kaydet(null,r.uye);durum(B,'Bilgileriniz güncellendi.')}catch(err){durum(B,err.message,true)}});
 const S=document.getElementById('sifreForm');
 S.addEventListener('submit',async e=>{e.preventDefault();const f=S.elements;
  const ok=alanHata(f.eski,f.eski.value?'':'Mevcut şifrenizi yazın.')&alanHata(f.yeni,(f.yeni.value.length>=8&&/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(f.yeni.value)&&/\d/.test(f.yeni.value))?'':'En az 8 karakter; en az bir harf ve bir rakam.')&alanHata(f.yeni2,f.yeni2.value===f.yeni.value?'':'Şifreler aynı değil.');
  if(!ok)return;durum(S,'Kaydediliyor…');
  try{await Hesap.istek('/guncelle',{ad:u.ad,soyad:u.soyad,tel:u.tel,eskiSifre:f.eski.value,yeniSifre:f.yeni.value});S.reset();durum(S,'Şifreniz değişti. Diğer cihazlardaki oturumlar kapatıldı.')}catch(err){durum(S,err.message,true)}});
 const X=document.getElementById('silForm');
 X.addEventListener('submit',async e=>{e.preventDefault();const f=X.elements;if(!alanHata(f.sifre,f.sifre.value?'':'Onay için şifrenizi yazın.'))return;
  if(!confirm('Üyeliğiniz kalıcı olarak silinecek. Siparişleriniz yasal saklama süresi boyunca saklanmaya devam eder. Emin misiniz?'))return;
  durum(X,'Siliniyor…');try{await Hesap.istek('/sil',{sifre:f.sifre.value});Hesap.temizle();location.replace('index.html')}catch(err){durum(X,err.message,true)}});
 document.getElementById('cikis').onclick=async()=>{try{await Hesap.istek('/cikis',{})}catch(e){}Hesap.temizle();location.href='index.html'};
}

/* ===================================================================== ŞİFRE YENİLE (sifre-yenile.html#anahtar) */
function sifreYenileSayfasi(){
 const a=location.hash.slice(1),F=document.getElementById('yenileForm');sifreGoster(document);
 if(!/^[a-f0-9]{64}$/.test(a)){F.innerHTML=`<p>Bağlantı eksik ya da hatalı. Şifrenizi yenilemek için bize <a href="https://wa.me/${WA}?text=${encodeURIComponent('Merhaba, üyelik şifremi yenilemek istiyorum.')}">WhatsApp'tan</a> yazın.</p>`;return}
 history.replaceState(null,'',location.pathname);
 F.addEventListener('submit',async e=>{e.preventDefault();const f=F.elements;
  const ok=alanHata(f.yeni,(f.yeni.value.length>=8&&/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(f.yeni.value)&&/\d/.test(f.yeni.value))?'':'En az 8 karakter; en az bir harf ve bir rakam.')&alanHata(f.yeni2,f.yeni2.value===f.yeni.value?'':'Şifreler aynı değil.');
  if(!ok)return;const d=F.querySelector('.form-durum');d.textContent='Kaydediliyor…';
  try{const j=await Hesap.istek('/sifirla',{anahtar:a,sifre:f.yeni.value});Hesap.kaydet(j.oturum,j.uye);location.replace('hesabim.html')}
  catch(err){d.textContent=err.message;d.classList.add('hata')}});
}
