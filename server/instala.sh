#!/usr/bin/env bash
# Pone Slopendium en un servidor Ubuntu o Debian que ya usa otras webs o juegos, sin tocarlos:
# usuario, carpeta, Node, base de datos, puerto y servicio propios, con tope de memoria.
# Solo escucha dentro de la máquina: de fuera se entra por un túnel de Cloudflare.
#
#   sudo bash instala.sh                  instala, o actualiza si ya estaba (si lo nuevo no arranca, vuelve a lo anterior)
#   sudo bash instala.sh admin USUARIO    hace administradora esa cuenta
#   sudo bash instala.sh clave USUARIO    da un enlace para que elija otra contraseña
#   sudo bash instala.sh juego CARPETA [USUARIO]   publica un juego preparado (game.json e imágenes)
#   sudo bash instala.sh direccion URL    cambia la dirección pública
#   sudo bash instala.sh contacto CORREO "NOMBRE"   quién responde de la web: sale en privacidad y contacto
#   sudo bash instala.sh x CUENTA         la cuenta de X de la web; sin cuenta, la quita
#   sudo bash instala.sh estado           cómo va
#   sudo bash instala.sh quita            lo para y lo quita del arranque; los datos se quedan
#
# Todo queda en /opt/slopendium, /etc/slopendium y /var/lib/slopendium.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
S=slopendium
APP=/opt/$S
CONF=/etc/$S/$S.env
DATA=/var/lib/$S
URL="${APP_URL:-https://slopendium.pages.dev}"
# Fijo y poco corriente: es el que conoce el túnel.
PORT=47317

fail() { echo; echo "✗ $*" >&2; exit 1; }
step() { echo "· $*"; }
# shellcheck disable=SC2015
random() { local s; s=$(head -c 400 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9'); echo "${s:0:$1}"; }
as_app() { runuser -u $S -- env HOME=$APP "$@"; }
responds() { curl -fsS -m 3 "http://127.0.0.1:$PORT/api/health" 2>/dev/null | grep -q '"status":"ok"'; }
wait_ready() { local i; for i in $(seq "$1"); do responds && return 0; sleep 1; done; return 1; }
installed() { [ -f $CONF ] && [ -d $APP/app ] || fail 'Primero instálalo: sudo bash instala.sh'; }

[ "$(id -u)" = 0 ] || fail 'Ejecútalo con sudo.'
command -v systemctl >/dev/null || fail 'Este servidor no usa systemd.'

case "${1:-}" in
  estado) systemctl --no-pager -n 15 status $S || true; exit 0 ;;
  quita)
    systemctl disable --now $S $S-copia.timer 2>/dev/null || true
    echo "Parado. Los datos siguen en PostgreSQL (base $S) y en $DATA."; exit 0 ;;
  admin)
    installed; [ -n "${2:-}" ] || fail 'Di qué usuario: sudo bash instala.sh admin tu_usuario'
    (set -a; . $CONF; cd $APP/app; as_app env DATABASE_URL="$DATABASE_URL" $APP/node/bin/node dist-scripts/make-admin.cjs "$2"); exit 0 ;;
  clave)
    installed; [ -n "${2:-}" ] || fail 'Di qué usuario: sudo bash instala.sh clave tu_usuario'
    (set -a; . $CONF; cd $APP/app; as_app env DATABASE_URL="$DATABASE_URL" APP_URL="$APP_URL" $APP/node/bin/node dist-scripts/reset-link.cjs "$2"); exit 0 ;;
  juego)
    installed; [ -f "${2:-}/game.json" ] || fail 'Di la carpeta del juego, con su game.json: sudo bash instala.sh juego carpeta'
    tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT; cp -r "$2/." "$tmp"; chown -R $S:$S "$tmp"
    (set -a; . $CONF; cd $APP/app; as_app env DATABASE_URL="$DATABASE_URL" APP_URL="$APP_URL" UPLOADS_DIR="$UPLOADS_DIR" STORAGE_DRIVER="$STORAGE_DRIVER" MODERATION_MODE="$MODERATION_MODE" \
      $APP/node/bin/node dist-scripts/import-game.cjs "$tmp" ${3:+"$3"}); exit ;;
  direccion)
    installed; [[ "${2:-}" =~ ^https://[a-z0-9.-]+$ ]] || fail 'Pon la dirección entera, sin nada detrás: https://slopendium.com'
    sed -i "s|^APP_URL=.*|APP_URL=$2|" $CONF; systemctl restart $S; wait_ready 40 || fail "No arranca: journalctl -u $S"
    echo "Hecho: $2"; exit 0 ;;
  contacto)
    installed; [[ "${2:-}" =~ ^[^[:space:]@\"\'\\\$\`]+@[^[:space:]@\"\'\\\$\`]+\.[a-zA-Z]{2,}$ ]] || fail 'Pon un correo: sudo bash instala.sh contacto hola@slopendium.com "Tu nombre"'
    [[ "${3:-}" != *[\"\\\$\`]* ]] || fail 'El nombre no puede llevar comillas dobles, $, ` ni \'
    sed -i '/^LEGAL_NAME=/d; /^CONTACT_EMAIL=/d' $CONF; [ -z "$(tail -c1 $CONF)" ] || echo >> $CONF
    printf 'CONTACT_EMAIL="%s"\nLEGAL_NAME="%s"\n' "$2" "${3:-}" >> $CONF
    systemctl restart $S; wait_ready 40 || fail "No arranca: journalctl -u $S"
    echo "Hecho: $2${3:+, $3}"; exit 0 ;;
  x)
    installed; account="${2:-}"; account="${account#@}"
    [[ "$account" =~ ^[A-Za-z0-9_]{0,15}$ ]] || fail 'Pon solo el nombre de la cuenta: sudo bash instala.sh x slopendium'
    sed -i '/^SITE_X=/d' $CONF; [ -z "$(tail -c1 $CONF)" ] || echo >> $CONF
    [ -z "$account" ] || echo "SITE_X=$account" >> $CONF
    systemctl restart $S; wait_ready 40 || fail "No arranca: journalctl -u $S"
    echo "Hecho: ${account:+@}${account:-sin cuenta de X}"; exit 0 ;;
  '') ;;
  *) fail "No conozco «$1». Mira las primeras líneas de este archivo." ;;
esac

# ── Comprobar que cabe, antes de cambiar nada ──
[ -f "$here/app/server.js" ] || fail 'Falta la carpeta app: descomprime el paquete entero.'
case "$(uname -m)" in x86_64) arch=x64 ;; aarch64) arch=arm64 ;; *) fail "Procesador no soportado: $(uname -m)" ;; esac
memory=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo); disk=$(df -Pm /opt | awk 'NR==2{print $4}')
[ "$memory" -ge "${MIN_MB:-450}" ] || fail "Quedan $memory MB de memoria libres y hacen falta unos 450. No he cambiado nada."
[ "$disk" -ge 1200 ] || fail "Quedan $disk MB de disco en /opt y hacen falta 1200. No he cambiado nada."
if ! systemctl is-active -q $S && (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then
  fail "El puerto $PORT ya lo usa otro programa. No he cambiado nada."
fi
psql_admin() { runuser -u postgres -- psql -v ON_ERROR_STOP=1 -Atq "$@"; }
if [ ! -f $CONF ]; then
  { command -v psql && id postgres && psql_admin -c 'select 1'; } >/dev/null 2>&1 ||
    fail 'No encuentro un PostgreSQL en esta máquina. Instálalo con  sudo apt install postgresql  y repite.'
fi

id $S >/dev/null 2>&1 || useradd --system --home-dir $APP --shell /usr/sbin/nologin $S
install -d -m 755 $APP /etc/$S
install -d -m 750 -o $S -g $S $DATA $DATA/uploads $DATA/copias

# ── Node propio, comprobado con su huella ──
if ! $APP/node/bin/node -e 'process.exit(+process.versions.node.split(".")[0] >= 24 ? 0 : 1)' 2>/dev/null; then
  step 'Descargando Node 24'
  base="${NODE_WEB:-https://nodejs.org/dist/latest-v24.x}"; tmp=$(mktemp -d)
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/sums" || fail 'No he podido descargar Node.'
  file=$(grep -oE "node-v24[0-9.]*-linux-$arch\.tar\.xz" "$tmp/sums" | head -1); [ -n "$file" ] || fail 'No encuentro Node 24 para este procesador.'
  curl -fsSL "$base/$file" -o "$tmp/$file" || fail 'No he podido descargar Node.'
  (cd "$tmp" && grep " $file\$" sums | sha256sum -c --quiet -) || fail 'La descarga de Node no coincide con su huella.'
  mkdir "$tmp/node"; tar -xJf "$tmp/$file" -C "$tmp/node" --strip-components=1 --no-same-owner
  rm -rf $APP/node; mv "$tmp/node" $APP/node; chmod -R a+rX $APP/node; rm -rf "$tmp"
fi

# ── Base de datos y ajustes: solo la primera vez ──
if [ ! -f $CONF ]; then
  password=$(random 32); pg_port=$(psql_admin -c 'show port')
  step "Creando la base de datos $S en el PostgreSQL que ya hay"
  verb=create; [ "$(psql_admin -c "select 1 from pg_roles where rolname='$S'")" != 1 ] || verb=alter
  psql_admin <<<"$verb role $S login password '$password' connection limit 15 nosuperuser nocreatedb nocreaterole;"
  [ "$(psql_admin -c "select 1 from pg_database where datname='$S'")" = 1 ] || psql_admin -c "create database $S owner $S"
  psql_admin -c "revoke all on database $S from public"
  database="postgres://$S:$password@127.0.0.1:$pg_port/$S"
  psql "$database" -Atqc 'select 1' >/dev/null 2>&1 || fail "PostgreSQL no me deja entrar por 127.0.0.1:$pg_port con contraseña. Mira pg_hba.conf."
  (umask 077; cat > $CONF.nuevo <<X
APP_NAME=Slopendium
APP_URL=$URL
DATABASE_URL=$database
PORT=$PORT
HOSTNAME=127.0.0.1
NODE_ENV=production
NEXT_TELEMETRY_DISABLED=1
# La pone cloudflare/free/pages.ts
CLIENT_IP_HEADER=x-visitor-ip
# auto: los juegos se publican al instante. manual: los revisas tú antes.
MODERATION_MODE=auto
STORAGE_DRIVER=local
UPLOADS_DIR=$DATA/uploads
# Opcionales: están explicados en .env.example. Al cambiarlos: sudo systemctl restart $S
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_TOKEN=
X
  )
  mv $CONF.nuevo $CONF
fi

# ── La versión nueva, aparte, mientras la de antes sigue funcionando ──
step 'Copiando la web'
rm -rf $APP/nuevo; cp -r "$here/app" $APP/nuevo; chown -R root:root $APP/nuevo; chmod -R a+rX,go-w $APP/nuevo
install -d -o $S -g $S $APP/nuevo/.next/cache

# ── Servicio y copia diaria ──
cat > /etc/systemd/system/$S.service <<X
[Unit]
Description=Slopendium
After=network-online.target postgresql.service
Wants=network-online.target
[Service]
User=$S
WorkingDirectory=$APP/app
EnvironmentFile=$CONF
ExecStartPre=$APP/node/bin/node dist-scripts/migrate.cjs
ExecStart=$APP/node/bin/node --max-old-space-size=384 server.js
Restart=always
RestartSec=5
# Los juegos de esta máquina van por delante.
MemoryMax=700M
CPUWeight=50
Nice=5
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$DATA $APP/app/.next/cache
[Install]
WantedBy=multi-user.target
X
cat > /etc/systemd/system/$S-copia.service <<X
[Unit]
Description=Copia de seguridad de Slopendium
[Service]
Type=oneshot
User=$S
EnvironmentFile=$CONF
Nice=15
ExecStart=/bin/bash -c 'set -e; f=$DATA/copias/\$\$(date +%%F-%%H%%M%%S).dump; pg_dump "\$\$DATABASE_URL" -Fc > \$\$f.parte; mv \$\$f.parte \$\$f; ls -1t $DATA/copias/*.dump | tail -n +15 | xargs -r rm --'
X
cat > /etc/systemd/system/$S-copia.timer <<X
[Unit]
Description=Copia diaria de Slopendium
[Timer]
OnCalendar=*-*-* 04:40
Persistent=true
[Install]
WantedBy=timers.target
X
systemctl daemon-reload

# ── Cambiar lo viejo por lo nuevo; si no arranca, marcha atrás ──
if [ -d $APP/app ]; then
  step 'Copia de seguridad antes de actualizar'
  systemctl start $S-copia || fail 'La copia ha fallado, así que no actualizo.'
fi
systemctl stop $S 2>/dev/null || true
rm -rf $APP/anterior; [ ! -d $APP/app ] || mv $APP/app $APP/anterior
mv $APP/nuevo $APP/app
systemctl enable -q $S $S-copia.timer; systemctl start $S-copia.timer
step 'Encendiendo la web'
systemctl start $S || true
if ! wait_ready 45; then
  journalctl -u $S -n 20 --no-pager -o cat || true
  systemctl stop $S || true
  if [ -d $APP/anterior ]; then
    rm -rf $APP/app; mv $APP/anterior $APP/app; systemctl start $S
    wait_ready 45 && fail 'Lo nuevo no arranca. He vuelto a la versión anterior, que ya está funcionando.'
  fi
  fail 'No arranca. Arriba tienes lo último que ha dicho.'
fi

address=$(sed -n 's/^APP_URL=//p' $CONF)
echo; echo "✓ Slopendium está en marcha: $address"
echo '  Crea tu cuenta en la web y hazla administradora:  sudo bash instala.sh admin TU_USUARIO'
