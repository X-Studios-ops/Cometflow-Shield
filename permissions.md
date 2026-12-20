# Permissions

Cometflow Shield requests only the permissions it needs. Each one is used only on the device.

- storage: Save settings, trusted sites, scan history, and blocked counts locally.
- activeTab: Read the current tab URL to scan the page you are viewing.
- declarativeNetRequest: Apply the bundled local tracker and ad blocking rules.
- declarativeNetRequestFeedback: Count blocked requests for the per-page and weekly reports in development builds.
- webNavigation: Detect top-level page loads to update the badge and show risky-site warnings.
- contextMenus: Add the right-click "Check this link" action.
