# Setup and Installation Guide

## Requirements
- **Node.js**: v18.0.0 or higher
- **NPM**: v9.0.0 or higher
- **Google Chrome**: (or any Chromium-based browser supporting Manifest V3)

## Development Setup

1. **Clone the repository and enter the directory**:
   ```bash
   cd "Reply mate desk"
   ```

2. **Install all dependencies**:
   ```bash
   npm install
   ```

3. **Generate extension icons**:
   Generate placeholder icons required by the extension manifest:
   ```bash
   node scripts/generate-icons.js
   ```

4. **Start the local development server**:
   Vite starts a hot-reloading development preview for the popup UI:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` to test the popup interface in a standard browser window.

## Building the Extension

To compile the React bundle and bundle the extension-specific assets (manifest, icons, service worker):
```bash
npm run build
```
This output is saved to the `./dist` folder.

## Running Tests

- **Unit tests**: Run Vitest to check services, hooks, and components:
  ```bash
  npm run test
  ```
- **Extension Validation tests**: Verify manifest integrity and file structures:
  ```bash
  npm run validate-extension
  ```
- **E2E tests**: Run Playwright end-to-end integration tests:
  ```bash
  npm run test:e2e
  ```
- **All-in-one verification**: Run linter, unit tests, build, validation, and E2E checks:
  ```bash
  npm run verify
  ```
