# Architecture Documentation

## Overview

Reply Mate Desk is a Chrome Extension designed using React, Vite, TailwindCSS, and Google Chrome Extension Manifest V3. The extension architecture separates concerns between user interface presentation, browser background service orchestration, and web-page DOM manipulation.

```
       +---------------------------------------------+
       |               Popup Window (UI)             |
       |  React Components (Home, Login, Common)     |
       |  Hooks (useAuth, useStorage, useChrome)     |
       |  Services (Auth, Storage, Browser)          |
       +--------------------+------------------------+
                            |
                     Message passing
                            |
                            v
       +--------------------+------------------------+
       |             Background Service              |
       |        (Service Worker / Life-Cycle)        |
       +--------------------+------------------------+
                            |
                     Message passing
                            |
                            v
       +--------------------+------------------------+
       |               Content Script                |
       |            (Webpage DOM Context)            |
       +---------------------------------------------+
```

## Execution Contexts

### 1. Popup (React SPA)
- **Role**: Standard React Single Page Application loaded when the user clicks the extension's icon.
- **Lifetime**: Ephemeral. Destroys completely when the popup is closed.
- **Tech Stack**: React 18, TailwindCSS, custom react hooks.
- **State Management**: React Context (`AuthContext`) manages user authentication state, loading, and error states.

### 2. Background (Service Worker)
- **Role**: The main lifecycle worker of the extension. Listens for installation events and manages persistent message relays.
- **Lifetime**: Event-driven. Chrome starts and stops it dynamically depending on activity.
- **State**: Cannot maintain in-memory states reliably. Relies on `chrome.storage.local` to store cached sessions.

### 3. Content Script
- **Role**: Injected directly into pages to interact with webpage DOM contents (e.g. inserting text drafts or reading pages).
- **Lifetime**: Lives as long as the page tab itself.

## Data Persistence & State Syncing
- State is synchronized across contexts through the **Chrome Storage API** (`chrome.storage.local`).
- Custom hook `useStorage` wraps `StorageService`, ensuring that modifications automatically persist and can be reactive in components.
- Standard localStorage acts as a fallback for standard browser testing or development preview loops.

## Message Passing
- Communication between execution contexts relies on `chrome.runtime.sendMessage` and `chrome.runtime.onMessage.addListener`.
- Requests utilize standard JSON actions (e.g., `{ action: 'TEST_MESSAGE', payload: '...' }`).
