---
name: Metro temporary workflow logs
description: Replit-generated workflow log folders can disappear while Metro scans them.
---

Metro can crash with `ENOENT` if it recursively watches `.local/state/workflow-logs` while Replit rotates those temporary directories during a workflow restart. Keep that generated tree excluded from Metro's file watcher; treat this failure as environment state, not an application source error.

**Why:** The workflow log folders are transient and may be removed during a scan, leaving Metro watching a path that no longer exists.

**How to apply:** Preserve the Metro exclusion when changing bundler configuration, and check temporary workflow-log paths before editing app code if this watcher error returns.
