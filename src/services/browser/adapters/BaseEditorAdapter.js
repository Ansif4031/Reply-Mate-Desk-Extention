export class BaseEditorAdapter {
  focus(editor) {
    if (editor) {
      editor.focus();
    }
  }

  dispatchEvents(editor) {
    if (!editor) return;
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
      editor.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText'
      }));
    }
  }

  getCurrentContent(editor) {
    if (!editor) return '';
    return editor.value || editor.innerText || editor.textContent || '';
  }

  replaceContent(editor, content) {
    // Abstract
  }

  appendContent(editor, content) {
    // Abstract
  }
}
