import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { validateExtension } from '../../scripts/validate-extension.js';

vi.mock('fs', async () => {
  const actual = await vi.importActual('fs');
  return {
    default: {
      ...actual,
      existsSync: vi.fn(),
      readFileSync: vi.fn(),
      statSync: vi.fn(),
      readdirSync: vi.fn(),
    }
  };
});

describe('Extension Validator (validate-extension.js)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Prevent process.exit from terminating the test suite runner
    vi.spyOn(process, 'exit').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('fails if build output directory dist/ does not exist', () => {
    fs.existsSync.mockReturnValue(false); // Build dir not found

    validateExtension();

    expect(process.exit).toHaveBeenCalledWith(1);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('Build directory "dist/" does not exist')
    );
  });

  it('fails if manifest.json file does not exist', () => {
    // dist/ exists but manifest doesn't
    fs.existsSync.mockImplementation((p) => {
      if (p.endsWith('dist')) return true;
      return false;
    });

    validateExtension();

    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it('fails if manifest is invalid JSON', () => {
    fs.existsSync.mockReturnValue(true);
    fs.statSync.mockReturnValue({ size: 100 });
    fs.readFileSync.mockImplementation((p) => {
      if (p.endsWith('manifest.json')) {
        return '{ invalid json }';
      }
      return '<html></html>';
    });

    validateExtension();
    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it('reports errors if manifest version is not 3', () => {
    fs.existsSync.mockReturnValue(true);
    fs.statSync.mockReturnValue({ size: 120 });
    fs.readdirSync.mockReturnValue([]);

    const badManifest = {
      manifest_version: 2, // Must be 3
      action: { default_popup: 'index.html' },
      background: { service_worker: 'background.js' },
      icons: { 16: 'icon-16.png' }
    };

    fs.readFileSync.mockImplementation((p) => {
      if (p.endsWith('manifest.json')) {
        return JSON.stringify(badManifest);
      }
      return '<div id="root"></div><script src="assets/main.js"></script>';
    });

    const result = validateExtension();
    expect(result.success).toBe(false);
    expect(result.errors.some(e => e.includes('manifest_version must be 3'))).toBe(true);
  });

  it('passes completely with valid manifest and file assets matches', () => {
    fs.existsSync.mockReturnValue(true);
    fs.statSync.mockReturnValue({ size: 250 });
    fs.readdirSync.mockReturnValue([]);

    const goodManifest = {
      manifest_version: 3,
      action: { default_popup: 'index.html' },
      background: { service_worker: 'background.js' },
      icons: {
        16: 'icons/icon-16.png',
        48: 'icons/icon-48.png',
        128: 'icons/icon-128.png'
      }
    };

    fs.readFileSync.mockImplementation((p) => {
      if (p.endsWith('manifest.json')) {
        return JSON.stringify(goodManifest);
      }
      return '<div id="root"></div><script src="assets/main.js"></script><link href="assets/style.css" rel="stylesheet">';
    });

    const result = validateExtension();
    expect(result.success).toBe(true);
    expect(result.errors).toBeUndefined();
  });
});
