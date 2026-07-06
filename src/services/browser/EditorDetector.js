import { Logger } from '../logger.js';

export const EditorDetector = {
  /**
   * Evaluates the element and returns a score representing the probability
   * that the element is an actual messaging/email compose editor.
   * Also prints a detailed log about the node's properties and final status.
   * @param {HTMLElement} el 
   * @returns {number} Score from 0 to 100+
   */
  getConfidenceScore: (el) => {
    if (!el) return 0;

    const tagName = el.tagName.toUpperCase();
    const role = el.getAttribute('role') || '';
    const ce = el.getAttribute('contenteditable') || el.contentEditable || '';
    const ariaLabel = el.getAttribute('aria-label') || '';
    const placeholder = el.getAttribute('placeholder') || el.getAttribute('aria-placeholder') || '';
    const dataTestId = el.getAttribute('data-testid') || '';
    const classList = el.classList ? Array.from(el.classList) : [];

    // Parent hierarchy
    const parents = [];
    let p = el.parentElement;
    while (p && p !== document.documentElement) {
      parents.push(p.tagName.toLowerCase() + (p.className ? '.' + p.className.replace(/\s+/g, '.') : ''));
      p = p.parentElement;
    }
    const parentHierarchy = parents.slice(0, 5).join(' > ');

    // Bounding rect
    let rect = { top: 0, left: 0, width: 0, height: 0 };
    try {
      rect = el.getBoundingClientRect();
    } catch (e) { /* empty */ }

    const boundingRect = {
      top: rect.top + (typeof window !== 'undefined' ? window.scrollY : 0),
      left: rect.left + (typeof window !== 'undefined' ? window.scrollX : 0),
      width: rect.width,
      height: rect.height
    };

    // Visibility
    let visibility = { display: 'none', visibility: 'hidden', opacity: '0', width: 0, height: 0 };
    if (typeof window !== 'undefined') {
      try {
        const style = window.getComputedStyle(el);
        visibility = {
          display: style.display,
          visibility: style.visibility,
          opacity: style.opacity,
          width: rect.width,
          height: rect.height
        };
      } catch (e) { /* empty */ }
    }

    // Ignore overlay itself and our confirmation dialog/buttons
    if (el.id === 'replymate-picker-overlay' || el.closest('#replymate-confirm-dialog') || el.closest('[id^="replymate-btn-"]')) {
      return 0;
    }

    // 1. Basic eligibility check
    let isEditable = false;
    let basicRejectReason = '';
    if (tagName === 'INPUT') {
      const allowed = !['button', 'submit', 'radio', 'checkbox', 'file', 'hidden', 'range', 'color'].includes(el.type);
      if (allowed) isEditable = true;
      else basicRejectReason = `Input type "${el.type}" is not supported`;
    } else if (tagName === 'TEXTAREA') {
      isEditable = true;
    } else {
      const isCE = (el.getAttribute('contenteditable') !== null && el.getAttribute('contenteditable') !== 'false') || el.contentEditable === 'true' || el.contentEditable === '';
      if (isCE) isEditable = true;
      
      const isRole = role === 'textbox' || role === 'searchbox';
      if (isRole) isEditable = true;
      
      const isMulti = el.getAttribute('aria-multiline') === 'true';
      if (isMulti) isEditable = true;
      
      // Rich text framework indicators:
      if (el.hasAttribute('data-lexical-editor') || el.closest('[data-lexical-editor]')) isEditable = true;
      if (el.classList.contains('ProseMirror') || el.closest('.ProseMirror')) isEditable = true;
      if (el.classList.contains('public-DraftEditor-content') || el.closest('.public-DraftEditor-content')) isEditable = true;
      if (el.hasAttribute('data-slate-editor') || el.closest('[data-slate-editor]')) isEditable = true;
      if (el.classList.contains('ql-editor') || el.closest('.ql-editor')) isEditable = true;
      if (el.classList.contains('ck-editor__editable') || el.closest('.ck-editor__editable')) isEditable = true;
      if (el.classList.contains('mce-content-body') || el.closest('.mce-content-body')) isEditable = true;
      
      if (!isEditable) {
        basicRejectReason = 'Not contenteditable, role="textbox", or rich text editor root';
      }
    }

    if (!isEditable) {
      Logger.info(`EditorDetector: Ignored element - tagName: ${tagName}, role: ${role}, contenteditable: ${ce}, aria-label: "${ariaLabel}", placeholder: "${placeholder}", aria-placeholder: "", data-testid: "${dataTestId}", classList: [${classList.join(', ')}], parent hierarchy: [${parentHierarchy}], bounding rectangle: [top: ${boundingRect.top}, left: ${boundingRect.left}, width: ${boundingRect.width}, height: ${boundingRect.height}], visibility: [display: ${visibility.display}, visibility: ${visibility.visibility}], Reason: ${basicRejectReason}`);
      return 0;
    }

    let score = 50; // Baseline score for any editable element
    let rejectionReasons = [];

    // Analyze high confidence keywords
    const highKeywords = ['message', 'reply', 'compose', 'chat', 'send', 'conversation', 'textbox', 'mail', 'write'];
    const hasHighLabel = highKeywords.some(kw => ariaLabel.toLowerCase().includes(kw));
    const hasHighPlaceholder = ['write a message', 'send message', 'reply', 'compose', 'type a message', 'write'].some(kw => placeholder.toLowerCase().includes(kw));
    const hasHighTestId = ['message', 'compose', 'chat', 'reply', 'send'].some(kw => dataTestId.toLowerCase().includes(kw));

    if (hasHighLabel) score += 30;
    if (hasHighPlaceholder) score += 30;
    if (hasHighTestId) score += 30;

    // Check if editor is near a Send button or submit trigger
    let nearSend = false;
    let parent = el.parentElement;
    for (let depth = 0; depth < 3 && parent; depth++) {
      const buttons = parent.querySelectorAll('button, [role="button"]');
      for (const btn of buttons) {
        const btnText = (btn.innerText || btn.textContent || '').toLowerCase();
        const btnAria = (btn.getAttribute('aria-label') || '').toLowerCase();
        if (btnText.includes('send') || btnAria.includes('send') || btnText.includes('submit') || btnAria.includes('submit')) {
          nearSend = true;
          break;
        }
      }
      parent = parent.parentElement;
    }
    if (nearSend) score += 20;

    // Check if editor is inside a chat panel or messaging container
    let insideChat = false;
    let curr = el.parentElement;
    while (curr && curr !== document.body) {
      const curId = (curr.id || '').toLowerCase();
      const curClass = typeof curr.className === 'string' ? curr.className.toLowerCase() : '';
      if (curId.includes('chat') || curClass.includes('chat') || curId.includes('message') || curClass.includes('message') || curId.includes('compose') || curClass.includes('compose') || curClass.includes('msg')) {
        insideChat = true;
        break;
      }
      curr = curr.parentElement;
    }
    if (insideChat) score += 20;

    // Low confidence indicators (penalties):
    const lowKeywords = ['search', 'filter', 'nav', 'header', 'toolbar', 'find', 'query', 'people', 'connection'];
    
    const matchedLabel = lowKeywords.find(kw => ariaLabel.toLowerCase().includes(kw));
    const matchedPlaceholder = ['search', 'filter', 'find'].find(kw => placeholder.toLowerCase().includes(kw));
    const matchedTestId = ['search', 'filter'].find(kw => dataTestId.toLowerCase().includes(kw));
    const matchedId = lowKeywords.find(kw => (el.id || '').toLowerCase().includes(kw));
    const className = typeof el.className === 'string' ? el.className.toLowerCase() : '';
    // Exclude 'header' class matches for text fields since it rejects bubble headers dynamically
    const matchedClass = ['search', 'filter', 'nav', 'global-search', 'search-box'].find(kw => className.includes(kw));

    if (matchedLabel) { score -= 40; rejectionReasons.push(`Low confidence: Label contains search/navigation keyword "${matchedLabel}"`); }
    if (matchedPlaceholder) { score -= 40; rejectionReasons.push(`Low confidence: Placeholder contains search keyword "${matchedPlaceholder}"`); }
    if (matchedTestId) { score -= 40; rejectionReasons.push(`Low confidence: data-testid contains search keyword "${matchedTestId}"`); }
    if (matchedId) { score -= 40; rejectionReasons.push(`Low confidence: ID contains search/navigation keyword "${matchedId}"`); }
    if (matchedClass) { score -= 40; rejectionReasons.push(`Low confidence: Class list contains search/navigation keyword "${matchedClass}"`); }

    const isAccepted = score >= 50;
    let finalReason = isAccepted ? 'Accepted compose editor field' : 'Score below 50';
    if (!isAccepted && rejectionReasons.length > 0) {
      if (matchedPlaceholder) finalReason = `Search field (Placeholder contains "${matchedPlaceholder}")`;
      else if (matchedLabel) finalReason = `Search field (Label contains "${matchedLabel}")`;
      else if (matchedTestId) finalReason = `Search field (data-testid contains "${matchedTestId}")`;
      else if (matchedId) finalReason = `Search field (ID contains "${matchedId}")`;
      else if (matchedClass) finalReason = `Search field (Class contains "${matchedClass}")`;
      else finalReason = rejectionReasons.join(', ');
    }

    Logger.info(`EditorDetector: Found editable - tagName: ${tagName}, role: ${role}, contenteditable: ${ce}, aria-label: "${ariaLabel}", placeholder: "${placeholder}", aria-placeholder: "", data-testid: "${dataTestId}", classList: [${classList.join(', ')}], parent hierarchy: [${parentHierarchy}], bounding rectangle: [top: ${boundingRect.top}, left: ${boundingRect.left}, width: ${boundingRect.width}, height: ${boundingRect.height}], visibility: [display: ${visibility.display}, visibility: ${visibility.visibility}], Status: ${isAccepted ? 'Accepted' : 'Ignored'}, Reason: ${finalReason}`);

    return score;
  },

  /**
   * Helper to check if confidence meets the compose threshold
   */
  isComposeEditor: (el) => {
    return EditorDetector.getConfidenceScore(el) >= 50;
  }
};
