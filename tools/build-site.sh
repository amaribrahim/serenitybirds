#!/bin/bash
# Build the publishable site into OUT (default _site): the page, its assets, CNAME and .nojekyll. Nothing else ships.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-_site}"
rm -rf "$OUT"
mkdir -p "$OUT/assets"
cp serenity.html "$OUT/index.html"
cp -R assets/serenity "$OUT/assets/serenity"
find "$OUT" -name .DS_Store -delete
printf 'serenitybirds.com\n' > "$OUT/CNAME"
touch "$OUT/.nojekyll"
