import { WebsiteIntegrationRegistry } from './WebsiteIntegrationRegistry.js';
import { Logger } from '../logger.js';

/**
 * EditorInsertionService delegates editor content edits to specialized domain adapters.
 */
export const EditorInsertionService = {
  /**
   * Focuses the editor element
   */
  focusEditor: (editor) => {
    const adapter = WebsiteIntegrationRegistry.resolveAdapter(editor);
    if (adapter) {
      Logger.info('Selected adapter: ' + adapter.constructor.name);
      adapter.focus(editor);
    }
  },

  /**
   * Dispatches lifecycle event stream
   */
  dispatchEvents: (editor) => {
    const adapter = WebsiteIntegrationRegistry.resolveAdapter(editor);
    if (adapter) {
      Logger.info('Selected adapter: ' + adapter.constructor.name);
      adapter.dispatchEvents(editor);
    }
  },

  /**
   * Retrieves current editor content
   */
  getCurrentContent: (editor) => {
    const adapter = WebsiteIntegrationRegistry.resolveAdapter(editor);
    if (adapter) {
      Logger.info('Selected adapter: ' + adapter.constructor.name);
      return adapter.getCurrentContent(editor);
    }
    return '';
  },

  /**
   * Overwrites editor contents completely
   */
  replaceContent: (editor, content) => {
    const adapter = WebsiteIntegrationRegistry.resolveAdapter(editor);
    if (adapter) {
      Logger.info('Selected adapter: ' + adapter.constructor.name);
      adapter.replaceContent(editor, content);
    }
  },

  /**
   * Appends content to the editor
   */
  appendContent: (editor, content) => {
    const adapter = WebsiteIntegrationRegistry.resolveAdapter(editor);
    if (adapter) {
      Logger.info('Selected adapter: ' + adapter.constructor.name);
      adapter.appendContent(editor, content);
    }
  },

  /**
   * Routes replacement modes
   */
  insert: (editor, content, mode = 'append') => {
    const adapter = WebsiteIntegrationRegistry.resolveAdapter(editor);
    if (adapter) {
      Logger.info('Selected adapter: ' + adapter.constructor.name);
      if (mode === 'replace') {
        adapter.replaceContent(editor, content);
      } else {
        adapter.appendContent(editor, content);
      }
    }
  }
};
