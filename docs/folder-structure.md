# Folder Structure Documentation

Below is the directory design of the project:

```
├── docs/                           # Detailed markdown documentation guides
├── extension/                      # Extension-specific entry scripts and configurations
│   ├── manifest.json               # Extension configuration (Manifest V3)
│   ├── background.js               # Service worker background handler
│   ├── content.js                  # Script injected into webpages
│   └── icons/                      # Extension toolbar and store logo images
├── public/                         # Public assets copied verbatim to build folder
├── scripts/                        # Automation scripts for assets, build, and validation
│   ├── generate-icons.js           # Generates extension mock PNG icons
│   ├── copy-assets.js              # Post-build utility to copy extension assets
│   └── validate-extension.js       # Verifies bundle compilation integrity
├── src/                            # Main React SPA Source
│   ├── assets/                     # Stylesheet/Images
│   ├── components/                 # Presentation layer
│   │   ├── common/                 # Base layout controls (Buttons, Cards, Inputs, Loaders)
│   │   ├── popup/                  # Pop-up window components
│   │   ├── auth/                   # Login/Auth state views
│   │   └── layout/                 # Structural templates (Header, Footer, Container)
│   ├── hooks/                      # Custom hooks (useAuth, useStorage, useChrome)
│   ├── services/                   # Business Logic layer
│   │   ├── auth/                   # Auth token requests and profiles
│   │   ├── storage/                # Chrome storage local read/writes
│   │   └── browser/                # Tab queries and message sending
│   ├── utils/                      # Helper utility scripts
│   ├── constants/                  # Environment variables & constants
│   ├── context/                    # State providers (AuthContext)
│   ├── pages/                      # Screens (Login, Home)
│   ├── styles/                     # Tailwind styling entries
│   ├── App.jsx                     # Root React App component
│   └── main.jsx                    # React entry file
├── tests/                          # Automated tests
│   ├── unit/                       # Component/Hook/Service Vitest unit tests
│   └── e2e/                        # Playwright E2E browser tests
├── vite.config.js                  # Vite builder settings
├── tailwind.config.js              # Tailwind compiler config
└── postcss.config.js               # PostCSS settings
```

## Architectural Design Intent

- **Separation of Presentation and Business Logic**: All Chrome-specific integrations are abstracted within `src/services/` so that components only interact with custom React Hooks.
- **Testability**: Because Chrome APIs are decoupled, Vitest can easily run components and service mocks without needing a loaded extension context.
- **Consistency**: Files under `src/components/common` remain generic and highly reusable.
