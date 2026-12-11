#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
deps="${ATLAS_DEPS:-$(cd .. && pwd)}"
target="${1:-mac-arm}"
out="$deps/atlas-build/$target"
mkdir -p "$out"
quick="$deps/quickjs-2026-06-04"
export ZIG_GLOBAL_CACHE_DIR="$deps/zig-cache"
export ZIG_LOCAL_CACHE_DIR="$deps/zig-local"
case "$target" in
  mac-arm|mac-intel)
    arch=arm64
    [ "$target" = mac-arm ] || arch=x86_64
    compiler="clang -arch $arch -mmacosx-version-min=12.0"
    ray="$deps/raylib-6.0_macos"
    libs="$ray/lib/libraylib.a -framework CoreVideo -framework IOKit -framework Cocoa -framework OpenGL -framework CoreAudio -framework AudioToolbox -framework CoreFoundation -framework CoreGraphics -framework CoreServices"
    ;;
  handheld|windows)
    zig="${ZIG:-$deps/zig-aarch64-macos-0.14.1/zig}"
    if [ "$target" = handheld ]; then
      compiler="$zig cc -target aarch64-linux-gnu.2.28"
      ray="$deps/raylib-6.0_linux_arm64"
      libs="-L$ray/lib -lraylib -lm -lpthread -ldl -Wl,--allow-shlib-undefined"
    else
      compiler="$zig cc -target x86_64-windows-gnu"
      ray="$deps/raylib-6.0_win64_mingw-w64"
      libs="$ray/lib/libraylibdll.a -lm -lwinmm"
    fi
    ;;
  *) exit 2 ;;
esac
for part in quickjs dtoa libregexp libunicode cutils; do
  if [ ! -s "$out/$part.o" ]; then
    $compiler -w -O2 -fwrapv -D_GNU_SOURCE '-DCONFIG_VERSION="2026-06-04"' -c "$quick/$part.c" -o "$out/$part.tmp" && mv "$out/$part.tmp" "$out/$part.o"
  fi
done
[ "${2:-}" != deps ] || exit 0
exe=baseline
[ "$target" != windows ] || exe=baseline.exe
$compiler -O2 -D_GNU_SOURCE -I"$quick" -I"$ray/include" src/native.c "$out"/*.o $libs -o "$out/$exe"
