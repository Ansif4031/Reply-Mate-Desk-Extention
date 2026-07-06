import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MessageRepository } from '../../src/services/storage/MessageRepository.js';
import { MessageStorageService } from '../../src/services/storage/MessageStorageService.js';
import { EditorInsertionService } from '../../src/services/browser/EditorInsertionService.js';
import { WebsiteIntegrationRegistry } from '../../src/services/browser/WebsiteIntegrationRegistry.js';
import { EditorDetector } from '../../src/services/browser/EditorDetector.js';

// Setup Mock Storage
const mockStorage = {};
vi.stubGlobal('chrome', {
  storage: {
    local: {
      get: vi.fn(async (key) => {
        return { [key]: mockStorage[key] };
      }),
      set: vi.fn(async (data) => {
        Object.keys(data).forEach(k => {
          mockStorage[k] = data[k];
        });
        return true;
      }),
      remove: vi.fn(async (key) => {
        delete mockStorage[key];
        return true;
      }),
      clear: vi.fn(async () => {
        Object.keys(mockStorage).forEach(k => delete mockStorage[k]);
        return true;
      })
    }
  }
});

describe('MessageRepository & Storage tests', () => {
  beforeEach(() => {
    // Clear storage mockup
    Object.keys(mockStorage).forEach(k => delete mockStorage[k]);
  });

  it('getTemplates returns the predefined message templates list', async () => {
    const list = await MessageRepository.getTemplates();
    expect(list.length).toBeGreaterThan(0);
    expect(list[0]).toHaveProperty('category');
    expect(list[0]).toHaveProperty('text');
  });

  it('save stores user message and returns the message object', async () => {
    const msg = await MessageRepository.save('Hello World!');
    expect(msg.text).toBe('Hello World!');
    expect(msg.id).toContain('msg_');

    const list = await MessageRepository.getMyMessages();
    expect(list.length).toBe(1);
    expect(list[0].text).toBe('Hello World!');
  });

  it('update modifies stored user message', async () => {
    const msg = await MessageRepository.save('Original');
    await MessageRepository.update(msg.id, 'Updated text');

    const list = await MessageRepository.getMyMessages();
    expect(list[0].text).toBe('Updated text');
  });

  it('delete removes stored message from all categories', async () => {
    const msg = await MessageRepository.save('Delete Me');
    await MessageRepository.favorite(msg);
    await MessageRepository.addRecent(msg);

    await MessageRepository.delete(msg.id);

    expect((await MessageRepository.getMyMessages()).length).toBe(0);
    expect((await MessageRepository.getFavorites()).length).toBe(0);
    expect((await MessageRepository.getRecent()).length).toBe(0);
  });

  it('favorite and unfavorite toggles flag state', async () => {
    const msg = { id: 'test_fav', text: 'Fav Message' };
    await MessageRepository.favorite(msg);
    expect((await MessageRepository.getFavorites()).length).toBe(1);

    await MessageRepository.unfavorite(msg.id);
    expect((await MessageRepository.getFavorites()).length).toBe(0);
  });

  it('search filters queries correctly per tab', async () => {
    const msg1 = await MessageRepository.save('Apples are tasty');
    const msg2 = await MessageRepository.save('Oranges are sour');

    const match = await MessageRepository.search('apples', 'my-messages');
    expect(match.length).toBe(1);
    expect(match[0].id).toBe(msg1.id);
  });

  it('Initial seed / First install seeding checks', async () => {
    const templates = await MessageRepository.getTemplates();
    expect(templates.length).toBeGreaterThanOrEqual(30);
    const first = templates[0];
    expect(first.isSystem).toBe(true);
    expect(first.isEditable).toBe(false);
    expect(first.searchText).toBeDefined();
    expect(first.searchText.length).toBeGreaterThan(0);
  });

  it('Duplicate prevention on save', async () => {
    const templates = await MessageRepository.getTemplates();
    const lenBefore = templates.length;

    await MessageStorageService.save(templates[0]);
    const templatesAfter = await MessageRepository.getTemplates();
    expect(templatesAfter.length).toBe(lenBefore);
  });

  it('Search matches tags, keywords, and description', async () => {
    // Search a tag
    const outreachMatch = await MessageRepository.search('outreach', 'templates');
    expect(outreachMatch.length).toBeGreaterThanOrEqual(1);

    // Search a keyword
    const pitchMatch = await MessageRepository.search('pitch', 'templates');
    expect(pitchMatch.length).toBeGreaterThanOrEqual(1);
  });

  it('Search ranking matches exact title first', async () => {
    const custom1 = {
      id: 'custom_ref_1',
      name: 'Custom Refund 1',
      title: 'Refund Approved',
      message: 'This is a message about money',
      category: 'custom',
      favorite: false,
      recent: false,
      tags: ['billing'],
      keywords: [],
      createdAt: new Date().toISOString(),
      createdBy: 'user',
      isEditable: true,
      isSystem: false
    };

    const custom2 = {
      id: 'custom_ref_2',
      name: 'Something Else',
      title: 'Outreach',
      message: 'We will refund your ticket',
      category: 'custom',
      favorite: false,
      recent: false,
      tags: [],
      keywords: [],
      createdAt: new Date().toISOString(),
      createdBy: 'user',
      isEditable: true,
      isSystem: false
    };

    await MessageStorageService.save(custom1);
    await MessageStorageService.save(custom2);

    const results = await MessageRepository.search('Refund', 'my-messages');
    expect(results.length).toBe(2);
    // Exact title/name match should rank first
    expect(results[0].id).toBe('custom_ref_1');
    expect(results[1].id).toBe('custom_ref_2');
  });

  it('Usage count increment, last used update, and Recent ordering', async () => {
    const templates = await MessageRepository.getTemplates();
    const first = templates[0];
    const second = templates[1];

    await MessageRepository.addRecent(first);
    let recents = await MessageRepository.getRecent();
    expect(recents.length).toBe(1);
    expect(recents[0].id).toBe(first.id);
    expect(recents[0].usageCount).toBe(1);
    expect(recents[0].lastUsedAt).toBeDefined();

    await MessageRepository.addRecent(second);
    recents = await MessageRepository.getRecent();
    expect(recents.length).toBe(2);
    expect(recents[0].id).toBe(second.id);
    expect(recents[1].id).toBe(first.id);
  });

  it('Prevent editing system templates', async () => {
    const templates = await MessageRepository.getTemplates();
    const sysTpl = templates[0];

    const result = await MessageRepository.update(sysTpl.id, 'Illegal Edit');
    expect(result).toBeNull();

    const reload = await MessageStorageService.findById(sysTpl.id);
    expect(reload.message).not.toBe('Illegal Edit');
  });

  it('Storage and restart persistence checks', async () => {
    await MessageRepository.save('Persisted text');

    // Simulate browser restart by initializing database state
    await MessageStorageService.initialize();

    const myMsgs = await MessageRepository.getMyMessages();
    expect(myMsgs.length).toBe(1);
    expect(myMsgs[0].message).toBe('Persisted text');
  });
});

describe('EditorInsertionService tests', () => {
  let mockInput, mockTextarea, mockRichDiv;

  beforeEach(() => {
    document.body.innerHTML = `
      <input id="test-input" value="existing text" />
      <textarea id="test-textarea">existing textarea text</textarea>
      <div id="test-rich" contenteditable="true">existing rich text</div>
    `;
    mockInput = document.getElementById('test-input');
    mockTextarea = document.getElementById('test-textarea');
    mockRichDiv = document.getElementById('test-rich');
  });

  it('getCurrentContent retrieves values correctly', () => {
    expect(EditorInsertionService.getCurrentContent(mockInput)).toBe('existing text');
    expect(EditorInsertionService.getCurrentContent(mockTextarea)).toBe('existing textarea text');
    expect(EditorInsertionService.getCurrentContent(mockRichDiv)).toBe('existing rich text');
  });

  it('replaceContent overwrites values completely', () => {
    EditorInsertionService.replaceContent(mockInput, 'new value');
    expect(mockInput.value).toBe('new value');

    EditorInsertionService.replaceContent(mockRichDiv, 'new rich content');
    expect(mockRichDiv.textContent).toBe('new rich content');
  });

  it('appendContent adds content to existing text with line breaks', () => {
    EditorInsertionService.appendContent(mockInput, 'appended');
    expect(mockInput.value).toBe('existing text appended');

    EditorInsertionService.appendContent(mockTextarea, 'appended textarea');
    expect(mockTextarea.value).toBe('existing textarea text\n\nappended textarea');

    EditorInsertionService.appendContent(mockRichDiv, 'appended rich');
    expect(mockRichDiv.textContent).toBe('existing rich text\n\nappended rich');
  });

  it('insert wrapper delegates correctly', () => {
    EditorInsertionService.insert(mockInput, 'inserted replace', 'replace');
    expect(mockInput.value).toBe('inserted replace');

    EditorInsertionService.insert(mockInput, 'inserted append', 'append');
    expect(mockInput.value).toBe('inserted replace inserted append');
  });
});

describe('UX Insertion, Redesigned Create Message, & Multi-Filters Tests', () => {
  let mockInput, mockTextarea, mockRichDiv;

  beforeEach(() => {
    document.body.innerHTML = `
      <input id="test-input" value="" />
      <textarea id="test-textarea"></textarea>
      <div id="test-rich" contenteditable="true"></div>
      <div id="whatsapp-editor" contenteditable="true" data-lexical-editor="true"></div>
      <div id="gmail-editor" contenteditable="true" role="textbox" class="Am"></div>
    `;
    mockInput = document.getElementById('test-input');
    mockTextarea = document.getElementById('test-textarea');
    mockRichDiv = document.getElementById('test-rich');
  });

  it('Empty editor checks (no leading spaces/linebreaks on empty insert)', () => {
    EditorInsertionService.appendContent(mockInput, 'hello');
    expect(mockInput.value).toBe('hello');

    EditorInsertionService.appendContent(mockRichDiv, 'rich-hello');
    expect(mockRichDiv.textContent).toBe('rich-hello');
  });

  it('React controlled inputs prototype setter fallback', () => {
    // Stub global chrome set
    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn(),
          set: vi.fn()
        }
      }
    });

    let setterCalled = false;
    const originalSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    
    // Temporarily replace prototype setter to track calls
    Object.defineProperty(window.HTMLInputElement.prototype, 'value', {
      set(val) {
        setterCalled = true;
        originalSetter?.call(this, val);
      },
      configurable: true
    });

    EditorInsertionService.replaceContent(mockInput, 'react value');
    expect(mockInput.value).toBe('react value');
    expect(setterCalled).toBe(true);

    // Restore original property
    if (originalSetter) {
      Object.defineProperty(window.HTMLInputElement.prototype, 'value', {
        set: originalSetter,
        configurable: true
      });
    }
  });

  it('WhatsApp (Lexical) and Gmail editor insertion dispatches all keyboard & input events', () => {
    const whatsapp = document.getElementById('whatsapp-editor');
    const gmail = document.getElementById('gmail-editor');

    let eventsDispatched = [];
    const tracker = (e) => {
      eventsDispatched.push(e.type);
    };

    const targetEvents = ['focus', 'keydown', 'keypress', 'input', 'keyup', 'change'];
    targetEvents.forEach(evt => {
      whatsapp.addEventListener(evt, tracker);
      gmail.addEventListener(evt, tracker);
    });

    EditorInsertionService.replaceContent(whatsapp, 'whatsapp msg');
    expect(whatsapp.textContent).toBe('whatsapp msg');
    expect(eventsDispatched).toContain('focus');
    expect(eventsDispatched).toContain('keydown');
    expect(eventsDispatched).toContain('input');
    expect(eventsDispatched).toContain('keyup');
    expect(eventsDispatched).toContain('change');

    eventsDispatched = [];
    EditorInsertionService.appendContent(gmail, 'gmail msg');
    expect(gmail.textContent).toBe('gmail msg');
    expect(eventsDispatched).toContain('focus');
    expect(eventsDispatched).toContain('keydown');
    expect(eventsDispatched).toContain('input');
    expect(eventsDispatched).toContain('keyup');
    expect(eventsDispatched).toContain('change');
  });
});

describe('WebsiteIntegrationRegistry & EditorDetector integration tests', () => {
  it('WebsiteIntegrationRegistry resolves adapters correctly by domain name', () => {
    const mockEl = document.createElement('textarea');
    const wa = WebsiteIntegrationRegistry.resolveAdapter(mockEl, 'whatsapp.com');
    expect(wa.constructor.name).toBe('WhatsAppLexicalAdapter');

    const li = WebsiteIntegrationRegistry.resolveAdapter(mockEl, 'linkedin.com');
    expect(li.constructor.name).toBe('LinkedInEditorAdapter');

    const gm = WebsiteIntegrationRegistry.resolveAdapter(mockEl, 'mail.google.com');
    expect(gm.constructor.name).toBe('GmailAdapter');

    const fallback = WebsiteIntegrationRegistry.resolveAdapter(mockEl, 'example.com');
    expect(fallback.constructor.name).toBe('TextareaAdapter');
  });

  it('EditorDetector assigns high confidence to compose boxes and low confidence to search bars', () => {
    // 1. Compose box
    const composeEl = document.createElement('div');
    composeEl.setAttribute('contenteditable', 'true');
    composeEl.setAttribute('aria-label', 'Write a message');
    composeEl.setAttribute('placeholder', 'Write a message...');
    expect(EditorDetector.isComposeEditor(composeEl)).toBe(true);

    // 2. Search bar
    const searchEl = document.createElement('input');
    searchEl.type = 'text';
    searchEl.setAttribute('aria-label', 'Search messages or people');
    searchEl.setAttribute('placeholder', 'Search...');
    expect(EditorDetector.isComposeEditor(searchEl)).toBe(false);
  });
});
