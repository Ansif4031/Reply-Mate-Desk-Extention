# Reply Mate Desk - Browser Extension

Reply Mate Desk is a production-grade Chrome Extension designed as a virtual AI drafting assistant. Built with a modern tech stack (React, Vite, TailwindCSS, ES Modules, Manifest V3), it leverages modular services and hooks for robustness, testability, and styling.

---

## Folder Structure

```
├── docs/                           # Extensive guides (Architecture, Setup, etc.)
├── extension/                      # Extension-specific files (Manifest, Service worker)
├── src/                            # React application SPA
│   ├── components/                 # Reusable UI controls and templates
│   ├── hooks/                      # Custom hooks wrapping business logic
│   ├── services/                   # Decoupled Browser, Auth, and Storage services
│   ├── context/                    # Authentication Context
│   └── styles/                     # Tailwind entry stylesheets
├── tests/                          # Automated Unit and Playwright E2E suites
├── scripts/                        # Automated extension post-build validations
├── vite.config.js                  # Module packager configuration
└── playwright.config.js            # E2E runner setup
```

See [Folder Structure Guide](file:///docs/folder-structure.md) for more details.

---

## Installation

1. Clone the repository and enter the directory.
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Generate extension icons:
   ```bash
   node scripts/generate-icons.js
   ```

---

## Development

Run the Vite SPA in hot-reload browser mode to quickly test pages and state transitions:
```bash
npm run dev
```

---

## Building and Packaging

Compile the React app and copy Manifest assets to the build folder:
```bash
npm run build
```
The compiled output is saved in `./dist`.

---

## Loading the Unpacked Extension in Chrome

1. Open Google Chrome and navigate to `chrome://extensions`.
2. Toggle the **Developer mode** switch in the top right.
3. Click the **Load unpacked** button in the top left.
4. Select the `./dist` folder from your build output.
5. The extension is now loaded and available in your browser toolbar!

---

## Authentication Flow

The extension utilizes Chrome's native identity system:
- It calls `chrome.identity.getAuthToken({ interactive: true })` to request access tokens.
- On standard browser tabs or outside the extension (e.g. unit tests or Vite preview dev environments), the service automatically falls back to a Mock user profile (`Alex Mercer`).
- Sessions are cached securely using `chrome.storage.local`.

Read the [Authentication Document](file:///docs/authentication.md) for complete details.

---

## Testing and Verification

Run our full verification pipeline:
- **Lint**: `npm run lint`
- **Unit Tests**: `npm run test`
- **Validation**: `npm run validate-extension`
- **E2E Tests**: `npm run test:e2e`
- **All-in-One**: `npm run verify`

Read the [Testing Document](file:///docs/testing.md) for details.

---

## Troubleshooting

- **Error: "Could not load background script 'background.js'"**: Ensure you ran `npm run build` so Vite compiled background.js to `dist/`.
- **OAuth Screen block**: Go to Google Cloud Console, setup Consent Screen, add the Extension ID to OAuth client, and insert the client ID in `extension/manifest.json`.

Read the [Troubleshooting Document](file:///docs/troubleshooting.md) for details.

---

## FAQ

#### Can I use this in Firefox or Edge?
Yes. Both Edge and Firefox (Manifest V3) support standard MV3 APIs, although Firefox uses the `browser` namespace instead of `chrome` (our fallback services abstraction supports compatibility).

#### Do I need to be online?
You need internet access for authenticating via Google Identity. If offline or in testing environments, it defaults automatically to local mock credentials.
