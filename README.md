# Cometflow Shield

Privacy-first, local website safety, phishing detection, tracker and ad blocking for Microsoft Edge.

## Build

```bash
npm install
npm run build
npm test
npm run package
```

## Icons

Icons are generated from a single source SVG (`public/icons/icon.svg`) into 16, 32, 48, and 128 px PNGs via `npm run icons`.

## Install in Microsoft Edge (unpacked) - no build needed

You can install Cometflow Shield without building anything.

Option A - use the unpacked folder:

1. Download the `cometflow-shield-unpacked/` folder from this repository (or extract `cometflow-shield-1.0.0.zip`).
2. Open Edge and go to `edge://extensions`.
3. Enable "Developer mode" (toggle in the left sidebar).
4. Click "Load unpacked".
5. Select the downloaded unpacked folder (the one that contains `manifest.json`).
6. Pin Cometflow Shield to the toolbar.

Option B - from a local build:

1. Open Edge and go to `edge://extensions`.
2. Enable "Developer mode".
3. Click "Load unpacked".
4. Select the `dist` folder from this project.
5. Pin Cometflow Shield to the toolbar.

## Features

- Local phishing and URL risk scanning with a 0-100 risk score (Low/Moderate/High/Critical).
- Tracker and ad blocking using two bundled local rulesets (Manifest V3 declarativeNetRequest). No remote lists.
- Separate toggles for "Block trackers" and "Block ads", both default on, stored locally.
- Separate blocked counts for trackers and ads, plus combined total, on the current page.
- Per-page blocked list with each domain labeled tracker or ad.
- Warning interstitial for High/Critical risk sites, with "Go back to safety" and confirmed "Continue anyway".
- Setting "Warn me about risky sites" (default on).
- Toolbar badge showing blocked count or risk hint, colored by risk level (toggle available).
- Right-click "Check this link with Cometflow Shield" analyzes a link URL locally and opens the report.
- Page-level checks: password/card forms on HTTP, cross-domain form posts, hidden iframes, mixed content.
- Form guard: in-page confirmation before risky form submits (HTTP, cross-domain, sensitive on risky page).
- Trusted sites exceptions: skip blocking and warnings for trusted domains and subdomains.
- Recent scans history (last 50) with rescan and clear.
- Options page with all settings, trusted sites, history, and privacy data controls (export/reset).
- Weekly privacy report: trackers vs ads blocked, sites scanned, high-risk sites warned.
- Detailed report page with rule IDs, evidence and explanations.
- Keyboard shortcut Ctrl+Shift+S (Cmd+Shift+S on Mac) to scan the current tab.

## Permissions

- storage: local settings and stats.
- activeTab: current tab URL and per-page counts.
- declarativeNetRequest: local blocking rules.
- declarativeNetRequestFeedback: real-time block counting in unpacked builds.
- webNavigation: top-level navigation events for risky-site warnings and badge updates.
- contextMenus: right-click link checking.

## Store preparation

Store listing text, privacy policy, permissions list, and submission checklist are in `docs/store/` and `permissions.md`.

## Packaging

Run `npm run package` to build and create `cometflow-shield-<version>.zip` for store upload.

## Packaged-build counting note

In an installed (store) build, real-time block counting via declarativeNetRequestFeedback is unavailable. The extension falls back to getMatchedRules for per-page counts when you open the popup. Weekly totals may be limited in that mode.

## Privacy

All scanning, blocking, page checks, form guard and warnings run locally in the browser. No URLs, page content, or telemetry are transmitted. No remote calls are made. History stays on this device.
