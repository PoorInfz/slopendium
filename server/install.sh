#!/usr/bin/env bash
# Installs Slopendium on an Ubuntu or Debian server that already runs other sites or games, without
# touching them: its own user, folder, Node, database, port and service, with a memory cap.
# It only listens inside the machine: from outside, you get in through a Cloudflare tunnel.
#
#   sudo bash install.sh                     installs, or updates if it was already there (if the new version doesn't start, goes back)
#   sudo bash install.sh admin USERNAME      makes that account an administrator
#   sudo bash install.sh password USERNAME   gives a link to choose a new password
#   sudo bash install.sh game FOLDER [USERNAME]   publishes a prepared game (game.json and images)
#   sudo bash install.sh address URL         changes the public address
#   sudo bash install.sh contact EMAIL "NAME"   who is responsible for the site: shown in privacy and contact
#   sudo bash install.sh x ACCOUNT           the site's X account; without one, removes it
#   sudo bash install.sh status              how it's doing
#   sudo bash install.sh remove              stops it and keeps it from starting; the data stays
#
# Everything lives in /opt/slopendium, /etc/slopendium and /var/lib/slopendium.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
S=slopendium
APP=/opt/$S
CONF=/etc/$S/$S.env
DATA=/var/lib/$S
URL="${APP_URL:-https://slopendium.pages.dev}"
# Fixed and uncommon: it's the one the tunnel knows.
PORT=47317

fail() { echo; echo "✗ $*" >&2; exit 1; }
step() { echo "· $*"; }
# shellcheck disable=SC2015
random() { local s; s=$(head -c 400 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9'); echo "${s:0:$1}"; }
as_app() { runuser -u $S -- env HOME=$APP "$@"; }
responds() { curl -fsS -m 3 "http://127.0.0.1:$PORT/api/health" 2>/dev/null | grep -q '"status":"ok"'; }
wait_ready() { local i; for i in $(seq "$1"); do responds && return 0; sleep 1; done; return 1; }
installed() { [ -f $CONF ] && [ -d $APP/app ] || fail 'Install it first: sudo bash install.sh'; }

[ "$(id -u)" = 0 ] || fail 'Run it with sudo.'
command -v systemctl >/dev/null || fail "This server doesn't use systemd."

# The second name of each command is the one it had before version 1.11.
case "${1:-}" in
  status | estado) systemctl --no-pager -n 15 status $S || true; exit 0 ;;
  remove | quita)
    systemctl disable --now $S $S-backup.timer 2>/dev/null || true
    echo "Stopped. The data is still in PostgreSQL (database $S) and in $DATA."; exit 0 ;;
  admin)
    installed; [ -n "${2:-}" ] || fail 'Say which user: sudo bash install.sh admin your_username'
    (set -a; . $CONF; cd $APP/app; as_app env DATABASE_URL="$DATABASE_URL" $APP/node/bin/node dist-scripts/make-admin.cjs "$2"); exit 0 ;;
  password | clave)
    installed; [ -n "${2:-}" ] || fail 'Say which user: sudo bash install.sh password your_username'
    (set -a; . $CONF; cd $APP/app; as_app env DATABASE_URL="$DATABASE_URL" APP_URL="$APP_URL" $APP/node/bin/node dist-scripts/reset-link.cjs "$2"); exit 0 ;;
  game | juego)
    installed; [ -f "${2:-}/game.json" ] || fail "Say the game's folder, with its game.json: sudo bash install.sh game folder"
    tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT; cp -r "$2/." "$tmp"; chown -R $S:$S "$tmp"
    (set -a; . $CONF; cd $APP/app; as_app env DATABASE_URL="$DATABASE_URL" APP_URL="$APP_URL" UPLOADS_DIR="$UPLOADS_DIR" STORAGE_DRIVER="$STORAGE_DRIVER" MODERATION_MODE="$MODERATION_MODE" \
      $APP/node/bin/node dist-scripts/import-game.cjs "$tmp" ${3:+"$3"}); exit ;;
  address | direccion)
    installed; [[ "${2:-}" =~ ^https://[a-z0-9.-]+$ ]] || fail 'Write the whole address, with nothing after it: https://slopendium.com'
    sed -i "s|^APP_URL=.*|APP_URL=$2|" $CONF; systemctl restart $S; wait_ready 40 || fail "It doesn't start: journalctl -u $S"
    echo "Done: $2"; exit 0 ;;
  contact | contacto)
    installed; [[ "${2:-}" =~ ^[^[:space:]@\"\'\\\$\`]+@[^[:space:]@\"\'\\\$\`]+\.[a-zA-Z]{2,}$ ]] || fail 'Give an email address: sudo bash install.sh contact hello@example.com "Your name"'
    [[ "${3:-}" != *[\"\\\$\`]* ]] || fail 'The name can'\''t contain double quotes, $, ` or \'
    sed -i '/^LEGAL_NAME=/d; /^CONTACT_EMAIL=/d' $CONF; [ -z "$(tail -c1 $CONF)" ] || echo >> $CONF
    printf 'CONTACT_EMAIL="%s"\nLEGAL_NAME="%s"\n' "$2" "${3:-}" >> $CONF
    systemctl restart $S; wait_ready 40 || fail "It doesn't start: journalctl -u $S"
    echo "Done: $2${3:+, $3}"; exit 0 ;;
  x)
    installed; account="${2:-}"; account="${account#@}"
    [[ "$account" =~ ^[A-Za-z0-9_]{0,15}$ ]] || fail 'Use only the account name: sudo bash install.sh x slopendium'
    sed -i '/^SITE_X=/d' $CONF; [ -z "$(tail -c1 $CONF)" ] || echo >> $CONF
    [ -z "$account" ] || echo "SITE_X=$account" >> $CONF
    systemctl restart $S; wait_ready 40 || fail "It doesn't start: journalctl -u $S"
    echo "Done: ${account:+@}${account:-no X account}"; exit 0 ;;
  '') ;;
  *) fail "Unknown command: $1. See the first lines of this file." ;;
esac

# ── Check that it fits, before changing anything ──
[ -f "$here/app/server.js" ] || fail 'The app folder is missing: unpack the whole package.'
case "$(uname -m)" in x86_64) arch=x64 ;; aarch64) arch=arm64 ;; *) fail "Unsupported processor: $(uname -m)" ;; esac
memory=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo); disk=$(df -Pm /opt | awk 'NR==2{print $4}')
[ "$memory" -ge "${MIN_MB:-450}" ] || fail "There are $memory MB of free memory and about 450 are needed. Nothing was changed."
[ "$disk" -ge 1200 ] || fail "There are $disk MB of free disk in /opt and 1200 are needed. Nothing was changed."
if ! systemctl is-active -q $S && (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then
  fail "Another program is already using port $PORT. Nothing was changed."
fi
psql_admin() { runuser -u postgres -- psql -v ON_ERROR_STOP=1 -Atq "$@"; }
if [ ! -f $CONF ]; then
  { command -v psql && id postgres && psql_admin -c 'select 1'; } >/dev/null 2>&1 ||
    fail 'No PostgreSQL found on this machine. Install it with  sudo apt install postgresql  and try again.'
fi

id $S >/dev/null 2>&1 || useradd --system --home-dir $APP --shell /usr/sbin/nologin $S
install -d -m 755 $APP /etc/$S
install -d -m 750 -o $S -g $S $DATA $DATA/uploads $DATA/backups

# ── Before version 1.11 the backups had Spanish names ──
if [ -f /etc/systemd/system/$S-copia.timer ]; then
  systemctl disable --now $S-copia.timer 2>/dev/null || true
  rm -f /etc/systemd/system/$S-copia.timer /etc/systemd/system/$S-copia.service
fi
if [ -d $DATA/copias ]; then
  find $DATA/copias -maxdepth 1 -name '*.dump' -exec mv -n -t $DATA/backups {} +
  rmdir $DATA/copias 2>/dev/null || true
fi

# ── Its own Node, verified with its checksum ──
if ! $APP/node/bin/node -e 'process.exit(+process.versions.node.split(".")[0] >= 24 ? 0 : 1)' 2>/dev/null; then
  step 'Downloading Node 24'
  base="${NODE_WEB:-https://nodejs.org/dist/latest-v24.x}"; tmp=$(mktemp -d)
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/sums" || fail "Couldn't download Node."
  file=$(grep -oE "node-v24[0-9.]*-linux-$arch\.tar\.xz" "$tmp/sums" | head -1); [ -n "$file" ] || fail 'No Node 24 found for this processor.'
  curl -fsSL "$base/$file" -o "$tmp/$file" || fail "Couldn't download Node."
  (cd "$tmp" && grep " $file\$" sums | sha256sum -c --quiet -) || fail "The Node download doesn't match its checksum."
  mkdir "$tmp/node"; tar -xJf "$tmp/$file" -C "$tmp/node" --strip-components=1 --no-same-owner
  rm -rf $APP/node; mv "$tmp/node" $APP/node; chmod -R a+rX $APP/node; rm -rf "$tmp"
fi

# ── Database and settings: only the first time ──
if [ ! -f $CONF ]; then
  password=$(random 32); pg_port=$(psql_admin -c 'show port')
  step "Creating the $S database in the existing PostgreSQL"
  verb=create; [ "$(psql_admin -c "select 1 from pg_roles where rolname='$S'")" != 1 ] || verb=alter
  psql_admin <<<"$verb role $S login password '$password' connection limit 15 nosuperuser nocreatedb nocreaterole;"
  [ "$(psql_admin -c "select 1 from pg_database where datname='$S'")" = 1 ] || psql_admin -c "create database $S owner $S"
  psql_admin -c "revoke all on database $S from public"
  database="postgres://$S:$password@127.0.0.1:$pg_port/$S"
  psql "$database" -Atqc 'select 1' >/dev/null 2>&1 || fail "PostgreSQL doesn't allow signing in at 127.0.0.1:$pg_port with a password. Check pg_hba.conf."
  (umask 077; cat > $CONF.new <<X
APP_NAME=Slopendium
APP_URL=$URL
DATABASE_URL=$database
PORT=$PORT
HOSTNAME=127.0.0.1
NODE_ENV=production
NEXT_TELEMETRY_DISABLED=1
# Set by cloudflare/free/pages.ts
CLIENT_IP_HEADER=x-visitor-ip
# auto: games are published instantly. manual: you review them first.
MODERATION_MODE=auto
STORAGE_DRIVER=local
UPLOADS_DIR=$DATA/uploads
# Optional: explained in .env.example. After changing them: sudo systemctl restart $S
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_TOKEN=
X
  )
  mv $CONF.new $CONF
fi

# ── The new version, set aside while the current one keeps running ──
step 'Copying the site'
rm -rf $APP/new; cp -r "$here/app" $APP/new; chown -R root:root $APP/new; chmod -R a+rX,go-w $APP/new
install -d -o $S -g $S $APP/new/.next/cache

# ── Service and daily backup ──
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
# The games on this machine come first.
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
cat > /etc/systemd/system/$S-backup.service <<X
[Unit]
Description=Slopendium backup
[Service]
Type=oneshot
User=$S
EnvironmentFile=$CONF
Nice=15
ExecStart=/bin/bash -c 'set -e; f=$DATA/backups/\$\$(date +%%F-%%H%%M%%S).dump; pg_dump "\$\$DATABASE_URL" -Fc > \$\$f.part; mv \$\$f.part \$\$f; ls -1t $DATA/backups/*.dump | tail -n +15 | xargs -r rm --'
X
cat > /etc/systemd/system/$S-backup.timer <<X
[Unit]
Description=Daily Slopendium backup
[Timer]
OnCalendar=*-*-* 04:40
Persistent=true
[Install]
WantedBy=timers.target
X
systemctl daemon-reload
systemctl enable -q $S-backup.timer; systemctl start $S-backup.timer

# ── Swap the old for the new; if it doesn't start, go back ──
if [ -d $APP/app ]; then
  step 'Backing up before updating'
  systemctl start $S-backup || fail 'The backup failed, so nothing was updated.'
fi
systemctl stop $S 2>/dev/null || true
rm -rf $APP/anterior $APP/previous; [ ! -d $APP/app ] || mv $APP/app $APP/previous
mv $APP/new $APP/app
systemctl enable -q $S
step 'Starting the site'
systemctl start $S || true
if ! wait_ready 45; then
  journalctl -u $S -n 20 --no-pager -o cat || true
  systemctl stop $S || true
  if [ -d $APP/previous ]; then
    rm -rf $APP/app; mv $APP/previous $APP/app; systemctl start $S
    wait_ready 45 && fail "The new version doesn't start. The previous one is back and running."
  fi
  fail "It doesn't start. The last thing it said is above."
fi

address=$(sed -n 's/^APP_URL=//p' $CONF)
echo; echo "✓ Slopendium is running: $address"
echo '  Create your account on the site and make it an administrator:  sudo bash install.sh admin YOUR_USERNAME'
