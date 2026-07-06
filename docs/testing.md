# Testing Strategy and Execution

To ensure stable deployments, testing spans three separate stages: unit testing, build validation, and end-to-end integration testing.

## 1. Unit Testing (Vitest & JSDOM)

We use **Vitest** and **React Testing Library** to verify components, custom React hooks, and service logic.

- **Mocking Chrome APIs**: We configure a JSDOM environment and mock Chrome Extension global APIs (`chrome.storage.local`, `chrome.runtime`, `chrome.tabs`, `chrome.identity`) using `jest-chrome` combined with custom mock extensions in `tests/unit/setup.js`.
- **Command**:
  ```bash
  npm run test
  ```

## 2. Build Validation (`validate-extension`)

Chrome extensions can build successfully but fail to load in Chrome due to manifest mismatches, missing assets, or incorrect entry points.

- **Checklist**:
  - Confirms `dist/manifest.json` exists and is Version 3.
  - Confirms popup page `dist/popup.html` (renamed or standard `index.html`) exists.
  - Validates all script files (`background.js`, `content.js`) and asset files exist inside `dist`.
  - Verifies that icon files match the filepaths in `manifest.json`.
- **Command**:
  ```bash
  npm run validate-extension
  ```

## 3. End-to-End Browser Testing (Playwright)

We use **Playwright** to launch a clean headless Chromium instance, load the unpacked `./dist` folder as an extension, open the popup, and simulate user interaction.

- **Tests Performed**:
  - Verifies that the popup HTML loads.
  - Verifies the mock login trigger and session persistence.
  - Verifies that re-opening the extension keeps the session active.
  - Verifies that logging out successfully destroys local storage state.
- **Command**:
  ```bash
  npm run test:e2e
  ```

## 4. Verification Suite

The comprehensive verification script runs linting, unit tests, build pipelines, extension validations, and E2E browser checks sequentially:
```bash
npm run verify
```
Any failure instantly halts the execution pipeline.
