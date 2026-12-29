#!/usr/bin/env bash
# Run as the cPanel account, in the private application directory.
set -euo pipefail
cd "$(dirname "$0")/.."
# cPanel Git deployment jobs may not inherit the application's Node.js PATH.
if [[ -x /opt/cpanel/ea-nodejs24/bin/node ]]; then
  export PATH="/opt/cpanel/ea-nodejs24/bin:$PATH"
fi
if [[ "$(node -p 'process.versions.node.split(".")[0]')" != 24 ]]; then
  echo "Nor Quest requires Node.js 24 on the deployment host." >&2
  exit 1
fi
if command -v pnpm >/dev/null && [[ "$(pnpm --version)" == "11.25.0" ]]; then
  pnpm_cmd=(pnpm)
elif command -v npm >/dev/null; then
  pnpm_cmd=(npm exec --yes --package=pnpm@11.25.0 -- pnpm)
elif command -v corepack >/dev/null; then
  pnpm_cmd=(corepack pnpm@11.25.0)
else
  echo "Install pnpm 11.25.0 or enable Corepack for Node.js 24." >&2
  exit 1
fi
"${pnpm_cmd[@]}" install --frozen-lockfile --prod=false
"${pnpm_cmd[@]}" test
"${pnpm_cmd[@]}" build:node
# Passenger restarts the app on its next request.
mkdir -p tmp
touch tmp/restart.txt
