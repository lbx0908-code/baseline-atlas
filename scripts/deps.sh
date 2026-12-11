#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
deps="${ATLAS_DEPS:-$(cd .. && pwd)}"
mkdir -p "$deps"
cd "$deps"
if [ ! -d device-input ]; then git clone --depth 1 --branch v1.4.1 https://github.com/gizlet/device-input device-input; fi
if [ ! -d quickjs-2026-06-04 ]; then
  curl -fsSL --retry 3 -o quickjs.tar.xz https://bellard.org/quickjs/quickjs-2026-06-04.tar.xz
  echo 'b376e839b322978313d929fd20663b11ba58b75df5a46c126dd19ea2fa70ad2a  quickjs.tar.xz' | shasum -a 256 -c -
  tar -xJf quickjs.tar.xz
fi
for platform in macos linux_arm64 win64_mingw-w64; do
  [ ! -d "raylib-6.0_$platform" ] || continue
  if [ "$platform" = win64_mingw-w64 ]; then ext=zip; else ext=tar.gz; fi
  name="raylib-6.0_$platform.$ext"
  curl -fsSLO --retry 3 "https://github.com/raysan5/raylib/releases/download/6.0/$name"
  case "$platform" in
    macos) digest=6ae5947fbd36aee4c280e3a2b3e1893316c433e292bda6e94e0f2b037498ad70 ;;
    linux_arm64) digest=d39ca0b36fe865b41b058a5646576e6b98b4875352502b41ed303f2c38a39ec9 ;;
    win64_mingw-w64) digest=69688e025812c8132634c609c30938eda4a3fa14d63c4031108873a4d797e2d3 ;;
  esac
  echo "$digest  $name" | shasum -a 256 -c -
  if [ "$ext" = zip ]; then unzip -qo "$name"; else tar -xzf "$name"; fi
done
if [ -z "${ZIG:-}" ] && [ ! -d zig-aarch64-macos-0.14.1 ]; then
  curl -fsSLo zig.tar.xz https://ziglang.org/download/0.14.1/zig-aarch64-macos-0.14.1.tar.xz
  echo '39f3dc5e79c22088ce878edc821dedb4ca5a1cd9f5ef915e9b3cc3053e8faefa  zig.tar.xz' | shasum -a 256 -c -
  tar -xJf zig.tar.xz
fi
