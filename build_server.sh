#!/bin/bash
cd /Users/personalprofile/Documents/code/helbreath/server
export VCPKG_ROOT=/Users/personalprofile/Documents/code/helbreath/vcpkg
export VCPKG_DEFAULT_BINARY_CACHE=/Users/personalprofile/Documents/code/helbreath/.vcpkg-cache
mkdir -p "$VCPKG_DEFAULT_BINARY_CACHE"
export PATH="/opt/homebrew/bin:$VCPKG_ROOT:$PATH"
echo "ninja: $(command -v ninja) ($(ninja --version))"
echo "===== CONFIGURE (most deps from cache; builds libpqxx + gtest fresh) ====="
cmake -B build -S . -G Ninja \
  -DCMAKE_MAKE_PROGRAM=/opt/homebrew/bin/ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_TOOLCHAIN_FILE=$VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake 2>&1
cfg=$?
echo "===== CONFIGURE EXIT: $cfg ====="
if [ $cfg -ne 0 ]; then echo "CONFIGURE FAILED"; exit $cfg; fi
echo "===== BUILD target hgserver ====="
cmake --build build --target hgserver -j8 2>&1
bld=$?
echo "===== BUILD EXIT: $bld ====="
ls -la bin/hgserver 2>&1
