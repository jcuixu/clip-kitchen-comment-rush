#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

OUT="clip-kitchen-playables.zip"
PACKAGE_FILES="index.html styles.css game.js"

echo "Checking JavaScript syntax..."
node --check game.js

echo "Checking package filenames..."
find $PACKAGE_FILES -type f | while IFS= read -r file; do
  case "$file" in
    *[!A-Za-z0-9._/-]*)
      echo "Unsafe filename: $file" >&2
      exit 1
      ;;
  esac
done

echo "Checking external URLs..."
if grep -RInE "https?://" $PACKAGE_FILES | grep -v "https://www.youtube.com/game_api/v1"; then
  echo "Unexpected external URL found in package files." >&2
  exit 1
fi

echo "Writing $OUT..."
zip -q -X -FS "$OUT" $PACKAGE_FILES

echo "Inspecting ZIP..."
unzip -l "$OUT"

echo "Release package ready: $OUT"
