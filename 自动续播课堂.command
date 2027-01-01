#!/bin/zsh
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -d node_modules/playwright ]]; then
  npm ci --legacy-peer-deps || exit 1
fi
if [[ ! -f dist/index.html ]]; then
  npm run build || exit 1
fi
node launch.mjs
