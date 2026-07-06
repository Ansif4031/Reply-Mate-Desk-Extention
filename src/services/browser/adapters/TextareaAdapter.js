import { BaseEditorAdapter } from './BaseEditorAdapter.js';

export class TextareaAdapter extends BaseEditorAdapter {
  getCurrentContent(editor) {
    if (!editor) return '';
    return editor.value || '';
  }

  replaceContent(editor, content) {
    if (!editor) return;
    this.focus(editor);

    const isInput = editor.tagName.toUpperCase() === 'INPUT';
    const prototype = isInput ? window.HTMLInputElement.prototype : window.HTMLTextAreaElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    if (setter) {
      setter.call(editor, content);
    } else {
      editor.value = content;
    }
    this.dispatchEvents(editor);
  }

  appendContent(editor, content) {
    if (!editor) return;
    this.focus(editor);

    const isInput = editor.tagName.toUpperCase() === 'INPUT';
    const current = this.getCurrentContent(editor);
    const separator = current ? (isInput ? ' ' : '\n\n') : '';
    const fullText = current + separator + content;

    const prototype = isInput ? window.HTMLInputElement.prototype : window.HTMLTextAreaElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    if (setter) {
      setter.call(editor, fullText);
    } else {
      editor.value = fullText;
    }
    this.dispatchEvents(editor);
  }
}
