import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ButtonInjectionService } from '../../src/services/browser/ButtonInjectionService.js';
import { ButtonPositionService } from '../../src/services/browser/ButtonPositionService.js';
import { MutationObserverService } from '../../src/services/browser/MutationObserverService.js';

describe('Button Injection & Positioning Services', () => {
  let inputEl;
  
  const sampleConfig = {
    id: 'config_abc',
    domain: 'localhost',
    selector: 'input#test',
    offset: { x: 0, y: 0 }
  };

  beforeEach(() => {
    document.body.innerHTML = '';
    
    // Create mock input element
    inputEl = document.createElement('input');
    inputEl.id = 'test';
    document.body.appendChild(inputEl);
    
    // Mock getBoundingClientRect
    inputEl.getBoundingClientRect = () => ({
      top: 100,
      left: 100,
      width: 200,
      height: 40,
      right: 300,
      bottom: 140
    });
  });

  afterEach(() => {
    ButtonInjectionService.remove(sampleConfig.id);
    vi.clearAllMocks();
  });

  it('inject should create and append a styling-isolated robot button next to the input', () => {
    const btn = ButtonInjectionService.inject(inputEl, sampleConfig);
    
    expect(btn).not.toBeNull();
    expect(btn.id).toBe(`replymate-btn-${sampleConfig.id}`);
    expect(btn.parentNode).toBe(document.body);
    expect(btn.style.position).toBe('absolute');
    expect(btn.getAttribute('role')).toBe('button');
  });

  it('inject prevents duplicate buttons for the same configuration ID', () => {
    const btn1 = ButtonInjectionService.inject(inputEl, sampleConfig);
    const btn2 = ButtonInjectionService.inject(inputEl, sampleConfig);
    
    expect(btn1).toBe(btn2);
    expect(document.querySelectorAll(`[id="replymate-btn-${sampleConfig.id}"]`)).toHaveLength(1);
  });

  it('remove should clean up the injected button and clear active window listeners', () => {
    ButtonInjectionService.inject(inputEl, sampleConfig);
    expect(document.getElementById(`replymate-btn-${sampleConfig.id}`)).not.toBeNull();
    
    ButtonInjectionService.remove(sampleConfig.id);
    expect(document.getElementById(`replymate-btn-${sampleConfig.id}`)).toBeNull();
  });

  it('ButtonPositionService places button on right for LTR direction', () => {
    // Default LTR
    const baseline = ButtonPositionService.calculateBaseline(inputEl, 40, 40);
    
    // Left position should be: rect.right (300) + scrollX (0) + spacing (8) = 308
    expect(baseline.left).toBe(308);
  });

  it('ButtonPositionService places button on left for RTL direction', () => {
    // Modify input style direction to RTL
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      direction: 'rtl'
    });

    const baseline = ButtonPositionService.calculateBaseline(inputEl, 40, 40);
    
    // Left position should be: rect.left (100) - buttonWidth (40) - spacing (8) = 52
    expect(baseline.left).toBe(52);
  });

  it('MutationObserverService reinjects button when DOM re-renders input dynamically', async () => {
    // Start observer with sampleConfig
    MutationObserverService.start([sampleConfig]);
    
    // Verify initial injection
    expect(document.getElementById(`replymate-btn-${sampleConfig.id}`)).not.toBeNull();
    
    // Remove the button manually to simulate dynamic DOM removal/rerender
    const btn = document.getElementById(`replymate-btn-${sampleConfig.id}`);
    if (btn && btn.parentNode) {
      btn.parentNode.removeChild(btn);
    }
    expect(document.getElementById(`replymate-btn-${sampleConfig.id}`)).toBeNull();

    // Trigger mutation observer callback by changing body HTML
    document.body.appendChild(document.createElement('div'));
    
    // Wait for debounce timeout
    await new Promise((resolve) => setTimeout(resolve, 200));
    
    // Verify the button has been automatically reinjected
    expect(document.getElementById(`replymate-btn-${sampleConfig.id}`)).not.toBeNull();
    
    // Stop observers
    MutationObserverService.stop();
  });
});
