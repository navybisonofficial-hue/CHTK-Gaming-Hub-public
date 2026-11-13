---
name: Audit actor snapshots
description: Preserve who performed an action as part of the historical event.
---

Audit history should store the operator's identity at the time of the action, alongside any account reference, rather than relying only on a live user record.

**Why:** Account display names can change and account references can become unavailable, but historical review still needs to identify who made the change.

**How to apply:** For audit events, capture stable-at-event identity fields such as username and display name, and keep the account reference nullable where appropriate.
