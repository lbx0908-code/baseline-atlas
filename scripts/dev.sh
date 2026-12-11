#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
py="${PYTHON:-python3}"
case "${1:-}" in
  run) "$py" scripts/build.py web; open dist/Baseline-Atlas.html ;;
  web) "$py" scripts/build.py web ;;
  build) "$py" scripts/build.py web; "$py" scripts/build.py assets; if [ "$(uname -m)" = arm64 ]; then scripts/native.sh mac-arm; else scripts/native.sh mac-intel; fi ;;
  test) node --test scripts/test.cjs ;;
  package)
    shift
    [ "$#" -gt 0 ] || set -- aarch64-unknown-linux-gnu
    for platform do
      case "$platform" in
        aarch64-unknown-linux-gnu) key=handheld ;;
        aarch64-apple-darwin) key=mac-arm ;;
        x86_64-apple-darwin) key=mac-intel ;;
        x86_64-pc-windows-msvc) key=windows ;;
        wasm32-unknown-emscripten) key=web ;;
        *) echo "Unknown platform $platform" >&2; exit 2 ;;
      esac
      if [ "$key" != web ]; then scripts/native.sh "$key"; fi
      "$py" scripts/build.py package "$key"
    done ;;
  *) echo 'Usage: dev.sh run|web|build|test|package [targets]' >&2; exit 2 ;;
esac
