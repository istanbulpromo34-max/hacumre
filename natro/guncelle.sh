#!/bin/bash
# istanbulhacumre.com — Natro (cPanel) yayın betiği.
#
# cPanel'deki zamanlanmış görev (Cron Jobs) bunu birkaç dakikada bir çalıştırır:
#   /bin/bash $HOME/guncelle.sh >> $HOME/guncelle.log 2>&1
# GitHub'daki herkese açık depoya (istanbulpromo34-max/hacumre) bakar; main dalında yeni bir commit
# varsa docs/ klasörünü public_html'e eşitler. Şifre ya da anahtar gerekmez (depo herkese açık).
# Robotların (Odoo ürün listesi, katalog, Google puanı, fotoğraflar) commit'leri de böylece birkaç
# dakika içinde Natro'ya geçer.
#
# Yayınlanan kopyada js/css bağlantılarına commit kimliği eklenir (?v=...), tarayıcı eski dosyayı
# önbellekten kullanmasın diye — GitHub Pages yayınındaki (pages.yml) damgalamanın aynısı.
# Sunucu ayarları natro/htaccess dosyasından .htaccess olarak kopyalanır.
#
# Elle çalıştırma (cPanel → Terminal varsa):  bash ~/guncelle.sh zorla
# Kaynak: depoda natro/guncelle.sh. Sunucudaki kopyayı değiştirmek yerine depodakini değiştirin;
# betik her yayında kendini depodaki sürümle günceller.

set -uo pipefail
umask 022

SAHIP=istanbulpromo34-max
AD=hacumre
DEPO_URL="https://github.com/$SAHIP/$AD.git"
DEPO="$HOME/.hacumre/depo"
HAZIR="$HOME/.hacumre/hazir"
HEDEF="$HOME/public_html"
KILIT="$HOME/.hacumre/kilit"
mkdir -p "$HOME/.hacumre"

zaman() { date '+%Y-%m-%d %H:%M:%S'; }
not() { echo "$(zaman) $*"; }

# aynı anda iki kopya çalışmasın
if ! mkdir "$KILIT" 2>/dev/null; then
  # 30 dakikadan eski kilit kalmışsa (yarıda kesilen çalışma) kaldır
  if [ -n "$(find "$KILIT" -maxdepth 0 -mmin +30 2>/dev/null)" ]; then rmdir "$KILIT" 2>/dev/null; mkdir "$KILIT" || exit 0
  else exit 0; fi
fi
trap 'rmdir "$KILIT" 2>/dev/null' EXIT

GIT=""
for g in git /usr/bin/git /usr/local/bin/git /usr/local/cpanel/3rdparty/bin/git; do
  if command -v "$g" >/dev/null 2>&1; then GIT="$(command -v "$g")"; break; fi
done

# --- depodaki en son commit ---
if [ -n "$GIT" ]; then
  if [ ! -d "$DEPO/.git" ]; then
    rm -rf "$DEPO"
    not "depo ilk kez indiriliyor ($GIT)"
    "$GIT" clone -q --depth 1 --filter=blob:none --no-checkout "$DEPO_URL" "$DEPO" || { not "HATA: git clone"; exit 1; }
    "$GIT" -C "$DEPO" sparse-checkout set docs natro || { not "HATA: sparse-checkout"; exit 1; }
  fi
  "$GIT" -C "$DEPO" fetch -q --depth 1 origin main || { not "HATA: git fetch"; exit 1; }
  YENI="$("$GIT" -C "$DEPO" rev-parse FETCH_HEAD)"
else
  # git yoksa: son commit'i git'in HTTP adresinden okur, depoyu tar.gz olarak indirir
  YENI="$(curl -fsS "$DEPO_URL/info/refs?service=git-upload-pack" | tr -d '\0' | grep -ao '[0-9a-f]\{40\} refs/heads/main' | head -1 | cut -c1-40)"
  [ -n "$YENI" ] || { not "HATA: son commit okunamadı"; exit 1; }
fi

ESKI="$(cat "$HEDEF/.surum" 2>/dev/null || true)"
if [ "$YENI" = "$ESKI" ] && [ "${1:-}" != "zorla" ]; then exit 0; fi

# --- dosyaları hazırla ---
if [ -n "$GIT" ]; then
  "$GIT" -C "$DEPO" checkout -q --force FETCH_HEAD || { not "HATA: git checkout"; exit 1; }
  KAYNAK="$DEPO"
else
  rm -rf "$HOME/.hacumre/tar"; mkdir -p "$HOME/.hacumre/tar"
  curl -fsSL "https://codeload.github.com/$SAHIP/$AD/tar.gz/$YENI" \
    | tar -xz -C "$HOME/.hacumre/tar" --strip-components=1 "$AD-$YENI/docs" "$AD-$YENI/natro" \
    || { not "HATA: tar.gz indirilemedi"; exit 1; }
  KAYNAK="$HOME/.hacumre/tar"
fi
[ -f "$KAYNAK/docs/index.html" ] || { not "HATA: docs/index.html yok, yayın yapılmadı"; exit 1; }

RSYNC="$(command -v rsync || true)"
rm -rf "$HAZIR"; mkdir -p "$HAZIR"
# hazır kopya dosyaları kopyalamaz, sabit bağlantı (hard link) kurar: yer ve zaman harcamaz.
# Damgalanan html dosyaları sed -i ile yeniden yazıldığı için bağlantı kopar, depodaki asılları bozulmaz.
if ! cp -al "$KAYNAK/docs/." "$HAZIR/" 2>/dev/null; then
  rm -rf "$HAZIR"; mkdir -p "$HAZIR"
  if [ -n "$RSYNC" ]; then "$RSYNC" -a "$KAYNAK/docs/" "$HAZIR/"; else cp -a "$KAYNAK/docs/." "$HAZIR/"; fi
fi
# git yokken tar.gz'deki her dosyanın tarihi commit tarihi olur; o zaman rsync içeriğe bakarak karşılaştırsın
KARSILASTIR=""; [ -z "$GIT" ] && KARSILASTIR="--checksum"

V="${YENI:0:8}"
for d in site.css site.js yorumlar.js urunler-veri.js tablo-veri.js hava.js; do
  grep -rl --include='*.html' "\"$d\"" "$HAZIR" 2>/dev/null | while read -r f; do
    sed -i "s|\"$d\"|\"$d?v=$V\"|g" "$f"
  done
done
cp "$KAYNAK/natro/htaccess" "$HAZIR/.htaccess"
echo "$YENI" > "$HAZIR/.surum"

# --- yayınla: public_html'i hazır kopyayla eşitle ---
# cPanel'in kendi dosyalarına (.well-known: SSL doğrulaması, cgi-bin) dokunulmaz.
mkdir -p "$HEDEF"
if [ -n "$RSYNC" ]; then
  "$RSYNC" -a $KARSILASTIR --delete --delay-updates \
    --exclude='/.well-known/' --exclude='/cgi-bin/' --exclude='/.user.ini' --exclude='/php.ini' --exclude='/error_log' \
    "$HAZIR/" "$HEDEF/" || { not "HATA: rsync"; exit 1; }
else
  cp -a "$HAZIR/." "$HEDEF/" || { not "HATA: kopyalama"; exit 1; }
fi

# betiğin kendisini depodaki sürümle güncelle (bir sonraki çalışmadan geçerli)
cp "$KAYNAK/natro/guncelle.sh" "$HOME/guncelle.sh.yeni" 2>/dev/null && mv "$HOME/guncelle.sh.yeni" "$HOME/guncelle.sh"

not "yayınlandı $V ($(find "$HEDEF" -type f | wc -l) dosya; git: ${GIT:-yok}, rsync: ${RSYNC:-yok})"
