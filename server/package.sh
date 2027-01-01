#!/usr/bin/env bash
# Builds the site and prepares slopendium-server.tar.gz, ready for install.sh. Works on x64 and arm64.
# It is done away from the server because building takes about 1500 MB of memory.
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
cp server/install.sh server/instala.sh LICENSE "$root/"

# The compiled parts used by images and passwords, for both processors.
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
