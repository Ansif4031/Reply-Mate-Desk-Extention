import { Logger } from '../logger.js';
import { EditorDetector } from './EditorDetector.js';

const isDynamicValue = (val) => {
  if (!val) return false;
  // Match patterns like ember123, yui_123, click-123
  if (/^(ember|yui|click|button|input|textarea|gen|auto|__sibling)-\d+/i.test(val)) return true;
  // Match pure digits or values starting/ending with timestamp-like numbers
  if (/^\d+$/.test(val) || /^[a-zA-Z]+[0-9]{8,}/.test(val) || /[0-9]{8,}$/.test(val)) return true;
  return false;
};

const isDynamicClass = (className) => {
  if (!className) return false;
  // Meta/Lexical dynamic styles (e.g. x1lliihq, x1pyb45j, x2lah0s, x10w6t97, x1td3q8d, x9f619)
  if (/^x[0-9a-zA-Z]{5,}$/.test(className)) return true;
  if (/^x\d[a-zA-Z0-9]{3,}$/.test(className)) return true;
  if (/^_[0-9a-zA-Z\-_]{4,}$/.test(className)) return true;
  if (/^[a-zA-Z]+[0-9]+[a-zA-Z0-9]*$/.test(className) && className.length >= 6) return true;
  return false;
};

const escapeSelectorValue = (val) => {
  if (typeof CSS !== 'undefined' && CSS.escape) {
    return CSS.escape(val);
  }
  /* eslint-disable-next-line no-useless-escape */
  return val.replace(/([!"#$%&'()*+,./:;<=>?@\[\\\]^`{|}~])/g, '\\$1');
};

const getStableAttributeSelector = (el) => {
  // 1. data-testid
  const dataTestId = el.getAttribute('data-testid');
  if (dataTestId && !isDynamicValue(dataTestId)) {
    return `[data-testid="${escapeSelectorValue(dataTestId)}"]`;
  }
  // 2. id
  if (el.id && !isDynamicValue(el.id)) {
    return `#${escapeSelectorValue(el.id)}`;
  }
  // 3. name
  const nameAttr = el.getAttribute('name');
  if (nameAttr && !isDynamicValue(nameAttr)) {
    return `[name="${escapeSelectorValue(nameAttr)}"]`;
  }
  // 4. aria-label
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel && !isDynamicValue(ariaLabel)) {
    return `[aria-label="${escapeSelectorValue(ariaLabel)}"]`;
  }
  // 5. aria-placeholder / placeholder
  const placeholder = el.getAttribute('placeholder') || el.getAttribute('aria-placeholder');
  if (placeholder && !isDynamicValue(placeholder)) {
    const attrName = el.getAttribute('placeholder') ? 'placeholder' : 'aria-placeholder';
    return `[${attrName}="${escapeSelectorValue(placeholder)}"]`;
  }
  // 6. role
  const role = el.getAttribute('role');
  if (role && !isDynamicValue(role)) {
    return `[role="${escapeSelectorValue(role)}"]`;
  }
  // 7. contenteditable
  const ce = el.getAttribute('contenteditable');
  if (ce && ce !== 'false') {
    return `[contenteditable="${escapeSelectorValue(ce)}"]`;
  }
  // 8. Other stable data attributes
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    if (attr.name.startsWith('data-') && !['data-testid'].includes(attr.name)) {
      if (attr.value && !isDynamicValue(attr.value)) {
        return `[${attr.name}="${escapeSelectorValue(attr.value)}"]`;
      }
    }
  }
  return null;
};

/**
 * Helper to generate a unique CSS Selector for an element prioritizing stable attributes
 */
const generateSelector = (el) => {
  const stableSel = getStableAttributeSelector(el);
  if (stableSel) return stableSel;
  
  if (el === document.body) return 'body';
  if (el === document.documentElement) return 'html';
  
  let name = el.tagName.toLowerCase();
  
  // Try to append stable classes if any
  if (el.classList && el.classList.length > 0) {
    const stableClasses = Array.from(el.classList).filter(c => !isDynamicClass(c));
    if (stableClasses.length > 0) {
      name += `.${stableClasses.join('.')}`;
    }
  }
  
  let siblingIndex = 1;
  let sibling = el.previousElementSibling;
  while (sibling) {
    if (sibling.tagName === el.tagName) {
      siblingIndex++;
    }
    sibling = sibling.previousElementSibling;
  }
  
  const parent = el.parentElement;
  if (!parent) return name;
  
  const parentSelector = generateSelector(parent);
  return `${parentSelector} > ${name}:nth-of-type(${siblingIndex})`;
};

/**
 * Helper to generate a unique XPath for an element
 */
const generateXPath = (el) => {
  if (el.id && !isDynamicValue(el.id)) return `//*[@id="${el.id}"]`;
  if (el === document.body) return '/html/body';
  if (el === document.documentElement) return '/html';
  
  let ix = 1;
  let sibling = el.previousElementSibling;
  while (sibling) {
    if (sibling.tagName === el.tagName) {
      ix++;
    }
    sibling = sibling.previousElementSibling;
  }
  
  const parent = el.parentElement;
  if (!parent) return `/${el.tagName.toLowerCase()}`;
  return `${generateXPath(parent)}/${el.tagName.toLowerCase()}[${ix}]`;
};

/**
 * Helper to generate a signature string representing element's stable features
 */
const generateSignature = (el) => {
  const parts = [
    el.tagName.toLowerCase(),
    el.type || '',
    el.name || '',
    el.placeholder || el.getAttribute('placeholder') || el.getAttribute('aria-placeholder') || '',
    el.getAttribute('aria-label') || '',
    el.getAttribute('role') || ''
  ];
  return parts.join('|');
};

export const ElementLocatorService = {
  /**
   * Helper to check if an element is an editable input or rich text editor
   */
  isEditableElement: (el) => {
    return EditorDetector.isComposeEditor(el);
  },

  /**
   * Helper to traverse up the DOM tree and return the outermost editable editor container root
   */
  getEditableContainer: (el) => {
    if (!el) return null;
    
    // If native input/textarea, return if editable
    const tagName = el.tagName.toUpperCase();
    if (tagName === 'INPUT' || tagName === 'TEXTAREA') {
      return ElementLocatorService.isEditableElement(el) ? el : null;
    }
    
    // Walk up to find the closest editor root
    let current = el;
    let root = null;
    while (current && current !== document.body) {
      if (ElementLocatorService.isEditableElement(current)) {
        root = current;
      }
      current = current.parentElement;
    }
    return root;
  },

  /**
   * Scrapes metadata and selectors from a target element
   * @param {HTMLElement} el 
   * @returns {object} Scraped identification details
   */
  extractIdentifier: (el) => {
    if (!el) return null;
    
    // Scrape data attributes
    const dataAttrs = {};
    for (let i = 0; i < el.attributes.length; i++) {
      const attr = el.attributes[i];
      if (attr.name.startsWith('data-')) {
        dataAttrs[attr.name] = attr.value;
      }
    }

    // Scrape parent hierarchy
    const parents = [];
    let p = el.parentElement;
    while (p && p !== document.documentElement) {
      parents.push(p.tagName.toLowerCase());
      p = p.parentElement;
    }
    
    let childIndex = 0;
    if (el.parentElement) {
      childIndex = Array.from(el.parentElement.children).indexOf(el);
    }

    const rect = el.getBoundingClientRect();

    return {
      domain: window.location.hostname,
      urlPattern: window.location.pathname,
      tagName: el.tagName.toLowerCase(),
      inputType: el.type || (el.getAttribute('contenteditable') !== null ? 'contenteditable' : 'text'),
      placeholder: el.placeholder || el.getAttribute('placeholder') || el.getAttribute('aria-placeholder') || '',
      id: el.id || '',
      name: el.name || el.getAttribute('name') || '',
      ariaLabel: el.getAttribute('aria-label') || '',
      title: el.getAttribute('title') || '',
      role: el.getAttribute('role') || '',
      dataAttributes: dataAttrs,
      classList: el.classList ? Array.from(el.classList).filter(c => !isDynamicClass(c)) : [],
      parentHierarchy: parents.slice(0, 5).join(' > '),
      childIndex,
      textDirection: window.getComputedStyle(el).direction || 'ltr',
      boundingRect: {
        top: rect.top + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
        height: rect.height
      },
      selector: generateSelector(el),
      xpath: generateXPath(el),
      elementSignature: generateSignature(el)
    };
  },

  /**
   * Attempts to locate an element using a prioritized strategy chain
   * @param {object} config Saved identification data
   * @returns {HTMLElement|null}
   */
  locate: (config) => {
    if (!config) return null;

    // 1. data-testid
    const testid = config.dataAttributes ? config.dataAttributes['data-testid'] : null;
    if (testid) {
      try {
        const el = document.querySelector(`[data-testid="${escapeSelectorValue(testid)}"]`);
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via data-testid');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 2. ID
    if (config.id && !isDynamicValue(config.id)) {
      try {
        const el = document.getElementById(config.id);
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via ID');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 3. Name
    if (config.name) {
      try {
        const el = document.querySelector(`[name="${escapeSelectorValue(config.name)}"]`);
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via Name');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 4. Aria Label
    if (config.ariaLabel) {
      try {
        const el = document.querySelector(`[aria-label="${escapeSelectorValue(config.ariaLabel)}"]`);
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via aria-label');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 5. Placeholder
    const placeholder = config.placeholder || (config.metadata ? config.metadata.ariaPlaceholder || config.metadata.placeholder : null);
    if (placeholder) {
      try {
        const el = document.querySelector(`[placeholder="${escapeSelectorValue(placeholder)}"], [aria-placeholder="${escapeSelectorValue(placeholder)}"]`);
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via Placeholder');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 6. Role
    if (config.role) {
      try {
        const el = document.querySelector(`[role="${escapeSelectorValue(config.role)}"]`);
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via role');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 7. Contenteditable
    const contenteditable = config.metadata ? config.metadata.contenteditable : null;
    if (contenteditable && contenteditable !== 'false') {
      try {
        const el = document.querySelector(`[contenteditable="${escapeSelectorValue(contenteditable)}"]`);
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via contenteditable');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 8. CSS Selector
    if (config.selector) {
      try {
        const el = document.querySelector(config.selector);
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via CSS Selector');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 9. XPath Fallback
    if (config.xpath) {
      try {
        const result = document.evaluate(
          config.xpath,
          document,
          null,
          XPathResult.FIRST_ORDERED_NODE_TYPE,
          null
        );
        const el = result.singleNodeValue;
        if (el) {
          Logger.debug('ElementLocatorService: Resolved via XPath');
          return el;
        }
      } catch (err) { /* empty */ }
    }

    // 10. Element Signature Fallback
    if (config.elementSignature) {
      try {
        const candidates = document.getElementsByTagName(config.tagName || 'input');
        for (let i = 0; i < candidates.length; i++) {
          if (generateSignature(candidates[i]) === config.elementSignature) {
            Logger.debug('ElementLocatorService: Resolved via Element Signature');
            return candidates[i];
          }
        }
      } catch (err) { /* empty */ }
    }

    // 11. DOM Traversal / Hierarchy Fallback
    try {
      const candidates = document.getElementsByTagName(config.tagName || 'input');
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (el.parentElement) {
          const siblings = Array.from(el.parentElement.children);
          if (siblings.indexOf(el) === config.childIndex) {
            Logger.debug('ElementLocatorService: Resolved via DOM Traversal fallback');
            return el;
          }
        }
      }
    } catch (err) { /* empty */ }

    Logger.warn(`ElementLocatorService: Failed to resolve target input on domain ${config.domain}`);
    return null;
  }
};
