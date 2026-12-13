#!/bin/sh
# Starts the dba MCP server over stdio. Builds it first when dist/ is missing
# or older than src/, so a fresh checkout (e.g. a Claude Code cloud session
# opened from the phone) works without a manual install step.
# All build output goes to stderr: stdout belongs to the MCP protocol.
set -e
cd "$(dirname "$0")/.."

needs_build() {
  [ ! -f dist/index.js ] && return 0
  [ -n "$(find src package.json -newer dist/index.js -print -quit 2>/dev/null)" ]
}

if needs_build; then
  echo "dba-mcp: building (first start in this checkout)..." >&2
  [ -d node_modules ] || npm ci --no-audit --no-fund --loglevel=error >&2
  npm run build --silent >&2
fi

# No macOS Keychain outside macOS: keep the session key in a 0600 file.
if [ "$(uname)" != "Darwin" ] && [ -z "$DBA_MCP_KEY" ]; then
  export DBA_MCP_NO_KEYCHAIN=1
fi

exec node dist/index.js "$@"
