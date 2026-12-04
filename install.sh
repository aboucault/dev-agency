#!/bin/sh
# Dependency check only: does not install a daemon, plugin, or configuration.
set -eu
if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' 'Node.js 18 ou plus récent est nécessaire : https://nodejs.org/' >&2
  exit 1
fi
major=$(node -p 'Number(process.versions.node.split(".")[0])')
if [ "$major" -lt 18 ]; then
  printf '%s\n' 'Node.js 18 ou plus récent est nécessaire.' >&2
  exit 1
fi
printf '%s\n' 'Node.js détecté. Aucun paquet ni service à installer.' 'Pour démarrer : node server/server.mjs --port 8791'
