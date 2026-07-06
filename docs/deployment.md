# Deployment Guide

This guide details steps for packing and publishing Reply Mate Desk to the Chrome Web Store.

## 1. Preparing the Production Bundle

1. Run the full verification script to ensure all tests, styles, and integrations pass:
   ```bash
   npm run verify
   ```
2. The compilation output is generated in `./dist`.
3. Check the version number in `extension/manifest.json`. Increase the version (e.g. `1.0.1`) if updating an existing deployment.

## 2. Packaging the Extension

To submit the extension to the Chrome Web Store, package the contents of the `./dist` directory as a ZIP file:

- **Windows (PowerShell)**:
  ```powershell
  Compress-Archive -Path dist\* -DestinationPath reply-mate-desk.zip -Force
  ```
- **macOS / Linux**:
  ```bash
  zip -r reply-mate-desk.zip dist/
  ```

## 3. Chrome Web Store Publishing Steps

1. **Access Developer Dashboard**:
   Go to [Chrome Web Store Developer Console](https://chrome.google.com/webstore/devconsole/).
2. **Pay Developer Registration Fee**:
   Google requires a one-time $5 developer registration fee.
3. **Add New Item**:
   Click "New Item", upload your `reply-mate-desk.zip` file, and click upload.
4. **Fill out Store Listing**:
   - Provide description, screenshots, and icons (128x128).
   - Link your Privacy Policy (required if using the identity permission).
5. **Configure OAuth Screen**:
   - Submit the OAuth screen in Google Cloud Console for verification before extension publication.
6. **Submit for Review**:
   Click "Submit for Review". Google usually completes MV3 extensions review within 24 to 72 hours.
