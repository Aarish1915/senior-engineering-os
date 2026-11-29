#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${1:-$(pwd)}"
PLATFORM="${2:-all}"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js (>=18) is required. Install Node.js and re-run."
  exit 1
fi

echo "Installing Senior Engineering Skills into: ${TARGET_DIR} (platform: ${PLATFORM})"
node "${SCRIPT_DIR}/bin/cli.js" init "${TARGET_DIR}"
node "${SCRIPT_DIR}/bin/cli.js" install --platform "${PLATFORM}" --target "${TARGET_DIR}"
echo "Installation complete. Run 'node \"${TARGET_DIR}/scripts/repo-map.js\"' to map your repo."
