import { WhatsAppLexicalAdapter } from './adapters/WhatsAppLexicalAdapter.js';
import { LinkedInEditorAdapter } from './adapters/LinkedInEditorAdapter.js';
import { GmailAdapter } from './adapters/GmailAdapter.js';
import { TextareaAdapter } from './adapters/TextareaAdapter.js';
import { GenericRichTextAdapter } from './adapters/GenericRichTextAdapter.js';

export const WebsiteIntegrationRegistry = {
  registry: {
    'whatsapp.com': WhatsAppLexicalAdapter,
    'linkedin.com': LinkedInEditorAdapter,
    'mail.google.com': GmailAdapter
  },

  /**
   * Resolves the correct editor adapter based on current hostname and element type.
   * @param {HTMLElement} editor 
   * @param {string} hostname Optional override
   */
  resolveAdapter: (editor, hostname = '') => {
    if (!editor) return null;

    const host = (hostname || (typeof window !== 'undefined' ? window.location.hostname : '')).toLowerCase();

    // 1. Check registry by domain matching
    for (const domain of Object.keys(WebsiteIntegrationRegistry.registry)) {
      if (host.includes(domain)) {
        const AdapterClass = WebsiteIntegrationRegistry.registry[domain];
        return new AdapterClass();
      }
    }

    // 2. Fallbacks based on tag types
    const tagName = editor.tagName.toUpperCase();
    if (tagName === 'INPUT' || tagName === 'TEXTAREA') {
      return new TextareaAdapter();
    }

    return new GenericRichTextAdapter();
  }
};
