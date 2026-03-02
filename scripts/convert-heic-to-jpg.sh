#!/bin/bash
# Convert HEIC files to JPG in a directory

DIR="$1"

if [ -z "$DIR" ]; then
  echo "Usage: $0 <directory>"
  exit 1
fi

cd "$DIR" || exit 1

echo "🔄 Converting HEIC files to JPG..."
echo ""

count=0
for file in *.heic; do
  if [ -f "$file" ]; then
    basename="${file%.heic}"
    sips -s format jpeg "$file" --out "${basename}.jpg" > /dev/null 2>&1
    echo "✅ Converted: $file → ${basename}.jpg"
    count=$((count + 1))
  fi
done

echo ""
echo "✅ Converted $count files!"
