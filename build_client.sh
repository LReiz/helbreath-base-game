#!/bin/bash
cd /Users/personalprofile/Documents/code/helbreath/client
export VCPKG_ROOT=/Users/personalprofile/Documents/code/helbreath/vcpkg
export VCPKG_DEFAULT_BINARY_CACHE=/Users/personalprofile/Documents/code/helbreath/.vcpkg-cache
mkdir -p "$VCPKG_DEFAULT_BINARY_CACHE"
# Put Homebrew tools first so the real ninja + autotools are used (not pyenv shim)
export PATH="/opt/homebrew/bin:$VCPKG_ROOT:$PATH"
echo "ninja: $(command -v ninja) -> $(ninja --version)"
echo "===== CONFIGURE (resumes vcpkg deps from cache; builds libsodium onward) ====="
cmake -B build -S . -G Ninja \
  -DCMAKE_MAKE_PROGRAM=/opt/homebrew/bin/ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_TOOLCHAIN_FILE=$VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake 2>&1
cfg=$?
echo "===== CONFIGURE EXIT: $cfg ====="
if [ $cfg -ne 0 ]; then echo "CONFIGURE FAILED — stopping"; exit $cfg; fi
echo "===== BUILD target helbreath_client ====="
cmake --build build --target helbreath_client -j8 2>&1
bld=$?
echo "===== BUILD EXIT: $bld ====="
ls -la bin/helbreath_client 2>&1
