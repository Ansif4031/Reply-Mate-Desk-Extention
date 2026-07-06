import React from 'react';
import ReactDOM from 'react-dom/client';
import { WebsiteConfigurationRepository } from '../src/services/storage/WebsiteConfigurationRepository.js';
import { ElementLocatorService } from '../src/services/browser/ElementLocatorService.js';
import { MutationObserverService } from '../src/services/browser/MutationObserverService.js';
import { AssistantPopup } from '../src/components/AssistantPopup/AssistantPopup.jsx';
import { Logger } from '../src/services/logger.js';

Logger.info('Content Script: Loaded');

let isSelectionMode = false;
let hoveredElement = null;
let highlightOverlay = null;
let cursorStyleSheet = null;
let hasLoggedHoverStarted = false;

// Create overlay element
const createOverlay = () => {
  if (!highlightOverlay) {
    highlightOverlay = document.createElement('div');
    highlightOverlay.id = 'replymate-picker-overlay';
    highlightOverlay.style.position = 'fixed';
    highlightOverlay.style.pointerEvents = 'none';
    highlightOverlay.style.backgroundColor = 'rgba(37, 99, 235, 0.15)';
    highlightOverlay.style.border = '2px solid #2563EB';
    highlightOverlay.style.borderRadius = '4px';
    highlightOverlay.style.zIndex = '2147483647';
    highlightOverlay.style.transition = 'all 0.08s ease-out';
    highlightOverlay.style.display = 'none';
    document.body.appendChild(highlightOverlay);
  }
};

// Remove overlay element
const removeOverlay = () => {
  if (highlightOverlay) {
    if (highlightOverlay.parentNode) {
      highlightOverlay.parentNode.removeChild(highlightOverlay);
    }
    highlightOverlay = null;
  }
};

// Create cursor style stylesheet
const injectCursorStyle = () => {
  if (!cursorStyleSheet) {
    cursorStyleSheet = document.createElement('style');
    cursorStyleSheet.id = 'replymate-cursor-style';
    cursorStyleSheet.textContent = `
      *, *::before, *::after {
        cursor: crosshair !important;
      }
    `;
    document.head.appendChild(cursorStyleSheet);
  }
};

// Remove cursor style stylesheet
const removeCursorStyle = () => {
  if (cursorStyleSheet) {
    if (cursorStyleSheet.parentNode) {
      cursorStyleSheet.parentNode.removeChild(cursorStyleSheet);
    }
    cursorStyleSheet = null;
  }
};

// Penetrate Shadow DOM to find the deep element under coordinates
const getDeepElementFromPoint = (x, y) => {
  let el = document.elementFromPoint(x, y);
  while (el && el.shadowRoot) {
    const inner = el.shadowRoot.elementFromPoint(x, y);
    if (inner && inner !== el) {
      el = inner;
    } else {
      break;
    }
  }
  return el;
};

// Handles mousemove event to highlight selectable fields
const handleMouseMove = (e) => {
  if (!isSelectionMode) return;
  
  const deepTarget = getDeepElementFromPoint(e.clientX, e.clientY);
  const target = ElementLocatorService.getEditableContainer(deepTarget);
  
  if (target) {
    if (!hasLoggedHoverStarted) {
      Logger.info('Content Script: Hover started');
      hasLoggedHoverStarted = true;
    }
    
    hoveredElement = target;
    createOverlay();
    
    const rect = target.getBoundingClientRect();
    highlightOverlay.style.left = `${rect.left}px`;
    highlightOverlay.style.top = `${rect.top}px`;
    highlightOverlay.style.width = `${rect.width}px`;
    highlightOverlay.style.height = `${rect.height}px`;
    highlightOverlay.style.display = 'block';
    
    Logger.info('Content Script: Overlay moved');
  } else {
    if (highlightOverlay) {
      highlightOverlay.style.display = 'none';
    }
    hoveredElement = null;
  }
};

const handleKeyDown = (e) => {
  if (!isSelectionMode) return;
  if (e.key === 'Escape') {
    Logger.info('Content Script: Escape pressed, cancelling selection mode');
    stopSelectionMode();
  }
};

// Stops selection mode listeners and cleans up
const stopSelectionMode = () => {
  isSelectionMode = false;
  hasLoggedHoverStarted = false;
  removeOverlay();
  removeCursorStyle();
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('click', handleSelectionClick, true);
  document.removeEventListener('keydown', handleKeyDown);
  Logger.info('Content Script: Selection mode disabled');
};

const showConfirmationDialog = (identifier, onConfirm, onReselect, onCancel) => {
  const dialog = document.createElement('div');
  dialog.id = 'replymate-confirm-dialog';
  
  // Inline CSS reset to isolate styles from target webpage rules
  dialog.style.position = 'fixed';
  dialog.style.top = '50%';
  dialog.style.left = '50%';
  dialog.style.transform = 'translate(-50%, -50%)';
  dialog.style.backgroundColor = '#ffffff';
  dialog.style.color = '#0f172a';
  dialog.style.padding = '20px';
  dialog.style.borderRadius = '16px';
  dialog.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
  dialog.style.border = '1px solid #cbd5e1';
  dialog.style.width = '300px';
  dialog.style.zIndex = '10000000';
  dialog.style.fontFamily = 'Inter, system-ui, -apple-system, sans-serif';
  dialog.style.textAlign = 'left';
  dialog.style.boxSizing = 'border-box';
  
  dialog.innerHTML = `
    <h3 style="margin: 0 0 12px 0; font-size: 15px; font-weight: 700; line-height: 1.4; color: #0f172a;">Use this input for ReplyMate?</h3>
    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; margin-bottom: 16px; box-sizing: border-box;">
      <p style="margin: 0 0 4px 0; font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">Placeholder</p>
      <p style="margin: 0 0 10px 0; font-size: 12px; font-weight: 550; color: #334155; word-break: break-all;">${identifier.placeholder || '(None)'}</p>
      <p style="margin: 0 0 4px 0; font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">Type</p>
      <p style="margin: 0; font-size: 12px; font-weight: 550; color: #334155; font-family: monospace;">${identifier.inputType}</p>
    </div>
    <div style="display: flex; gap: 8px; justify-content: flex-end;">
      <button id="replymate-confirm-cancel" style="background-color: transparent; border: 1px solid #cbd5e1; border-radius: 8px; color: #475569; padding: 7px 12px; font-size: 11px; font-weight: 600; cursor: pointer; transition: all 0.2s;">Cancel</button>
      <button id="replymate-confirm-reselect" style="background-color: #f1f5f9; border: none; border-radius: 8px; color: #334155; padding: 7px 12px; font-size: 11px; font-weight: 600; cursor: pointer; transition: all 0.2s;">Reselect</button>
      <button id="replymate-confirm-yes" style="background-color: #2563eb; border: none; border-radius: 8px; color: #ffffff; padding: 7px 14px; font-size: 11px; font-weight: 600; cursor: pointer; transition: all 0.2s; box-shadow: 0 2px 4px 0 rgba(37, 99, 235, 0.15);">Confirm</button>
    </div>
  `;
  
  document.body.appendChild(dialog);
  
  // Register button actions
  const btnCancel = document.getElementById('replymate-confirm-cancel');
  const btnReselect = document.getElementById('replymate-confirm-reselect');
  const btnYes = document.getElementById('replymate-confirm-yes');
  
  btnCancel.addEventListener('mouseenter', () => { btnCancel.style.backgroundColor = '#f8fafc'; });
  btnCancel.addEventListener('mouseleave', () => { btnCancel.style.backgroundColor = 'transparent'; });
  btnCancel.addEventListener('click', () => {
    document.body.removeChild(dialog);
    onCancel();
  });
  
  btnReselect.addEventListener('mouseenter', () => { btnReselect.style.backgroundColor = '#e2e8f0'; });
  btnReselect.addEventListener('mouseleave', () => { btnReselect.style.backgroundColor = '#f1f5f9'; });
  btnReselect.addEventListener('click', () => {
    document.body.removeChild(dialog);
    onReselect();
  });
  
  btnYes.addEventListener('mouseenter', () => { btnYes.style.backgroundColor = '#1d4ed8'; });
  btnYes.addEventListener('mouseleave', () => { btnYes.style.backgroundColor = '#2563eb'; });
  btnYes.addEventListener('click', () => {
    document.body.removeChild(dialog);
    onConfirm();
  });
};

const showToast = (message) => {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.position = 'fixed';
  toast.style.bottom = '24px';
  toast.style.right = '24px';
  toast.style.backgroundColor = '#10B981';
  toast.style.color = 'white';
  toast.style.padding = '10px 18px';
  toast.style.borderRadius = '10px';
  toast.style.boxShadow = '0 8px 20px 0 rgba(16, 185, 129, 0.3)';
  toast.style.fontSize = '12px';
  toast.style.fontWeight = '600';
  toast.style.zIndex = '10000001';
  toast.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
  toast.style.transform = 'translateY(30px)';
  toast.style.opacity = '0';
  toast.style.fontFamily = 'Inter, sans-serif';
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.transform = 'translateY(0)';
    toast.style.opacity = '1';
  }, 50);
  
  setTimeout(() => {
    toast.style.transform = 'translateY(30px)';
    toast.style.opacity = '0';
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, 2500);
};

const handleSelectionClick = (e) => {
  if (!isSelectionMode) return;
  
  e.preventDefault();
  e.stopPropagation();

  Logger.info('Content Script: Click captured');

  if (!hoveredElement) {
    Logger.info('Content Script: Clicked outside editable inputs, ignoring but keeping selection active');
    return;
  }

  const selectedEl = hoveredElement;
  Logger.info('Content Script: Input selected', selectedEl.tagName);
  
  const identifier = ElementLocatorService.extractIdentifier(selectedEl);
  Logger.info('Content Script: Element identified', identifier.selector);

  stopSelectionMode();

  Logger.info('Content Script: Confirmation shown');
  
  showConfirmationDialog(
    identifier,
    async () => {
      // 1. Confirm: Create and save configuration directly from content script
      const configId = `config_${Date.now()}`;
      const newConfig = {
        id: configId,
        domain: identifier.domain,
        selector: identifier.selector,
        xpath: identifier.xpath,
        elementSignature: identifier.elementSignature,
        offset: { x: 0, y: 0 },
        createdAt: Date.now(),
        metadata: {
          tagName: identifier.tagName,
          inputType: identifier.inputType,
          placeholder: identifier.placeholder || '',
          id: identifier.id || '',
          name: identifier.name || '',
          ariaLabel: identifier.ariaLabel || '',
          classList: identifier.classList || [],
          parentHierarchy: identifier.parentHierarchy || '',
          childIndex: identifier.childIndex || 0,
          textDirection: identifier.textDirection || 'ltr'
        }
      };

      try {
        await WebsiteConfigurationRepository.create(newConfig);
        showToast('ReplyMate configured successfully.');
      } catch (err) {
        Logger.error('ReplyMate: Failed to save config directly from webpage', err);
      }
    },
    () => {
      // 2. Reselect: Turn selection back on
      startSelectionMode();
    },
    () => {
      // 3. Cancel: Exit selection mode, clean highlights
      removeOverlay();
    }
  );
};

const startSelectionMode = () => {
  isSelectionMode = true;
  hasLoggedHoverStarted = false;
  createOverlay();
  injectCursorStyle();
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('click', handleSelectionClick, true);
  document.addEventListener('keydown', handleKeyDown);
  Logger.info('Content Script: Selection mode enabled');
};

// Initialize configurations on load
const initializeInjectionService = async () => {
  const currentDomain = window.location.hostname;
  const configs = await WebsiteConfigurationRepository.findByDomain(currentDomain);
  
  // Automatically enable composer detection on major communication websites
  const isAutoDomain = ['whatsapp.com', 'linkedin.com', 'mail.google.com'].some(d => currentDomain.toLowerCase().includes(d));
  
  Logger.info(`Reply Mate Desk: Found ${configs.length} configurations for domain ${currentDomain} (AutoDomain: ${isAutoDomain})`);
  MutationObserverService.start(configs, isAutoDomain);
};

// Listen for runtime messaging from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'START_ELEMENT_SELECTION') {
    Logger.info('Content Script: Message received START_ELEMENT_SELECTION');
    startSelectionMode();
    sendResponse({ success: true, message: 'Selection mode active.' });
    return false;
  }
  
  if (request.action === 'CANCEL_ELEMENT_SELECTION') {
    Logger.info('Content Script: Message received CANCEL_ELEMENT_SELECTION');
    stopSelectionMode();
    sendResponse({ success: true, message: 'Selection mode cancelled.' });
    return false;
  }

  if (request.action === 'PING_CONTENT_SCRIPT') {
    sendResponse({ 
      success: true, 
      url: window.location.href,
      title: document.title
    });
    return false;
  }
});

// Live Synchronization via storage onChanged listeners
if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.reply_mate_configurations) {
      const newConfigs = changes.reply_mate_configurations.newValue || [];
      const currentDomain = window.location.hostname;
      const domainConfigs = newConfigs.filter(c => c.domain === currentDomain);
      
      Logger.info('Reply Mate Desk: Live storage update detected, synchronizing buttons...');
      MutationObserverService.updateConfigs(domainConfigs);
    }
  });
}

// Start orchestration on load
initializeInjectionService();

let popupReactRoot = null;
let popupHostDiv = null;

const showAssistantPopup = (editor) => {
  closeAssistantPopup();

  popupHostDiv = document.createElement('div');
  popupHostDiv.id = 'replymate-assistant-root';
  popupHostDiv.style.position = 'fixed';
  popupHostDiv.style.right = '24px';
  popupHostDiv.style.bottom = '80px';
  popupHostDiv.style.width = '360px';
  popupHostDiv.style.height = '520px';
  popupHostDiv.style.zIndex = '2147483647';
  document.body.appendChild(popupHostDiv);

  const shadow = popupHostDiv.attachShadow({ mode: 'open' });

  popupReactRoot = ReactDOM.createRoot(shadow);
  popupReactRoot.render(
    <AssistantPopup 
      editor={editor} 
      onClose={closeAssistantPopup} 
    />
  );
  Logger.info('Content Script: Assistant popup mounted');
};

const closeAssistantPopup = () => {
  if (popupReactRoot) {
    try {
      popupReactRoot.unmount();
    } catch (e) {
      Logger.debug('Content Script: Failed to unmount React root', e);
    }
    popupReactRoot = null;
  }
  if (popupHostDiv) {
    if (popupHostDiv.parentNode) {
      popupHostDiv.parentNode.removeChild(popupHostDiv);
    }
    popupHostDiv = null;
  }
  Logger.info('Content Script: Assistant popup closed');
};

// Listen for custom button clicked events to mount/display assistant popup
document.addEventListener('replymate-button-clicked', (e) => {
  const { input } = e.detail;
  showAssistantPopup(input);
});
