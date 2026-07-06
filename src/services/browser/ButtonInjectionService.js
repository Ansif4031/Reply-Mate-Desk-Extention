import { Logger } from '../logger.js';
import { ButtonPositionService } from './ButtonPositionService.js';

// SVG Robot Icon constant
const ROBOT_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: white;">
  <rect x="3" y="11" width="18" height="10" rx="2" />
  <circle cx="12" cy="5" r="2" />
  <path d="M12 7v4" />
  <line x1="8" y1="16" x2="8.01" y2="16" />
  <line x1="16" y1="16" x2="16.01" y2="16" />
</svg>
`;

export const ButtonInjectionService = {
  /**
   * Injects a ReplyMate button adjacent to the input element
   * @param {HTMLElement} input The target element
   * @param {object} config The configuration object
   * @returns {HTMLElement|null} The injected button or null
   */
  inject: (input, config) => {
    if (!input || !config) return null;

    const buttonId = `replymate-btn-${config.id}`;
    
    // 1. Prevent duplicate buttons
    if (document.getElementById(buttonId)) {
      Logger.debug(`ButtonInjectionService: Button for config ${config.id} already exists`);
      return document.getElementById(buttonId);
    }

    Logger.info(`ButtonInjectionService: Injecting button for config ${config.id} on input`);

    // 2. Create the floating button element
    const btn = document.createElement('button');
    btn.id = buttonId;
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-label', 'Open ReplyMate Assistant');
    btn.setAttribute('role', 'button');
    btn.innerHTML = ROBOT_SVG;
    btn.setAttribute('data-config-id', config.id);

    // Apply strict, beautiful inline styles to bypass host styling sheets
    btn.style.position = 'absolute';
    btn.style.width = '42px';
    btn.style.height = '42px';
    btn.style.borderRadius = '50%';
    btn.style.backgroundColor = '#2563EB';
    btn.style.border = 'none';
    btn.style.boxShadow = '0 4px 12px 0 rgba(37, 99, 235, 0.35)';
    btn.style.display = 'flex';
    btn.style.alignItems = 'center';
    btn.style.justifyContent = 'center';
    btn.style.zIndex = '999999';
    btn.style.cursor = 'grab';
    btn.style.padding = '0';
    btn.style.margin = '0';
    btn.style.outline = 'none';
    btn.style.transition = 'background-color 0.2s, transform 0.2s, box-shadow 0.2s';

    // Interactive hover effects
    btn.addEventListener('mouseenter', () => {
      btn.style.backgroundColor = '#1D4ED8';
      btn.style.transform = 'scale(1.08)';
      btn.style.boxShadow = '0 6px 16px 0 rgba(29, 78, 216, 0.45)';
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.backgroundColor = '#2563EB';
      btn.style.transform = 'scale(1)';
      btn.style.boxShadow = '0 4px 12px 0 rgba(37, 99, 235, 0.35)';
    });

    // Active ripple press effect
    btn.addEventListener('mousedown', () => {
      btn.style.transform = 'scale(0.94)';
    });

    btn.addEventListener('mouseup', () => {
      btn.style.transform = 'scale(1.08)';
    });

    // Click handler: dispatches custom event containing the configuration and target input
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      Logger.info(`ButtonInjectionService: ReplyMate Assistant button clicked on config ${config.id}`);
      
      const customEvent = new CustomEvent('replymate-button-clicked', {
        bubbles: true,
        composed: true,
        detail: { config, input }
      });
      input.dispatchEvent(customEvent);

      // Cute button flash feedback
      const prevBg = btn.style.backgroundColor;
      btn.style.backgroundColor = '#10B981'; // Green flash
      btn.style.transform = 'scale(1.15)';
      setTimeout(() => {
        btn.style.backgroundColor = prevBg;
        btn.style.transform = 'scale(1)';
      }, 300);
    });

    // 3. Position the button next to the input
    const positionButton = () => {
      if (!input.isConnected) return; // Cleanup if element removed
      const baseline = ButtonPositionService.calculateBaseline(input, 42, 42);
      const x = config.offset?.x || 0;
      const y = config.offset?.y || 0;
      btn.style.left = `${baseline.left + x}px`;
      btn.style.top = `${baseline.top + y}px`;
    };

    // Run initial positioning
    positionButton();
    document.body.appendChild(btn);

    // 4. Bind listeners to update position on scroll/resize
    window.addEventListener('scroll', positionButton, { passive: true });
    window.addEventListener('resize', positionButton, { passive: true });

    // 5. Initialize dragging support
    const cleanupDrag = ButtonPositionService.makeDraggable(btn, input, config, (updatedConfig) => {
      // Update our configuration instance offsets
      config.offset = updatedConfig.offset;
    });

    // Attach cleanup function to the button element itself for unified tear-down
    btn.replymateCleanup = () => {
      Logger.info(`ButtonInjectionService: Tearing down button ${buttonId}`);
      window.removeEventListener('scroll', positionButton);
      window.removeEventListener('resize', positionButton);
      cleanupDrag();
      if (btn.parentNode) {
        btn.parentNode.removeChild(btn);
      }
    };

    return btn;
  },

  /**
   * Removes the button associated with a configuration ID
   * @param {string} configId 
   */
  remove: (configId) => {
    const btn = document.getElementById(`replymate-btn-${configId}`);
    if (btn && typeof btn.replymateCleanup === 'function') {
      btn.replymateCleanup();
    }
  }
};
