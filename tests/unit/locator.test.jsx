import { describe, it, expect, beforeEach } from 'vitest';
import { ElementLocatorService } from '../../src/services/browser/ElementLocatorService.js';

describe('ElementLocatorService', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('extractIdentifier generates selectors, XPaths, and metadata', () => {
    document.body.innerHTML = `
      <div id="container">
        <input id="my-input" name="search" placeholder="Type here..." aria-label="Search site" data-test="search-box" class="input-class" />
      </div>
    `;

    const input = document.getElementById('my-input');
    const identifier = ElementLocatorService.extractIdentifier(input);

    expect(identifier.id).toBe('my-input');
    expect(identifier.name).toBe('search');
    expect(identifier.placeholder).toBe('Type here...');
    expect(identifier.ariaLabel).toBe('Search site');
    expect(identifier.tagName).toBe('input');
    expect(identifier.selector).toBe('#my-input');
    expect(identifier.xpath).toBe('//*[@id="my-input"]');
    expect(identifier.dataAttributes['data-test']).toBe('search-box');
    expect(identifier.classList).toContain('input-class');
  });

  it('locator matches on CSS selector first', () => {
    document.body.innerHTML = '<input class="css-match" />';
    const input = document.querySelector('.css-match');

    const config = {
      selector: 'input.css-match'
    };

    const resolved = ElementLocatorService.locate(config);
    expect(resolved).toBe(input);
  });

  it('locator falls back to XPath when CSS fails', () => {
    document.body.innerHTML = '<input class="xpath-match" />';
    const input = document.querySelector('.xpath-match');

    const config = {
      selector: '.non-existent-selector',
      xpath: '//input[@class="xpath-match"]'
    };

    const resolved = ElementLocatorService.locate(config);
    expect(resolved).toBe(input);
  });

  it('locator falls back to Element Signature when XPath fails', () => {
    document.body.innerHTML = '<input name="test-sig" placeholder="sig-placeholder" />';
    const input = document.querySelector('[name="test-sig"]');

    const config = {
      selector: '.non-existent',
      xpath: '//div/nonexistent',
      tagName: 'input',
      elementSignature: 'input|text|test-sig|sig-placeholder||'
    };

    const resolved = ElementLocatorService.locate(config);
    expect(resolved).toBe(input);
  });

  it('locator falls back to ID, Name, Aria Label, or Placeholder', () => {
    // 1. Test ID fallback
    document.body.innerHTML = '<input id="id-fallback" />';
    let resolved = ElementLocatorService.locate({ id: 'id-fallback' });
    expect(resolved.id).toBe('id-fallback');

    // 2. Test Name fallback
    document.body.innerHTML = '<input name="name-fallback" />';
    resolved = ElementLocatorService.locate({ name: 'name-fallback', tagName: 'input' });
    expect(resolved.name).toBe('name-fallback');

    // 3. Test Aria-Label fallback
    document.body.innerHTML = '<input aria-label="aria-fallback" />';
    resolved = ElementLocatorService.locate({ ariaLabel: 'aria-fallback' });
    expect(resolved.getAttribute('aria-label')).toBe('aria-fallback');

    // 4. Test Placeholder fallback
    document.body.innerHTML = '<input placeholder="place-fallback" />';
    resolved = ElementLocatorService.locate({ placeholder: 'place-fallback' });
    expect(resolved.placeholder).toBe('place-fallback');
  });

  it('locator falls back to DOM Traversal sibling path', () => {
    document.body.innerHTML = `
      <div>
        <span></span>
        <input class="child-target" />
      </div>
    `;
    const target = document.querySelector('.child-target');

    const config = {
      tagName: 'input',
      childIndex: 1
    };

    const resolved = ElementLocatorService.locate(config);
    expect(resolved).toBe(target);
  });

  it('isEditableElement detects rich editors and native fields', () => {
    document.body.innerHTML = `
      <input id="input-ok" type="text" />
      <input id="input-bad" type="button" />
      <textarea id="textarea-ok"></textarea>
      <div id="ce-ok" contenteditable="true"></div>
      <div id="role-ok" role="textbox"></div>
      <div id="lexical-ok" data-lexical-editor="true"></div>
      <div id="prosemirror-ok" class="ProseMirror"></div>
      <div id="slate-ok" data-slate-editor="true"></div>
      <div id="quill-ok" class="ql-editor"></div>
      <div id="normal-div"></div>
    `;

    expect(ElementLocatorService.isEditableElement(document.getElementById('input-ok'))).toBe(true);
    expect(ElementLocatorService.isEditableElement(document.getElementById('input-bad'))).toBe(false);
    expect(ElementLocatorService.isEditableElement(document.getElementById('textarea-ok'))).toBe(true);
    expect(ElementLocatorService.isEditableElement(document.getElementById('ce-ok'))).toBe(true);
    expect(ElementLocatorService.isEditableElement(document.getElementById('role-ok'))).toBe(true);
    expect(ElementLocatorService.isEditableElement(document.getElementById('lexical-ok'))).toBe(true);
    expect(ElementLocatorService.isEditableElement(document.getElementById('prosemirror-ok'))).toBe(true);
    expect(ElementLocatorService.isEditableElement(document.getElementById('slate-ok'))).toBe(true);
    expect(ElementLocatorService.isEditableElement(document.getElementById('quill-ok'))).toBe(true);
    expect(ElementLocatorService.isEditableElement(document.getElementById('normal-div'))).toBe(false);
  });

  it('getEditableContainer traverses up to find outermost editor', () => {
    document.body.innerHTML = `
      <div id="whatsapp-root" contenteditable="true" role="textbox" data-testid="conversation-compose-box-input" class="x1abc123 x9f619">
        <p>
          <span id="target-nested-text">Hello</span>
        </p>
      </div>
    `;

    const nested = document.getElementById('target-nested-text');
    const container = ElementLocatorService.getEditableContainer(nested);

    expect(container).not.toBeNull();
    expect(container.id).toBe('whatsapp-root');
    
    // Extracted identifier should use data-testid and omit dynamic classnames
    const idObj = ElementLocatorService.extractIdentifier(container);
    expect(idObj.selector).toBe('[data-testid="conversation-compose-box-input"]');
    expect(idObj.classList).not.toContain('x1abc123');
    expect(idObj.classList).not.toContain('x9f619');
  });
});
