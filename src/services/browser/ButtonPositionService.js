import { Logger } from '../logger.js';
import { WebsiteConfigurationRepository } from '../storage/WebsiteConfigurationRepository.js';

export const ButtonPositionService = {
  /**
   * Calculates the baseline coordinates for placing the button next to the input element
   * @param {HTMLElement} input 
   * @param {number} buttonWidth 
   * @param {number} buttonHeight 
   * @returns {object} Coordinates { left, top, isRtl }
   */
  calculateBaseline: (input, buttonWidth = 40, buttonHeight = 40) => {
    const rect = input.getBoundingClientRect();
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

    const style = window.getComputedStyle(input);
    const isRtl = style.direction === 'rtl';

    // Center vertically
    const top = rect.top + scrollTop + (rect.height - buttonHeight) / 2;
    
    // Position horizontally next to the input
    let left = 0;
    if (isRtl) {
      // Left side for RTL (with 8px spacing)
      left = rect.left + scrollLeft - buttonWidth - 8;
    } else {
      // Right side for LTR (with 8px spacing)
      left = rect.right + scrollLeft + 8;
    }

    return { left, top, isRtl };
  },

  /**
   * Initializes drag behavior on the button element
   * @param {HTMLElement} button 
   * @param {HTMLElement} input 
   * @param {object} config The configuration object
   * @param {function} onDragEndCallback Triggered when drag completes
   */
  makeDraggable: (button, input, config, onDragEndCallback) => {
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;
    let isDragging = false;

    const onStart = (e) => {
      // Ignore right click
      if (e.type === 'mousedown' && e.button !== 0) return;

      isDragging = true;
      button.style.cursor = 'grabbing';
      button.style.transition = 'none'; // Disable hover transitions during drag

      const clientX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
      const clientY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;

      startX = clientX;
      startY = clientY;

      initialLeft = parseFloat(button.style.left) || 0;
      initialTop = parseFloat(button.style.top) || 0;

      if (e.type === 'mousedown') {
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onEnd);
      } else {
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('touchend', onEnd);
      }
      
      e.preventDefault();
    };

    const onMove = (e) => {
      if (!isDragging) return;

      const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
      const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;

      const dx = clientX - startX;
      const dy = clientY - startY;

      button.style.left = `${initialLeft + dx}px`;
      button.style.top = `${initialTop + dy}px`;

      // Prevent page scrolling on touch drag
      if (e.cancelable) e.preventDefault();
    };

    const onEnd = async (e) => {
      if (!isDragging) return;
      isDragging = false;
      
      button.style.cursor = 'grab';
      button.style.transition = 'all 0.2s ease';

      if (e.type === 'mouseup') {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onEnd);
      } else {
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('touchend', onEnd);
      }

      // Compute new drag offsets relative to input baseline coordinates
      const finalLeft = parseFloat(button.style.left) || 0;
      const finalTop = parseFloat(button.style.top) || 0;

      const baseline = ButtonPositionService.calculateBaseline(input, button.offsetWidth, button.offsetHeight);
      
      const offsetX = finalLeft - baseline.left;
      const offsetY = finalTop - baseline.top;

      Logger.info(`ButtonPositionService: Saved offsets - x: ${offsetX}, y: ${offsetY}`);

      try {
        const repositoryUpdate = await WebsiteConfigurationRepository.update(config.id, {
          offset: { x: offsetX, y: offsetY }
        });
        
        if (onDragEndCallback) {
          onDragEndCallback(repositoryUpdate);
        }
      } catch (err) {
        Logger.error('ButtonPositionService: Failed to save drag offset to repository', err);
      }
    };

    button.style.cursor = 'grab';
    button.addEventListener('mousedown', onStart);
    button.addEventListener('touchstart', onStart, { passive: false });

    // Return cleanup listener handler
    return () => {
      button.removeEventListener('mousedown', onStart);
      button.removeEventListener('touchstart', onStart);
    };
  }
};
