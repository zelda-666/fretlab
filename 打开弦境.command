#!/bin/zsh
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -f dist/index.html ]]; then
  npm ci --legacy-peer-deps && npm run build || exit 1
fi
url="http://127.0.0.1:5187/"
if curl -fsS "$url" 2>/dev/null | grep -q 'FretLab';then
  open -a "Microsoft Edge" "$url" || open "$url"
  exit
fi
(sleep 1; open -a "Microsoft Edge" "$url" || open "$url") &
python3 -m http.server 5187 --bind 127.0.0.1 --directory dist
