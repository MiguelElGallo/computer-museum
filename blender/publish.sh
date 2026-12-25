#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
: "${JOB:=/Volumes/ex1/tmp/computer-museum}"
export TMPDIR="$JOB/temp" TMP="$JOB/temp" TEMP="$JOB/temp"
for angle in desk play deck pressed; do
    cwebp -quiet -q 92 -m 5 "$JOB/renders/$angle.png" -o "public/$angle.webp"
done
node --input-type=module - "$JOB/renders" <<'JS'
import fs from 'node:fs'
const maps = {}
for (const a of ['desk','deck','play']) {
  maps[a] = JSON.parse(fs.readFileSync(process.argv[2]+'/'+a+'.json'))
}
fs.writeFileSync('src/angles.json',JSON.stringify(maps)+'\n')
JS
