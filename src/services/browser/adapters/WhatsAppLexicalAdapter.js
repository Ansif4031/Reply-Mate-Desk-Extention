import { BaseEditorAdapter } from './BaseEditorAdapter.js';
import { Logger } from '../../logger.js';

export class WhatsAppLexicalAdapter extends BaseEditorAdapter {
  focus(editor) {
    if (!editor) return;
    editor.focus();
    editor.dispatchEvent(new Event('focus', { bubbles: true }));
  }

  getCurrentContent(editor) {
    if (!editor) return '';
    return editor.innerText || editor.textContent || '';
  }

  dispatchEvents(editor) {
    if (!editor) return;
    
    // Dispatch keyboard & input lifecycle event stream
    editor.dispatchEvent(new Event('focus', { bubbles: true }));
    
    const keyEvents = ['keydown', 'keypress', 'keyup'];
    keyEvents.forEach(type => {
      editor.dispatchEvent(new KeyboardEvent(type, {
        bubbles: true,
        cancelable: true,
        key: 'a',
        keyCode: 65,
        which: 65
      }));
    });

    editor.dispatchEvent(new Event('input', { bubbles: true }));
    editor.dispatchEvent(new Event('change', { bubbles: true }));

    if (typeof InputEvent !== 'undefined') {
      editor.dispatchEvent(new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText'
      }));
      editor.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText'
      }));
    }
  }

  replaceContent(editor, content) {
    if (!editor) return;
    this.focus(editor);

    const currentText = this.getCurrentContent(editor);
    const selBefore = window.getSelection();
    const rangeBefore = selBefore && selBefore.rangeCount > 0 ? selBefore.getRangeAt(0) : null;
    
    Logger.info(`WhatsAppLexicalAdapter replaceContent - Current editor: ${editor.tagName}, Current text: "${currentText}", Selection range: ${rangeBefore ? rangeBefore.toString() : 'none'}, Cursor position: ${rangeBefore ? rangeBefore.startOffset : 'unknown'}`);

    // Programmatically select all content to ensure selection is active inside the editor node
    const range = document.createRange();
    const sel = window.getSelection();
    range.selectNodeContents(editor);
    sel.removeAllRanges();
    sel.addRange(range);
    Logger.info('WhatsAppLexicalAdapter replaceContent - Selection created');

    // Delete selection
    let deleteSuccess = false;
    if (typeof document.execCommand === 'function') {
      try {
        deleteSuccess = document.execCommand('delete', false, null);
      } catch (e) {
        Logger.error('WhatsAppLexicalAdapter replaceContent - delete failed', e);
      }
    }
    Logger.info(`WhatsAppLexicalAdapter replaceContent - Delete executed: ${deleteSuccess}`);

    let textAfterDelete = this.getCurrentContent(editor);
    
    // Fallback if content not cleared
    if (textAfterDelete !== '') {
      editor.innerHTML = '';
      textAfterDelete = this.getCurrentContent(editor);
    }

    Logger.info(`WhatsAppLexicalAdapter replaceContent - Content after delete: "${textAfterDelete}"`);

    if (textAfterDelete !== '') {
      throw new Error(`WhatsAppLexicalAdapter replaceContent - Delete failed to clear editor. Remaining content: "${textAfterDelete}"`);
    }

    // Set cursor at the start of empty editor to ready insertion
    this.placeCursorAtEnd(editor);

    // Insert new content
    let success = false;
    if (typeof document.execCommand === 'function') {
      try {
        success = document.execCommand('insertText', false, content);
      } catch (e) {
        Logger.error('WhatsAppLexicalAdapter replaceContent - Insert failed', e);
      }
    }
    Logger.info(`WhatsAppLexicalAdapter replaceContent - Insertion executed: ${success}`);

    const finalContent = this.getCurrentContent(editor);
    Logger.info(`WhatsAppLexicalAdapter replaceContent - Final content: "${finalContent}"`);

    if (finalContent !== content) {
      editor.textContent = content;
    }

    const finalCheckedContent = this.getCurrentContent(editor);
    if (finalCheckedContent !== content) {
      throw new Error(`WhatsAppLexicalAdapter replaceContent - Final content "${finalCheckedContent}" does not match expected "${content}"`);
    }

    this.placeCursorAtEnd(editor);
    this.dispatchEvents(editor);

    const selAfter = window.getSelection();
    const rangeAfter = selAfter && selAfter.rangeCount > 0 ? selAfter.getRangeAt(0) : null;
    Logger.info(`WhatsAppLexicalAdapter replaceContent completed - Editor text: "${finalCheckedContent}", Selection: ${rangeAfter ? rangeAfter.toString() : 'none'}, Cursor position: ${rangeAfter ? rangeAfter.startOffset : 'unknown'}`);
  }

  appendContent(editor, content) {
    if (!editor) return;
    this.focus(editor);

    const currentText = this.getCurrentContent(editor);
    const selBefore = window.getSelection();
    const rangeBefore = selBefore && selBefore.rangeCount > 0 ? selBefore.getRangeAt(0) : null;
    
    Logger.info(`WhatsAppLexicalAdapter appendContent - Current editor: ${editor.tagName}, Current text: "${currentText}", Selection range: ${rangeBefore ? rangeBefore.toString() : 'none'}, Cursor position: ${rangeBefore ? rangeBefore.startOffset : 'unknown'}`);

    // Move cursor to end
    this.placeCursorAtEnd(editor);
    Logger.info('WhatsAppLexicalAdapter appendContent - Cursor moved');

    // Appending prefix line breaks if there is already text
    const prefix = currentText.trim() ? '\n\n' : '';
    if (prefix) {
      Logger.info('WhatsAppLexicalAdapter appendContent - Line breaks inserted');
    }

    let success = false;
    if (typeof document.execCommand === 'function') {
      try {
        success = document.execCommand('insertText', false, prefix + content);
      } catch (e) {
        Logger.error('WhatsAppLexicalAdapter appendContent - Insert failed', e);
      }
    }
    Logger.info(`WhatsAppLexicalAdapter appendContent - Message inserted: ${success}`);

    const finalContent = this.getCurrentContent(editor);
    Logger.info(`WhatsAppLexicalAdapter appendContent - Final content: "${finalContent}"`);

    if (finalContent === currentText) {
      editor.textContent = currentText + prefix + content;
    }

    const finalCheckedContent = this.getCurrentContent(editor);
    if (finalCheckedContent === currentText) {
      throw new Error(`WhatsAppLexicalAdapter appendContent - Editor text did not change after insertion. Current text: "${currentText}"`);
    }

    this.placeCursorAtEnd(editor);
    this.dispatchEvents(editor);

    const selAfter = window.getSelection();
    const rangeAfter = selAfter && selAfter.rangeCount > 0 ? selAfter.getRangeAt(0) : null;
    Logger.info(`WhatsAppLexicalAdapter appendContent completed - Editor text: "${finalCheckedContent}", Selection: ${rangeAfter ? rangeAfter.toString() : 'none'}, Cursor position: ${rangeAfter ? rangeAfter.startOffset : 'unknown'}`);
  }

  placeCursorAtEnd(editor) {
    editor.focus();
    const sel = window.getSelection();
    if (!sel) return;

    const getDeepestLastChild = (node) => {
      let current = node;
      while (current.lastChild) {
        current = current.lastChild;
      }
      return current;
    };

    const targetNode = getDeepestLastChild(editor);
    const range = document.createRange();

    if (targetNode.nodeType === Node.TEXT_NODE) {
      range.setStart(targetNode, targetNode.length);
      range.setEnd(targetNode, targetNode.length);
    } else {
      range.selectNodeContents(targetNode);
      range.collapse(false);
    }

    sel.removeAllRanges();
    sel.addRange(range);
  }
}
