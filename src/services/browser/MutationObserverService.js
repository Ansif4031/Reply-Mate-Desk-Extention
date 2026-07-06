import { Logger } from '../logger.js';
import { ElementLocatorService } from './ElementLocatorService.js';
import { ButtonInjectionService } from './ButtonInjectionService.js';
import { EditorDetector } from './EditorDetector.js';

let observerInstance = null;
let currentConfigs = [];
let reinjectTimeout = null;
let autoDomainEnabled = false;

const runAutomaticDetectionAndInjection = () => {
  // Find all editable element candidates on the page
  const candidates = document.querySelectorAll('input, textarea, [contenteditable="true"], [contenteditable=""]');
  
  candidates.forEach((el, index) => {
    // Skip if element is our own picker overlay or confirm dialog or buttons
    if (el.id === 'replymate-picker-overlay' || el.closest('#replymate-confirm-dialog') || el.closest('[id^="replymate-btn-"]')) {
      return;
    }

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
    const rect = el.getBoundingClientRect();
    const boundingRect = {
      top: rect.top + window.scrollY,
      left: rect.left + window.scrollX,
      width: rect.width,
      height: rect.height
    };

    // Visibility
    const style = window.getComputedStyle(el);
    const visibility = {
      display: style.display,
      visibility: style.visibility,
      opacity: style.opacity,
      width: rect.width,
      height: rect.height
    };

    // Check if it is a compose editor
    const isCompose = EditorDetector.isComposeEditor(el);

    if (isCompose) {
      // It is a compose editor!
      const configId = `auto-config-${el.id || el.tagName}-${index}`;
      const buttonId = `replymate-btn-${configId}`;
      
      if (!document.getElementById(buttonId)) {
        const signature = ElementLocatorService.extractIdentifier(el);
        const autoConfig = {
          id: configId,
          domain: window.location.hostname,
          selector: signature ? signature.selector : `[id="${el.id}"]`,
          xpath: signature ? signature.xpath : '',
          offset: { x: 0, y: 0 }
        };
        Logger.info(`Found editable role=${role} placeholder="${placeholder}" -> Accepted. Button injected.`);
        ButtonInjectionService.inject(el, autoConfig);
      }
    } else {
      // Log rejection reason based on score
      const score = EditorDetector.getConfidenceScore(el);
      let reason = 'Score below 50';
      if (score < 50) {
        // Find which low-confidence keyword triggered rejection
        const lowKeywords = ['search', 'filter', 'nav', 'header', 'toolbar', 'find', 'query', 'people', 'connection'];
        const matchedLabel = lowKeywords.find(kw => ariaLabel.toLowerCase().includes(kw));
        const matchedPlaceholder = ['search', 'filter', 'find'].find(kw => placeholder.toLowerCase().includes(kw));
        const matchedTestId = ['search', 'filter'].find(kw => dataTestId.toLowerCase().includes(kw));
        const matchedId = lowKeywords.find(kw => (el.id || '').toLowerCase().includes(kw));
        const className = typeof el.className === 'string' ? el.className.toLowerCase() : '';
        const matchedClass = ['search', 'filter', 'nav', 'header', 'global-search', 'search-box'].find(kw => className.includes(kw));

        if (matchedLabel) reason = `Search field (Label contains "${matchedLabel}")`;
        else if (matchedPlaceholder) reason = `Search field (Placeholder contains "${matchedPlaceholder}")`;
        else if (matchedTestId) reason = `Search field (data-testid contains "${matchedTestId}")`;
        else if (matchedId) reason = `Search field (ID contains "${matchedId}")`;
        else if (matchedClass) reason = `Search field (Class contains "${matchedClass}")`;
      }
      Logger.info(`Found editable role=${role} placeholder="${placeholder}" -> Ignored. Reason: ${reason}`);
    }
  });
};

const runReinjectionCheck = () => {
  if (autoDomainEnabled) {
    runAutomaticDetectionAndInjection();
  }

  if (currentConfigs.length === 0) return;
  
  Logger.debug('MutationObserverService: Checking DOM nodes for config injectors...');
  
  currentConfigs.forEach((config) => {
    const buttonId = `replymate-btn-${config.id}`;
    const button = document.getElementById(buttonId);
    
    // Locate target input element in current DOM
    const input = ElementLocatorService.locate(config);
    
    if (input) {
      if (!button) {
        // Input exists but button is missing
        Logger.info(`MutationObserverService: Input found but button missing for config ${config.id}. Injecting...`);
        ButtonInjectionService.inject(input, config);
      } else {
        // Button exists, make sure it is connected
        const rect = input.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
          Logger.info(`MutationObserverService: Input hidden for config ${config.id}. Removing button.`);
          ButtonInjectionService.remove(config.id);
        }
      }
    } else {
      if (button) {
        Logger.info(`MutationObserverService: Input removed for config ${config.id}. Cleaning up button.`);
        ButtonInjectionService.remove(config.id);
      }
    }
  });
};

export const MutationObserverService = {
  /**
   * Starts mutation observer tracking configurations list
   * @param {Array} configs 
   * @param {boolean} isAutoDomain
   */
  start: (configs, isAutoDomain = false) => {
    MutationObserverService.stop();
    
    currentConfigs = configs || [];
    autoDomainEnabled = isAutoDomain;

    Logger.info(`MutationObserverService: Initializing observers for ${currentConfigs.length} configs (AutoDomain: ${autoDomainEnabled})`);

    // Run baseline check immediately
    runReinjectionCheck();

    observerInstance = new MutationObserver(() => {
      if (reinjectTimeout) clearTimeout(reinjectTimeout);
      reinjectTimeout = setTimeout(runReinjectionCheck, 150);
    });

    observerInstance.observe(document.body, {
      childList: true,
      subtree: true
    });
  },

  /**
   * Stops active observers and cleans up page buttons
   */
  stop: () => {
    if (observerInstance) {
      observerInstance.disconnect();
      observerInstance = null;
    }
    if (reinjectTimeout) {
      clearTimeout(reinjectTimeout);
      reinjectTimeout = null;
    }
    
    // Clean up configs buttons
    currentConfigs.forEach((config) => {
      ButtonInjectionService.remove(config.id);
    });
    
    // Clean up automatically injected buttons
    const autoButtons = document.querySelectorAll('[id^="replymate-btn-auto-config-"]');
    autoButtons.forEach(btn => {
      const parts = btn.id.split('replymate-btn-');
      if (parts[1]) ButtonInjectionService.remove(parts[1]);
    });
    
    currentConfigs = [];
    autoDomainEnabled = false;
    Logger.info('MutationObserverService: Stopped observers and cleaned buttons');
  },

  /**
   * Refreshes active configurations list on storage modification
   * @param {Array} newConfigs 
   */
  updateConfigs: (newConfigs) => {
    Logger.info(`MutationObserverService: Updating configs list (new size: ${newConfigs.length})`);
    currentConfigs = newConfigs;
    runReinjectionCheck();
  }
};
