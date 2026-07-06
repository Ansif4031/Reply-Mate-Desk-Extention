import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WebsiteConfigurationRepository } from '../../src/services/storage/WebsiteConfigurationRepository.js';

describe('WebsiteConfigurationRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    chrome.storage.local.get.mockResolvedValue({});
    chrome.storage.local.set.mockResolvedValue(true);
    chrome.storage.local.remove.mockResolvedValue(true);
  });

  const sampleConfig = {
    id: 'config_123',
    domain: 'google.com',
    selector: 'input#search',
    xpath: '//input[@id="search"]',
    elementSignature: 'input|text|q',
    offset: { x: 5, y: 10 }
  };

  it('validate should check essential attributes', () => {
    expect(() => WebsiteConfigurationRepository.validate(null)).toThrow();
    expect(() => WebsiteConfigurationRepository.validate({ id: '123' })).toThrow(/domain/i);
    expect(() => WebsiteConfigurationRepository.validate({ id: '123', domain: 'x.com' })).toThrow(/selector/i);
    expect(WebsiteConfigurationRepository.validate(sampleConfig)).toBe(true);
  });

  it('findAll should query chrome.storage.local and return empty or configured values', async () => {
    chrome.storage.local.get.mockResolvedValue({
      reply_mate_configurations: [sampleConfig]
    });

    const all = await WebsiteConfigurationRepository.findAll();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe('config_123');
  });

  it('create saves configuration and validates parameters', async () => {
    chrome.storage.local.get.mockResolvedValue({ reply_mate_configurations: [] });
    
    const result = await WebsiteConfigurationRepository.create(sampleConfig);
    expect(result).toEqual(sampleConfig);
    expect(chrome.storage.local.set).toHaveBeenCalledWith({
      reply_mate_configurations: [sampleConfig]
    });
  });

  it('create throws error if ID already exists', async () => {
    chrome.storage.local.get.mockResolvedValue({
      reply_mate_configurations: [sampleConfig]
    });

    await expect(WebsiteConfigurationRepository.create(sampleConfig)).rejects.toThrow();
  });

  it('update merges changes and updates storage', async () => {
    chrome.storage.local.get.mockResolvedValue({
      reply_mate_configurations: [sampleConfig]
    });

    const updated = await WebsiteConfigurationRepository.update('config_123', {
      offset: { x: 15, y: 25 }
    });

    expect(updated.offset.x).toBe(15);
    expect(updated.offset.y).toBe(25);
    expect(updated.selector).toBe('input#search'); // Keeps original field
  });

  it('delete removes configuration from list', async () => {
    chrome.storage.local.get.mockResolvedValue({
      reply_mate_configurations: [sampleConfig]
    });

    const deleted = await WebsiteConfigurationRepository.delete('config_123');
    expect(deleted).toBe(true);
    expect(chrome.storage.local.set).toHaveBeenCalledWith({
      reply_mate_configurations: []
    });
  });

  it('findByDomain filters domain configurations', async () => {
    chrome.storage.local.get.mockResolvedValue({
      reply_mate_configurations: [
        sampleConfig,
        { id: 'config_456', domain: 'yahoo.com', selector: 'textarea' }
      ]
    });

    const results = await WebsiteConfigurationRepository.findByDomain('yahoo.com');
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('config_456');
  });
});
