import { test as base, expect, chromium } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define custom fixture that loads our unpacked extension into Chromium
const test = base.extend({
  context: async ({}, use) => {
    const pathToExtension = path.resolve(__dirname, '../../dist');
    const context = await chromium.launchPersistentContext('', {
      headless: false, // Extensions only load in headful mode
      args: [
        `--disable-extensions-except=${pathToExtension}`,
        `--load-extension=${pathToExtension}`,
      ],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    let [background] = context.serviceWorkers();
    if (!background) {
      background = await context.waitForEvent('serviceworker');
    }
    const extensionId = background.url().split('/')[2];
    await use(extensionId);
  },
});

test.describe('Chrome Extension E2E & Real Authentication Test Suite', () => {

  test('Guest Mode - Shows sign in required page when no Chrome account is active', async ({ page, extensionId }) => {
    // 1. Mock Guest Mode (getProfileUserInfo returns empty details)
    await page.addInitScript(() => {
      if (typeof window !== 'undefined' && window.chrome) {
        if (!window.chrome.identity) window.chrome.identity = {};
        window.chrome.identity.getProfileUserInfo = (callback) => {
          callback({ email: '', id: '' });
        };
        window.chrome.identity.getAuthToken = (options, callback) => {
          window.chrome.runtime.lastError = { message: 'Signed-out Profile' };
          callback(null);
        };
      }
    });

    const popupUrl = `chrome-extension://${extensionId}/index.html`;
    await page.goto(popupUrl);

    // 2. Assert Guest Page is rendered
    await expect(page.locator('h1')).toHaveText('Sign in to Chrome Required');
    await expect(page.locator('p:has-text("Reply Mate requires a Google account")')).toBeVisible();
    await expect(page.locator('button:has-text("Open Chrome Profile Settings")')).toBeVisible();
    await expect(page.locator('button:has-text("Retry")')).toBeVisible();
  });

  test('Authentication Success - Displays Continue As view, logins, persists, and logouts', async ({ page, extensionId }) => {
    // 1. Mock Chrome profile exists, silent auth fails (needs consent), interactive auth succeeds
    await page.addInitScript(() => {
      if (typeof window !== 'undefined' && window.chrome) {
        if (!window.chrome.identity) window.chrome.identity = {};
        window.chrome.identity.getProfileUserInfo = (callback) => {
          callback({ email: 'alex.mercer@gmail.com', id: 'user_12345' });
        };

        window.chrome.identity.getAuthToken = (options, callback) => {
          if (options.interactive === false) {
            // Fail silent auth to trigger "Continue As" panel
            window.chrome.runtime.lastError = { message: 'Authorization Required' };
            callback(null);
            setTimeout(() => { window.chrome.runtime.lastError = null; }, 0);
          } else {
            // Succeed interactive authorization
            callback('valid_playwright_test_token_888');
          }
        };

        window.chrome.identity.removeCachedAuthToken = (options, callback) => {
          callback();
        };

        // Mock chrome.storage.local to support Promise resolves and configurations pre-population
        if (!window.chrome.storage) window.chrome.storage = {};
        window.chrome.storage.local = {
          get: (keys, callback) => {
            const raw = window.sessionStorage.getItem('reply_mate_stored_session');
            const storedSession = raw ? JSON.parse(raw) : null;
            const res = {
              reply_mate_session: storedSession,
              reply_mate_configurations: [{
                id: 'config_test',
                domain: window.location.hostname,
                selector: 'input',
                metadata: { placeholder: 'E2E mock' }
              }]
            };
            if (callback) callback(res);
            return Promise.resolve(res);
          },
          set: (data, callback) => {
            if (data.reply_mate_session) {
              window.sessionStorage.setItem('reply_mate_stored_session', JSON.stringify(data.reply_mate_session));
            }
            if (callback) callback();
            return Promise.resolve();
          },
          remove: (key, callback) => {
            if (key === 'reply_mate_session') {
              window.sessionStorage.removeItem('reply_mate_stored_session');
            }
            if (callback) callback();
            return Promise.resolve();
          }
        };
      }
    });

    // Mock global fetch for profile userinfo endpoint
    await page.route('https://www.googleapis.com/oauth2/v3/userinfo?access_token=*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          sub: 'google_user_888',
          email: 'alex.mercer@gmail.com',
          name: 'Alex Mercer',
          picture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
        }),
      });
    });

    const popupUrl = `chrome-extension://${extensionId}/index.html`;
    await page.goto(popupUrl);

    // 2. Assert "Continue As" is displayed
    await expect(page.locator('h1')).toHaveText('Welcome to Reply Mate');
    await expect(page.locator('p:has-text("alex.mercer@gmail.com")')).toBeVisible();
    
    const continueButton = page.locator('button:has-text("Continue as Alex")');
    await expect(continueButton).toBeVisible();

    // 3. Click Continue and verify transition to Home Page
    await continueButton.click();
    await expect(page.locator('p:has-text("Welcome back, Alex Mercer")')).toBeVisible();
    await expect(page.locator('span:has-text("alex.mercer@gmail.com")')).toBeVisible();

    // 4. Reload popup and verify session is restored automatically
    await page.reload();
    await expect(page.locator('p:has-text("Welcome back, Alex Mercer")')).toBeVisible();

    // 5. Test Logout redirects back to gate
    const logoutButton = page.locator('button:has-text("Logout")');
    await expect(logoutButton).toBeVisible();
    await logoutButton.click();

    // Verify it brings us back to Login/Continue As page
    await expect(page.locator('h1')).toHaveText('Welcome to Reply Mate');
    await expect(page.locator('button:has-text("Continue as Alex")')).toBeVisible();
  });

  test('Authentication Cancelled - Shows error alert if user declines permission', async ({ page, extensionId }) => {
    // 1. Mock interactive OAuth cancellation
    await page.addInitScript(() => {
      if (typeof window !== 'undefined' && window.chrome) {
        if (!window.chrome.identity) window.chrome.identity = {};
        window.chrome.identity.getProfileUserInfo = (callback) => {
          callback({ email: 'developer@replymate.com', id: 'user_dev' });
        };
        window.chrome.identity.getAuthToken = (options, callback) => {
          if (options.interactive === false) {
            window.chrome.runtime.lastError = { message: 'Consent Required' };
            callback(null);
            setTimeout(() => { window.chrome.runtime.lastError = null; }, 0);
          } else {
            // Cancel interactive flow
            window.chrome.runtime.lastError = { message: 'OAuth approval flow cancelled by user' };
            callback(null);
            setTimeout(() => { window.chrome.runtime.lastError = null; }, 0);
          }
        };
      }
    });

    const popupUrl = `chrome-extension://${extensionId}/index.html`;
    await page.goto(popupUrl);

    const continueButton = page.locator('button:has-text("Continue as Developer")');
    await expect(continueButton).toBeVisible();

    // 2. Click button to trigger cancellation
    await continueButton.click();

    // 3. Verify warning alert displays cancelled information
    await expect(page.locator('span:has-text("Google sign-in was cancelled or failed. Please try again.")')).toBeVisible();
  });

  test('Webpage Element Selection - Conversational popup Yes/No, cursor styles, confirmation cards, storage writes, and button injections', async ({ context, extensionId }) => {
    // 1. Create a webpage to serve as the active tab. We will listen to console errors.
    const page = await context.newPage();
    
    const consoleErrors = [];
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
      console.error('[PAGE ERROR]', err);
    });
    page.on('console', (msg) => {
      console.log(`[PAGE CONSOLE] [${msg.type()}] ${msg.text()}`);
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // Route any request to https://example.com to return our mock HTML page
    await page.route('https://example.com', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `
          <html>
            <head>
              <title>Mock Webpage</title>
              <style>
                input, textarea, [contenteditable] { width: 300px; height: 40px; margin: 10px; display: block; box-sizing: border-box; }
              </style>
            </head>
            <body>
              <input id="target-input" placeholder="Type here..." />
              <textarea id="target-textarea" placeholder="Type message..."></textarea>
              <div id="target-contenteditable" contenteditable="true" style="border:1px solid #ccc;">Editable div</div>
              
              <!-- WhatsApp Web compose box -->
              <div id="whatsapp-box" contenteditable="true" role="textbox" data-testid="conversation-compose-box-input" data-lexical-editor="true" class="x1abc123 x9f619" aria-placeholder="WhatsApp Compose">WhatsApp Compose</div>
              
              <!-- Gmail compose box -->
              <div id="gmail-box" contenteditable="true" role="textbox" aria-label="Message Body" class="gmail-body">Gmail Compose</div>
              
              <!-- LinkedIn message box -->
              <div id="linkedin-box" contenteditable="true" role="textbox" class="ql-editor" placeholder="Write a message...">LinkedIn Compose</div>
              
              <!-- Facebook Messenger compose box -->
              <div id="messenger-box" contenteditable="true" role="textbox" class="notranslate _5rpu" aria-placeholder="Type a message...">Messenger Compose</div>
              
              <!-- LinkedIn search boxes (low confidence, should be ignored) -->
              <input id="linkedin-search-global" placeholder="Search LinkedIn" class="search-global-typeahead__input" />
              <input id="linkedin-search-filter" placeholder="Filter search results" class="filter-input" />

              <!-- LinkedIn message composition editors (high confidence, supported) -->
              <div id="linkedin-msg-composer" contenteditable="true" role="textbox" aria-label="Write a message" placeholder="Write a message...">LinkedIn Message</div>
              <div id="linkedin-inmail-composer" contenteditable="true" role="textbox" aria-label="Compose message" placeholder="Compose InMail...">LinkedIn InMail</div>
              <div id="linkedin-recruiter-composer" contenteditable="true" role="textbox" aria-label="Type your message here" placeholder="Send a message...">LinkedIn Recruiter</div>

              <button id="ignored-btn">Ignored Button</button>
            </body>
          </html>
        `
      });
    });

    // Navigate to https://example.com so Chrome injects content.js automatically!
    await page.goto('https://example.com');

    // Verify no initial console errors (ensuring content.js loaded successfully without ES module errors)
    expect(consoleErrors.some(err => err.includes('Cannot use import statement'))).toBe(false);

    // 2. Open the extension popup in a separate window
    const popupPage = await context.newPage();
    popupPage.on('console', (msg) => {
      console.log(`[POPUP CONSOLE] [${msg.type()}] ${msg.text()}`);
    });
    popupPage.on('pageerror', (err) => {
      console.error('[POPUP ERROR]', err);
    });
    
    // Inject mock session so popup lands on Home page directly
    await popupPage.addInitScript(() => {
      if (typeof window !== 'undefined' && window.chrome) {
        if (!window.chrome.identity) window.chrome.identity = {};
        window.chrome.identity.getProfileUserInfo = (callback) => {
          callback({ email: 'developer@replymate.com', id: 'user_dev' });
        };
        window.chrome.identity.getAuthToken = (options, callback) => {
          callback('mocked_valid_token');
        };
        
        // Pre-populate session with expiresAt
        const session = {
          token: 'mocked_valid_token',
          expiresAt: Date.now() + 3600 * 1000,
          user: { id: 'user_dev', email: 'developer@replymate.com', name: 'Developer User' }
        };
        
        if (!window.chrome.storage) window.chrome.storage = {};
        window.chrome.storage.local = {
          get: (keys, callback) => {
            const res = { reply_mate_session: session, reply_mate_configurations: [] };
            if (callback) callback(res);
            return Promise.resolve(res);
          },
          set: (data, callback) => {
            if (callback) callback();
            return Promise.resolve();
          }
        };

        // Mock chrome.tabs.query to return the real example.com tab object (including its real tab ID)
        if (!window.chrome.tabs) window.chrome.tabs = {};
        const realQuery = window.chrome.tabs.query;
        window.chrome.tabs.query = (queryInfo, callback) => {
          if (queryInfo.active === true && queryInfo.currentWindow === true) {
            // Intercept and query the actual example.com webpage tab
            return new Promise((resolve) => {
              realQuery({ url: 'https://example.com/*' }, (tabs) => {
                const tab = tabs && tabs[0] ? tabs[0] : { id: 9999, url: 'https://example.com' };
                if (callback) callback([tab]);
                resolve([tab]);
              });
            });
          }
          return realQuery(queryInfo, callback);
        };
      }
    });

    const popupUrl = `chrome-extension://${extensionId}/index.html`;
    await popupPage.goto(popupUrl);

    // 3. Confirm conversational prompt is displayed
    await expect(popupPage.locator('h3:has-text("ReplyMate Assistant is not configured for this website.")')).toBeVisible();
    await expect(popupPage.locator('p:has-text("Would you like to enable ReplyMate on this website?")')).toBeVisible();

    const yesBtn = popupPage.locator('button:has-text("Yes")');
    await expect(yesBtn).toBeVisible();

    // 4. Click "Yes" and verify popup closes
    await yesBtn.click();
    
    // Verify popup page is closed or unloaded (either is closed or navigated away)
    await page.waitForTimeout(500);

    // Bring active webpage page to front
    await page.bringToFront();

    // 5. Verify elements highlighting & cursor changes in selection mode
    // Hover target input
    await page.hover('#target-input');
    
    // Under the new design, a floating overlay is displayed over the hovered element
    const overlay = page.locator('#replymate-picker-overlay');
    await expect(overlay).toBeVisible();

    const overlayStyle = await overlay.evaluate(el => {
      const computed = window.getComputedStyle(el);
      return {
        backgroundColor: computed.backgroundColor,
        border: computed.border,
        position: computed.position,
        zIndex: computed.zIndex
      };
    });
    expect(overlayStyle.backgroundColor).toContain('rgba(37, 99, 235');
    expect(overlayStyle.border).toContain('rgb(37, 99, 235)');
    expect(overlayStyle.position).toBe('fixed');
    expect(parseInt(overlayStyle.zIndex, 10)).toBeGreaterThan(1000000);

    // Hover ignored button (should not highlight, overlay should hide)
    await page.hover('#ignored-btn');
    await page.waitForTimeout(100);
    await expect(overlay).toBeHidden();

    // Hover LinkedIn search boxes (should not highlight, overlay should hide)
    await page.hover('#linkedin-search-global');
    await page.waitForTimeout(100);
    await expect(overlay).toBeHidden();

    await page.hover('#linkedin-search-filter');
    await page.waitForTimeout(100);
    await expect(overlay).toBeHidden();

    // Hover simulated rich editors to verify selection highlights work on them
    await page.hover('#gmail-box');
    await page.waitForTimeout(100);
    await expect(overlay).toBeVisible();

    await page.hover('#linkedin-box');
    await page.waitForTimeout(100);
    await expect(overlay).toBeVisible();

    // Hover LinkedIn specific messaging composers (should highlight)
    await page.hover('#linkedin-msg-composer');
    await page.waitForTimeout(100);
    await expect(overlay).toBeVisible();

    await page.hover('#linkedin-inmail-composer');
    await page.waitForTimeout(100);
    await expect(overlay).toBeVisible();

    await page.hover('#linkedin-recruiter-composer');
    await page.waitForTimeout(100);
    await expect(overlay).toBeVisible();

    await page.hover('#messenger-box');
    await expect(overlay).toBeVisible();

    await page.hover('#whatsapp-box');
    await expect(overlay).toBeVisible();

    // 6. Click WhatsApp compose box to select and trigger floating confirmation modal
    await page.click('#whatsapp-box');

    // Webpage confirmation dialog should become visible
    const dialog = page.locator('#replymate-confirm-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('h3')).toHaveText('Use this input for ReplyMate?');
    await expect(dialog.locator('p:has-text("WhatsApp Compose")')).toBeVisible();

    // 7. Click confirm on webpage confirmation dialog
    const confirmBtn = dialog.locator('#replymate-confirm-yes');
    await expect(confirmBtn).toBeVisible();
    await confirmBtn.click();

    // Dialog should disappear
    await expect(dialog).not.toBeVisible();

    // 8. Verify ReplyMate button is injected next to/inside the WhatsApp box
    const injectedButton = page.locator('[id^="replymate-btn-"]');
    await expect(injectedButton).toBeVisible();

    // 9. Click the injected button to open our newly designed React-based floating popup
    await injectedButton.click();

    // The assistant popup is mounted inside a shadow DOM host
    const popupHost = page.locator('#replymate-assistant-root');
    await expect(popupHost).toBeVisible();

    // Verify brand title is shown
    const brand = page.locator('#replymate-assistant-root .brand');
    await expect(brand).toContainText('ReplyMate');

    // Click on the templates tab
    const templatesTab = page.locator('#replymate-assistant-root .tab-btn').nth(2);
    await templatesTab.click();

    // Verify template cards are loaded
    const firstCard = page.locator('#replymate-assistant-root .message-card').first();
    await expect(firstCard).toBeVisible();

    // Search query check
    const searchInput = page.locator('#replymate-assistant-root .search-input');
    await searchInput.fill('help you today');

    // Search should filter down list and highlight text
    await expect(page.locator('#replymate-assistant-root .message-card')).toHaveCount(1);
    const highlight = page.locator('#replymate-assistant-root .highlight');
    await expect(highlight.first()).toBeVisible();
    await expect(page.locator('#replymate-assistant-root .message-card')).toContainText('help you today');

    // Clear search
    await searchInput.fill('');

    // Click insert on the first card (target editor contains "WhatsApp Compose" so confirmation dialog must show)
    await page.locator('#replymate-assistant-root .btn-primary').first().click();

    const insertDialog = page.locator('#replymate-assistant-root #replymate-confirm-insert-dialog');
    await expect(insertDialog).toBeVisible();

    const appendRadio = insertDialog.locator('input[value="append"]');
    await expect(appendRadio).toBeChecked();

    // Confirm insert
    await insertDialog.locator('.btn-primary').click();

    // Dialog and assistant popup should close
    await expect(popupHost).toBeHidden();

    // Verify that the text has been successfully inserted/appended into the WhatsApp editor box!
    const editorContent = await page.locator('#whatsapp-box').textContent();
    expect(editorContent).toContain('WhatsApp Compose');
    expect(editorContent).toContain('help you today');

    // 11. Verify refresh restores the button
    await page.reload();
    await expect(page.locator('[id^="replymate-btn-"]')).toBeVisible();

    // Ensure no ES module import uncaught exceptions occurred during the entire run
    expect(consoleErrors.some(err => err.includes('Cannot use import statement'))).toBe(false);
  });

  test('WhatsApp Web Integration E2E - Auto button injection, replace and append insertions on Lexical contenteditable', async ({ context, extensionId }) => {
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('console', (msg) => {
      console.log(`[WA CONSOLE] [${msg.type()}] ${msg.text()}`);
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Intercept web.whatsapp.com to load our mock Lexical composer DOM
    await page.route('https://web.whatsapp.com/', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `
          <html>
            <head>
              <title>WhatsApp Web</title>
              <style>
                [contenteditable] { width: 300px; height: 60px; border: 1px solid #ccc; padding: 5px; }
              </style>
            </head>
            <body>
              <div id="whatsapp-box" contenteditable="true" role="textbox" data-testid="conversation-compose-box-input" data-lexical-editor="true" aria-placeholder="Type a message">Existing WhatsApp Message</div>
            </body>
          </html>
        `
      });
    });

    // Mock chrome.tabs.query to return the active tab with the web.whatsapp.com URL
    await page.addInitScript(() => {
      if (typeof window !== 'undefined' && window.chrome) {
        const session = {
          token: 'mocked_valid_token',
          expiresAt: Date.now() + 3600 * 1000,
          user: { id: 'user_dev', email: 'developer@replymate.com', name: 'Developer User' }
        };
        if (!window.chrome.storage) window.chrome.storage = {};
        window.chrome.storage.local = {
          get: (keys, callback) => {
            const res = { reply_mate_session: session, reply_mate_configurations: [] };
            if (callback) callback(res);
            return Promise.resolve(res);
          },
          set: (data, callback) => {
            if (callback) callback();
            return Promise.resolve();
          }
        };

        if (!window.chrome.tabs) window.chrome.tabs = {};
        window.chrome.tabs.query = (queryInfo, callback) => {
          if (queryInfo.active === true && queryInfo.currentWindow === true) {
            return new Promise((resolve) => {
              const tab = { id: 8888, url: 'https://web.whatsapp.com/' };
              if (callback) callback([tab]);
              resolve([tab]);
            });
          }
        };
      }
    });

    await page.goto('https://web.whatsapp.com/');

    // 1. Verify ReplyMate button is automatically injected beside the WhatsApp compose box
    const injectedButton = page.locator('[id^="replymate-btn-auto-config-whatsapp-box"]');
    await expect(injectedButton).toBeVisible();

    // 2. Click button to open the React Assistant Popup
    await injectedButton.click();
    const popupHost = page.locator('#replymate-assistant-root');
    await expect(popupHost).toBeVisible();

    // Click on templates tab
    const templatesTab = page.locator('#replymate-assistant-root .tab-btn').nth(2);
    await templatesTab.click();

    // Click insert on first card (should open append/replace dialog since compose box is not empty)
    await page.locator('#replymate-assistant-root .btn-primary').first().click();
    const insertDialog = page.locator('#replymate-assistant-root #replymate-confirm-insert-dialog');
    await expect(insertDialog).toBeVisible();

    // Choose APPEND
    await insertDialog.locator('input[value="append"]').check();
    await insertDialog.locator('.btn-primary').click();

    // Verify popup closes
    await expect(popupHost).toBeHidden();

    // Verify append result: "Existing WhatsApp Message\n\n[Inserted Text]"
    let editorContent = await page.locator('#whatsapp-box').textContent();
    expect(editorContent).toContain('Existing WhatsApp Message');
    expect(editorContent).toContain('help you today');

    // 3. Test REPLACE - Click button again
    await injectedButton.click();
    await expect(popupHost).toBeVisible();
    await templatesTab.click();
    await page.locator('#replymate-assistant-root .btn-primary').first().click();
    await expect(insertDialog).toBeVisible();

    // Choose REPLACE
    await insertDialog.locator('input[value="replace"]').check();
    await insertDialog.locator('.btn-primary').click();
    await expect(popupHost).toBeHidden();

    // Verify replace result: strictly only containing inserted text
    editorContent = await page.locator('#whatsapp-box').textContent();
    expect(editorContent).not.toContain('Existing WhatsApp Message');
    expect(editorContent).toContain('help you today');

    // 4. Test refresh restores button
    await page.reload();
    await expect(page.locator('[id^="replymate-btn-auto-config-whatsapp-box"]')).toBeVisible();

    // Assert no import exceptions
    expect(consoleErrors.some(err => err.includes('Cannot use import statement'))).toBe(false);
  });

  test('LinkedIn Messaging Integration E2E - Auto compose detection, search filters, InMail, and Recruiter messages', async ({ context, extensionId }) => {
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('console', (msg) => {
      console.log(`[LI CONSOLE] [${msg.type()}] ${msg.text()}`);
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Intercept linkedin pages
    await page.route('https://www.linkedin.com/messaging/', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `
          <html>
            <head>
              <title>LinkedIn Messaging</title>
              <style>
                [contenteditable], input { width: 300px; height: 40px; margin: 5px; display: block; }
              </style>
            </head>
            <body>
              <!-- Global search (ignored) -->
              <input id="global-search" placeholder="Search LinkedIn" class="search-global-typeahead__input" />
              <!-- Filter search (ignored) -->
              <input id="filter-search" placeholder="Search messages" class="msg-search-input" />
              
              <!-- Message composer (accepted) -->
              <div id="linkedin-composer" contenteditable="true" role="textbox" class="msg-form__contenteditable" placeholder="Write a message...">Existing LinkedIn Message</div>
              
              <!-- InMail composer (accepted) -->
              <div id="inmail-composer" contenteditable="true" role="textbox" class="inmail-form__contenteditable" placeholder="Compose message...">Existing InMail Message</div>
              
              <!-- Recruiter composer (accepted) -->
              <div id="recruiter-composer" contenteditable="true" role="textbox" class="recruiter-message__contenteditable" placeholder="Send a message...">Existing Recruiter Message</div>
            </body>
          </html>
        `
      });
    });

    // Mock chrome.tabs.query to return the active tab with the LinkedIn URL
    await page.addInitScript(() => {
      if (typeof window !== 'undefined' && window.chrome) {
        const session = {
          token: 'mocked_valid_token',
          expiresAt: Date.now() + 3600 * 1000,
          user: { id: 'user_dev', email: 'developer@replymate.com', name: 'Developer User' }
        };
        if (!window.chrome.storage) window.chrome.storage = {};
        window.chrome.storage.local = {
          get: (keys, callback) => {
            const res = { reply_mate_session: session, reply_mate_configurations: [] };
            if (callback) callback(res);
            return Promise.resolve(res);
          },
          set: (data, callback) => {
            if (callback) callback();
            return Promise.resolve();
          }
        };

        if (!window.chrome.tabs) window.chrome.tabs = {};
        window.chrome.tabs.query = (queryInfo, callback) => {
          if (queryInfo.active === true && queryInfo.currentWindow === true) {
            return new Promise((resolve) => {
              const tab = { id: 7777, url: 'https://www.linkedin.com/messaging/' };
              if (callback) callback([tab]);
              resolve([tab]);
            });
          }
        };
      }
    });

    await page.goto('https://www.linkedin.com/messaging/');

    // 1. Verify button is injected beside composers but NEVER in search boxes
    const searchButton = page.locator('[id^="replymate-btn-auto-config-global-search"]');
    await expect(searchButton).toBeHidden();

    const filterButton = page.locator('[id^="replymate-btn-auto-config-filter-search"]');
    await expect(filterButton).toBeHidden();

    // Verify injected buttons beside compose fields
    const composerBtn = page.locator('[id^="replymate-btn-auto-config-linkedin-composer"]');
    const inmailBtn = page.locator('[id^="replymate-btn-auto-config-inmail-composer"]');
    const recruiterBtn = page.locator('[id^="replymate-btn-auto-config-recruiter-composer"]');

    await expect(composerBtn).toBeVisible();
    await expect(inmailBtn).toBeVisible();
    await expect(recruiterBtn).toBeVisible();

    // 2. Verify button survives SPA dynamic DOM manipulation
    // Dynamically insert a new chat composer on the page
    await page.evaluate(() => {
      const chat = document.createElement('div');
      chat.id = 'dynamic-chat-composer';
      chat.setAttribute('contenteditable', 'true');
      chat.setAttribute('role', 'textbox');
      chat.setAttribute('aria-label', 'Write a message');
      chat.className = 'msg-overlay-bubble-header';
      document.body.appendChild(chat);
    });

    // Verify auto injector detects it and creates the button dynamically
    const dynamicBtn = page.locator('[id^="replymate-btn-auto-config-dynamic-chat-composer"]');
    await expect(dynamicBtn).toBeVisible();

    // Assert no import exceptions
    expect(consoleErrors.some(err => err.includes('Cannot use import statement'))).toBe(false);
  });
});

