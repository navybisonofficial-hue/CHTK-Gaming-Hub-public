---
name: Post-merge setup
description: Safe, repeatable setup checks after task merges in this Expo and Express project.
---

Keep post-merge database synchronization non-forced so a schema change that could discard data stops for review. Use an in-process Expo web export for build verification; the app's static deployment build assumes Metro is on port 8081, which can already be occupied by the live preview.

**Why:** The post-merge hook runs while existing workflows may still be active, and the deployment-specific build tried to claim the preview's Metro port.

**How to apply:** Run dependency installation, non-forced schema sync, type checks, the server build, and `npx expo export --platform web` from the configured post-merge script.
