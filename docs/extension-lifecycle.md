# Extension Lifecycle

Manifest V3 enforces a strictly event-driven execution environment. This document describes the lifecycles of each extension context.

## 1. Background Service Worker Lifecycle

Unlike Manifest V2's persistent background pages, MV3 background service workers spin up only when needed and suspend when idle to conserve system memory.

### Activation Triggers
- Extension installation or update (`chrome.runtime.onInstalled`).
- Message dispatching from popup or content scripts (`chrome.runtime.onMessage`).
- Alarms triggering (`chrome.alarms`).

### Suspension
- Suspends automatically after approximately 30 seconds of inactivity.
- **Developer Warning**: All in-memory states are discarded upon suspension. Any state information that must survive suspension must be saved in `chrome.storage.local`.

## 2. Popup Lifecycle

The popup window is loaded completely from scratch each time the extension icon is clicked:

1. **Mounting**:
   - Downloads and executes script files.
   - Restores session data asynchronously from `chrome.storage.local`.
   - Obtains the current tab information to customize options.
2. **Execution**:
   - Interacts with storage or background services.
3. **Dismounting**:
   - **Destroyed instantly** when the popup loses focus (e.g. user clicks elsewhere on the screen).
   - All state is lost; only storage changes persist.

## 3. Content Script Lifecycle

Content scripts are injected into matching web pages when the page begins loading. They execute in an isolated execution sandbox, meaning they share the webpage's DOM, but do not share JavaScript variables, objects, or window parameters with the page's scripts. They terminate when the tab is closed or navigated away.
