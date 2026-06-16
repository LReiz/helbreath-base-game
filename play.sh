#!/bin/bash
# Launch the Helbreath macOS client (connects to 127.0.0.1:2848).
# Make sure start_stack.sh is running in another terminal first.
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT/client/bin"
exec ./helbreath_client
