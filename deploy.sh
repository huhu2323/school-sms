#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Building sms-fe..."
(cd "$DIR/sms-fe" && npm run build)

echo "Deploying sms-worker (frontend assets + API)..."
(cd "$DIR/sms-worker" && npm run deploy)
