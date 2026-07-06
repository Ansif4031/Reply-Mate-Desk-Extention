# Troubleshooting Guide

This guide covers common issues encountered during browser extension development, building, and deployment.

## Common Extension Loading Issues

### Error: "Could not load background script 'background.js'"
- **Cause**: The compiled `background.js` is missing from the build output directory (`dist/`).
- **Fix**: Check `vite.config.js` to ensure `rollupOptions.input` includes `background.js`. Verify `npm run build` compiled without errors.

### Error: "Manifest V3 is required"
- **Cause**: Chrome is loaded with an older manifest format, or pointed to a directory that contains a Manifest V2 schema.
- **Fix**: Ensure Chrome is loaded using the unpacked `./dist` directory (which contains the compiled Manifest V3 `manifest.json`), not the development root folder.

## Chrome Identity API (OAuth) Failures

### Error: "OAuth2 client ID is not configured"
- **Cause**: The `oauth2` property in `manifest.json` is misconfigured, or the client ID is not associated with your extension key.
- **Fix**:
  1. Retrieve your extension ID from `chrome://extensions`.
  2. Register your OAuth Consent Screen in the Google Cloud Console.
  3. Create an OAuth Client ID, selecting "Chrome Extension" as application type, and insert the extension ID.
  4. Copy the Client ID back into `extension/manifest.json`.

### Error: "User declined authorization" or "Interaction required"
- **Cause**: The authorization request was cancelled or interrupted.
- **Fix**: Make sure you call `chrome.identity.getAuthToken` with `{ interactive: true }` so Chrome displays the user consent dialog.

## Testing Failures

### Error: "chrome is not defined" in Unit Tests
- **Cause**: Vitest is executing in a pure Node/JSDOM environment without Chrome extension globals mocked.
- **Fix**: Verify `tests/unit/setup.js` is correctly importing `jest-chrome` and assigning the `chrome` global.
