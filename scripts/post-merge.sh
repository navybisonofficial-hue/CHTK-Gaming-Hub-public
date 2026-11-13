#!/usr/bin/env bash
set -euo pipefail

npm ci --no-audit --no-fund

# Apply schema changes without force; Drizzle will stop rather than discard data
# if a merge introduces a destructive change that needs review.
npm run db:push

npm run check:types
npm run server:build
npx expo export --platform web
