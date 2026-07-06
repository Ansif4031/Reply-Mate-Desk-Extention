import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StorageService } from '../../src/services/storage/storageService.js';

describe('StorageService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('sets and gets items using chrome.storage.local when available', async () => {
    // Mock storage return
    chrome.storage.local.get.mockResolvedValue({ myKey: 'myValue' });
    chrome.storage.local.set.mockResolvedValue(true);

    const setRes = await StorageService.set('myKey', 'myValue');
    expect(setRes).toBe(true);
    expect(chrome.storage.local.set).toHaveBeenCalledWith({ myKey: 'myValue' });

    const getRes = await StorageService.get('myKey');
    expect(getRes).toBe('myValue');
    expect(chrome.storage.local.get).toHaveBeenCalledWith('myKey');
  });

  it('removes items using chrome.storage.local when available', async () => {
    chrome.storage.local.remove.mockResolvedValue(true);
    const removeRes = await StorageService.remove('myKey');
    expect(removeRes).toBe(true);
    expect(chrome.storage.local.remove).toHaveBeenCalledWith('myKey');
  });

  it('falls back to window.localStorage when chrome.storage is not available', async () => {
    const originalChrome = global.chrome;
    // Temporarily delete chrome storage to trigger fallback
    global.chrome = undefined;

    const setRes = await StorageService.set('fallbackKey', { foo: 'bar' });
    expect(setRes).toBe(true);
    expect(localStorage.getItem('fallbackKey')).toContain('bar');

    const getRes = await StorageService.get('fallbackKey');
    expect(getRes).toEqual({ foo: 'bar' });

    await StorageService.remove('fallbackKey');
    expect(localStorage.getItem('fallbackKey')).toBeNull();

    // Restore
    global.chrome = originalChrome;
  });
});
