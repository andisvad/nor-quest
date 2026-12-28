#!/bin/bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
for runtime in /opt/cpanel/ea-nodejs24/bin /opt/cpanel/ea-nodejs22/bin; do
  if [[ -x "$runtime/node" && -x "$runtime/npm" ]]; then
    export PATH="$runtime:$PATH"
    break
  fi
done

node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (major < 22 || (major === 22 && minor < 13)) { console.error("Nor Quest requires Node.js 22.13 or later."); process.exit(1); }'

npm exec --yes --package=pnpm@11.25.0 -- pnpm install --frozen-lockfile --prod=false
npm exec --yes --package=pnpm@11.25.0 -- pnpm test
npm exec --yes --package=pnpm@11.25.0 -- pnpm build:cpanel

mkdir -p tmp
touch tmp/restart.txt
