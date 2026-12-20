# Listing Checklist (owner tasks before submitting)

## Developer account
- [ ] Create or use a paid Microsoft developer account for the Edge Add-ons store.

## Package
- [ ] Run `npm run package` and upload `cometflow-shield-1.0.0.zip`.
- [ ] Confirm the zip has `manifest.json` at the root (no extra folder).

## Screenshots
- [ ] Capture screenshots at 1280x800 or 640x480 of:
  - Popup
  - Detailed report
  - Options page
  - Warning page

## Privacy
- [ ] Publish `docs/store/privacy-policy.md` as a public page and add its URL to the listing.
- [ ] Fill the store privacy summary from the policy file.

## Reviewer test notes
- [ ] Load the unpacked extension from `dist`.
- [ ] Trigger the warning with a risky test URL and confirm the warning page appears.
- [ ] Confirm no network calls are made (check browser network panel).

## Final checks
- [ ] Version shows 1.0.0.
- [ ] Icons display at all sizes.
- [ ] All pages (popup, report, warning, options, weekly) open.
