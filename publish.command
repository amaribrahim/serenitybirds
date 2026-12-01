#!/bin/bash
# Test, commit and push the page. A push to main publishes it (GitHub Actions).
# Double-clicking this file in Finder also works.

cd "$(dirname "$0")" || exit 1

pause() { read -n 1 -s -r -p "Press any key to close."; echo; }

if ! node --test tests/*.test.mjs || ! python3 -m unittest discover tests; then
  echo "Tests failed: nothing was published."
  pause
  exit 1
fi

git add -A
if ! git diff --cached --quiet; then
  git commit -m "Publish $(date '+%Y-%m-%d %H:%M')" || { echo "Commit failed. Nothing went live."; pause; exit 1; }
fi

# Push even with nothing new to commit: earlier commits may be unpushed.
if ! git push origin main; then
  echo "Nothing went live."
  pause
  exit 1
fi

echo "Live in about a minute at https://serenitybirds.com"
pause
