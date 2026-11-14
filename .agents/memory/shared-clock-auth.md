---
name: Shared clock authentication
description: Securely connect the Expo app to CHTK Connect's staff time API.
---

Use Clerk-supported Expo authentication with a native session token for an in-app clock. Do not assume an embedded WebView can reuse the CHTK website's Clerk cookie. The website's time-changing API also rejects cross-site writes, so the site must explicitly support authenticated app requests before the native screen can call it.

**Why:** Expo's regular browser behavior differs by platform, and iOS's `SFSafariViewController` does not share cookies with Safari. Clerk's hosted native flow transfers the resulting session into the app, where it can be stored securely and sent as a bearer token. The website still needs an intentional API origin/authentication policy.

**How to apply:** Register the app's iOS bundle and Android package with Clerk, enable the Native API, use Clerk's secure Expo token cache, and update the website API to accept session bearer tokens while preserving staff/admin authorization and allowing only the app's web origin. Verify the flow on iOS, Android, and web.
