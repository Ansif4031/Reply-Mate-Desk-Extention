import { BaseEditorAdapter } from './BaseEditorAdapter.js';
import { Logger } from '../../logger.js';

export class ContentEditableAdapter extends BaseEditorAdapter {
  getCurrentContent(editor) {
    if (!editor) return '';
    return editor.innerText || editor.textContent || '';
  }

  replaceContent(editor, content) {
    if (!editor) return;
    this.focus(editor);

    const currentText = this.getCurrentContent(editor);
    const selBefore = window.getSelection();
    const rangeBefore = selBefore && selBefore.rangeCount > 0 ? selBefore.getRangeAt(0) : null;
    
    Logger.info(`ContentEditableAdapter replaceContent - Current editor: ${editor.tagName}, Current text: "${currentText}", Selection range: ${rangeBefore ? rangeBefore.toString() : 'none'}, Cursor position: ${rangeBefore ? rangeBefore.startOffset : 'unknown'}`);

    // Clear contents
    editor.innerHTML = '';
    
    const textAfterDelete = this.getCurrentContent(editor);
    Logger.info(`ContentEditableAdapter replaceContent - Content after delete: "${textAfterDelete}"`);

    if (textAfterDelete !== '') {
      throw new Error(`ContentEditableAdapter replaceContent - Delete failed to clear editor. Remaining: "${textAfterDelete}"`);
    }

    // Select all (empty) to insert
    this.placeCursorAtEnd(editor);
    Logger.info('ContentEditableAdapter replaceContent - Selection created');

    let success = false;
    if (typeof document.execCommand === 'function') {
      try {
        success = document.execCommand('insertText', false, content);
      } catch (e) {
        Logger.error('ContentEditableAdapter replaceContent - Insert failed', e);
      }
    }
    Logger.info(`ContentEditableAdapter replaceContent - Insertion executed: ${success}`);

    const finalContent = this.getCurrentContent(editor);
    Logger.info(`ContentEditableAdapter replaceContent - Final content: "${finalContent}"`);

    if (finalContent !== content) {
      editor.textContent = content;
    }

    this.placeCursorAtEnd(editor);
    this.dispatchEvents(editor);

    const selAfter = window.getSelection();
    const rangeAfter = selAfter && selAfter.rangeCount > 0 ? selAfter.getRangeAt(0) : null;
    Logger.info(`ContentEditableAdapter replaceContent completed - Editor text: "${this.getCurrentContent(editor)}", Selection: ${rangeAfter ? rangeAfter.toString() : 'none'}, Cursor position: ${rangeAfter ? rangeAfter.startOffset : 'unknown'}`);
  }

  appendContent(editor, content) {
    if (!editor) return;
    this.focus(editor);

    const currentText = this.getCurrentContent(editor);
    const selBefore = window.getSelection();
    const rangeBefore = selBefore && selBefore.rangeCount > 0 ? selBefore.getRangeAt(0) : null;
    
    Logger.info(`ContentEditableAdapter appendContent - Current editor: ${editor.tagName}, Current text: "${currentText}", Selection range: ${rangeBefore ? rangeBefore.toString() : 'none'}, Cursor position: ${rangeBefore ? rangeBefore.startOffset : 'unknown'}`);

    this.placeCursorAtEnd(editor);
    Logger.info('ContentEditableAdapter appendContent - Cursor moved');

    const prefix = currentText.trim() ? '\n\n' : '';
    if (prefix) {
      Logger.info('ContentEditableAdapter appendContent - Line breaks inserted');
    }

    let success = false;
    if (typeof document.execCommand === 'function') {
      try {
        success = document.execCommand('insertText', false, prefix + content);
      } catch (e) {
        Logger.error('ContentEditableAdapter appendContent - Insert failed', e);
      }
    }
    Logger.info(`ContentEditableAdapter appendContent - Message inserted: ${success}`);

    const finalContent = this.getCurrentContent(editor);
    Logger.info(`ContentEditableAdapter appendContent - Final content: "${finalContent}"`);

    if (finalContent === currentText) {
      editor.textContent = currentText + prefix + content;
    }

    this.placeCursorAtEnd(editor);
    this.dispatchEvents(editor);

    const selAfter = window.getSelection();
    const rangeAfter = selAfter && selAfter.rangeCount > 0 ? selAfter.getRangeAt(0) : null;
    Logger.info(`ContentEditableAdapter appendContent completed - Editor text: "${this.getCurrentContent(editor)}", Selection: ${rangeAfter ? rangeAfter.toString() : 'none'}, Cursor position: ${rangeAfter ? rangeAfter.startOffset : 'unknown'}`);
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
