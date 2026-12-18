#!/usr/bin/env python3
"""İSTANBUL HAC UMRE kategorisindeki ürünleri Odoo'dan çeker.

Çıktı: docs/data/urunler.json — mağaza sayfası ve fotoğraf robotu bunu okur.
Gizli bilgiler ortam değişkeninden gelir; depoda hiçbir anahtar durmaz.
"""
import json
import os
import re
import sys
import xmlrpc.client
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

URL = os.environ.get("ODOO_URL", "https://isthac.istanbulpromo.com").rstrip("/")
DB = os.environ.get("ODOO_DB", "isthac")
LOGIN = os.environ.get("ODOO_LOGIN", "")
KEY = os.environ.get("ODOO_KEY", "")
KATEGORI = (os.environ.get("ODOO_KATEGORI") or "").strip() or "İSTANBUL HAC UMRE"
# Ürün adı Odoo'da dil başına ayrı tutulur; mağazada Türkçe ekranda düzenlenen ad bu dildedir.
DIL = (os.environ.get("ODOO_DIL") or "").strip() or "tr_TR"
OUT = os.path.join("docs", "data", "urunler.json")
OUT_JS = os.path.join("docs", "urunler-veri.js")
HARIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "haric.json")

from kategori import kategori as site_kategorisi, KAT_GORSEL, sadelestir, basliklandir


if not all([URL, DB, LOGIN, KEY]):
    sys.exit("Eksik ayar: ODOO_LOGIN ve ODOO_KEY gerekli.")


def baglan():
    ortak = xmlrpc.client.ServerProxy(f"{URL}/xmlrpc/2/common", allow_none=True)
    uid = ortak.authenticate(DB, LOGIN, KEY, {})
    if not uid:
        sys.exit("Odoo girişi başarısız: kullanıcı adı veya API anahtarı hatalı.")
    model = xmlrpc.client.ServerProxy(f"{URL}/xmlrpc/2/object", allow_none=True)
    return uid, model


def oku(model, uid, metot, alan, *args, **kw):
    return model.execute_kw(DB, uid, KEY, alan, metot, *args, **kw)


def haric_oku():
    """Siteye çıkmayacak ürünler: tools/haric.json içindeki odooId listesi.

    Odoo'da duran ama siteye girmemesi istenen ürünler burada tutulur; bir
    ürünü geri almak için ilgili satırı dosyadan silmek yeterlidir.
    """
    try:
        with open(HARIC, encoding="utf-8") as f:
            kayit = json.load(f)
    except FileNotFoundError:
        return set()
    except (json.JSONDecodeError, UnicodeDecodeError) as e:
        sys.exit(f"{HARIC} okunamadı: {e}")
    return {u["odooId"] for u in kayit.get("urunler", []) if isinstance(u, dict) and u.get("odooId")}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", sadelestir(s)).strip("-")[:48] or "urun"


def main():
    uid, model = baglan()

    kats = oku(model, uid, "search_read", "product.category",
               [[["complete_name", "ilike", KATEGORI]]], {"fields": ["id", "complete_name"]})
    if not kats:
        sys.exit(f"'{KATEGORI}' adında kategori bulunamadı. Odoo'daki yazımı kontrol edin.")
    kat_ids = [k["id"] for k in kats]
    print("Kategoriler:", ", ".join(k["complete_name"] for k in kats))

    alanlar = ["id", "name", "default_code", "barcode", "list_price", "standard_price",
               "categ_id", "description_sale", "active", "sale_ok", "type", "write_date"]
    urunler = oku(model, uid, "search_read", "product.template",
                  [[["categ_id", "child_of", kat_ids]]],
                  {"fields": alanlar, "order": "name asc", "limit": 5000})
    print("Ürün:", len(urunler))

    haric = haric_oku()
    if haric:
        onceki = len(urunler)
        urunler = [u for u in urunler if u["id"] not in haric]
        print(f"Hariç tutulan: {onceki - len(urunler)} ürün (tools/haric.json)")

    # Görünen ad ve kategori Türkçe addan; sitedeki ürün kimliği (ve stüdyo görselinin dosya adı)
    # değişmesin diye kimlik eskisi gibi bağlamsız (İngilizce) addan üretilir.
    tr_ad = {u["id"]: u["name"] for u in oku(model, uid, "search_read", "product.template",
             [[["id", "in", [u["id"] for u in urunler]]]], {"fields": ["name"], "context": {"lang": DIL}})}

    fotolu = set(oku(model, uid, "search", "product.template",
                     [[["categ_id", "child_of", kat_ids], ["image_1920", "!=", False]]],
                     {"limit": 5000}))
    print("Fotoğraflı:", len(fotolu))

    cikti = []
    kullanilan = set()
    for u in urunler:
        kod = (u.get("default_code") or "").strip()
        anahtar = slug(kod) if kod else slug(u["name"])
        temel, n = anahtar, 2
        while anahtar in kullanilan:
            anahtar, n = f"{temel}-{n}", n + 1
        kullanilan.add(anahtar)
        alt = (u["categ_id"][1].split(" / ")[-1] if u.get("categ_id") else "")
        ad = (tr_ad.get(u["id"]) or u.get("name") or "").strip()
        kat = site_kategorisi(ad, alt)
        cikti.append({
            "id": anahtar,
            "odooId": u["id"],
            "kod": kod,
            "ad": basliklandir(ad),
            "hamAd": ad,
            "fiyat": round(u.get("list_price") or 0, 2),
            "kat": kat,
            "altkat": alt,
            "acik": re.sub(r"\s+", " ", (u.get("description_sale") or "")).strip(),
            "fotoVar": os.path.exists(os.path.join("docs", "assets", "u", f"{anahtar}.webp")),
            "odooFoto": u["id"] in fotolu,
            "aktif": bool(u.get("active", True)),
            "satilir": bool(u.get("sale_ok", True)),
        })

    if len(cikti) > 1500:
        sys.exit(f"Beklenenden çok ürün geldi ({len(cikti)}). Kategori süzgeci '{KATEGORI}' "
                 "doğru çalışmıyor olabilir; dosyalara dokunulmadı.")

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    veri = {
        "kategori": KATEGORI,
        "adet": len(cikti),
        "fotosuz": sum(1 for u in cikti if not u["fotoVar"]),
        "urunler": cikti,
    }
    # Saatlik çalışır: ürünlerde bir şey değişmediyse eski "guncelleme" zamanı korunur, dosya aynı
    # kalır ve robot boşuna commit/yayın yapmaz.
    zaman = datetime.now(timezone.utc).isoformat(timespec="seconds")
    try:
        with open(OUT, encoding="utf-8") as f:
            eski = json.load(f)
        if {k: v for k, v in eski.items() if k != "guncelleme"} == veri and eski.get("guncelleme"):
            zaman = eski["guncelleme"]
    except (FileNotFoundError, json.JSONDecodeError, UnicodeDecodeError, AttributeError):
        pass
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"guncelleme": zaman, **veri}, f, ensure_ascii=False, separators=(",", ":"))
    # Site doğrudan bu betiği okuyor: window.URUNLER dolunca örnek liste devre dışı kalır.
    # "o" (Odoo kimliği) ile site, açılışta canlı ad/fiyatı sayaç servisinden (/urunler) eşler.
    satilan = [u for u in cikti if u["aktif"] and u["satilir"]]
    js = [{
        "id": u["id"], "o": u["odooId"], "ad": u["ad"], "kod": u["kod"], "fiyat": u["fiyat"], "kat": u["kat"],
        "acik": u["acik"] or (u["altkat"] if u["altkat"] and u["altkat"] != KATEGORI else ""),
        "gorsel": f"assets/u/{u['id']}.webp",
        "odooFoto": u["odooFoto"],
        "yedek": KAT_GORSEL.get(u["kat"], "assets/g/masa.jpg"),
    } for u in satilan]
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("/* Odoo'dan üretildi — elle değiştirmeyin. */\nwindow.URUNLER=")
        json.dump(js, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print("Yazıldı:", OUT_JS, "|", len(js), "ürün siteye çıkıyor")

    print("Yazıldı:", OUT, "|", len(cikti), "ürün,",
          sum(1 for u in cikti if not u["fotoVar"]), "tanesi stüdyodan geçmemiş,",
          sum(1 for u in cikti if u["odooFoto"]), "tanesinin Odoo'da eski karesi var")


if __name__ == "__main__":
    main()
