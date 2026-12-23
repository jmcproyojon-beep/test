#!/usr/bin/env bash
# Build the static site. Run from an empty folder that has the repo in ./src:
#   bash src/korkosh/deploy/build.sh <commit sha>   ->  ./public
set -euo pipefail
mkdir -p public
cp -r src/korkosh/. public/
rm -rf public/tests public/deploy public/serve.mjs public/README.md
# a new cache name for each release, so phones pick up the new version
sed -i "s/const BUILD = 'dev'/const BUILD = '${1:0:12}'/" public/sw.js
grep -q "const BUILD = '${1:0:12}'" public/sw.js
npm install --silent --no-save --prefix .tools esbuild@0.25.0
PATH="$PWD/.tools/node_modules/.bin:$PATH" node src/korkosh/deploy/bundle.mjs public
rm public/js/app.tmp.js
test -s public/index.html && test -s public/js/app.js && test -s public/vendor/rnnoise/rnnoise.js
