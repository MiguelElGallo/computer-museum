#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
: "${JOB:=/Volumes/ex1/tmp/computer-museum}"
export JOB
if [ "$JOB" = /Volumes/ex1/tmp/computer-museum ]; then
  test -d /Volumes/ex1 && test "$(stat -f %d /Volumes/ex1)" != "$(stat -f %d /)" || {
    echo 'Mount /Volumes/ex1 or specify JOB on a mounted external volume.' >&2
    exit 1
  }
fi
mkdir -p "$JOB/temp" "$JOB/cache" "$JOB/logs" "$JOB/renders"
mkdir -p "$JOB/cache/home"
export HOME="$JOB/cache/home"
export BLENDER_USER_RESOURCES="$JOB/cache/blender"
export TEMP="$JOB/temp" TMP="$JOB/temp" TMPDIR="$JOB/temp" XDG_CACHE_HOME="$JOB/cache" PYTHONPYCACHEPREFIX="$JOB/cache/py"
blender -b --factory-startup -o "$JOB/renders/render_" --python-exit-code 1 --python blender/build.py -- "$@"
if [ "${1:-}" = "save" ]; then
  blender -b --factory-startup -o "$JOB/renders/check_" --python-exit-code 1 --python blender/verify.py
elif [ "${2:-}" = "animation" ]; then
  blender -b --factory-startup -o "$JOB/renders/check_" --python-exit-code 1 --python blender/verify.py -- "$1"
fi
