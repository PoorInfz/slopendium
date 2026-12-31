#!/usr/bin/env bash
# Compila la web y prepara slopendium-server.tar.gz, listo para instala.sh. Sirve para x64 y arm64.
# Se hace fuera del servidor porque compilar pide unos 1500 MB de memoria.
set -euo pipefail
cd "$(dirname "$0")/.."
out="${1:-slopendium-server.tar.gz}"
rm -rf .next
BUILD_STANDALONE=1 npm run build
npm run build:scripts
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
root=$tmp/slopendium-server; mkdir -p "$root"
cp -r .next/standalone "$root/app"
cp -r .next/static "$root/app/.next/static"
cp -r public drizzle dist-scripts "$root/app/"
rm -rf "$root"/app/.env* "$root/app/uploads"
cp server/instala.sh LICENSE "$root/"

# Las piezas compiladas que usan las imágenes y las contraseñas, para los dos procesadores.
modules=$root/app/node_modules
rm -rf "$modules"/@img/*musl* "$modules/@img/sharp-wasm32" "$modules"/@node-rs/*musl*
for name in @img/sharp-linux @img/sharp-libvips-linux @node-rs/argon2-linux; do
  x64=$(ls -d "$modules/$name"-x64*); arm=${x64/x64/arm64}
  version=$(node -p "require('$x64/package.json').version")
  mkdir -p "$arm"
  file=$(cd "$tmp" && npm pack --silent "${arm#"$modules"/}@$version")
  tar -xzf "$tmp/$file" -C "$arm" --strip-components=1
done
tar -C "$tmp" --owner=0 --group=0 -czf "$out" slopendium-server
du -h "$out"
