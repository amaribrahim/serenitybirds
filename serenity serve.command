#!/bin/bash
# Local-only: start the preview server and open a page in the browser.
# Usage: ./serve.command [page]   (default: the Serenity copy editor)
# Double-clicking this file in Finder also works.

cd "$(dirname "$0")" || exit 1
PAGE="${1:-tools/copy-editor/}"
PORT=8766
URL="http://127.0.0.1:$PORT/$PAGE"

if lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Server already running on port $PORT, opening $URL"
  open "$URL"
  exit 0
fi

python3 tools/serve.py --port $PORT &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT INT TERM

for _ in $(seq 1 50); do
  curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break
  sleep 0.1
done

echo "Serving at $URL (Ctrl+C to stop)"
open "$URL"
wait $SERVER
