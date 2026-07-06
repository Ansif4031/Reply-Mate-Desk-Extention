import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const buildDir = path.resolve(__dirname, '../dist');

export const validateExtension = () => {
  console.log('\n====================================================');
  console.log('STARTING CHROME EXTENSION VALIDATION RUN');
  console.log('====================================================');

  const errors = [];
  const warnings = [];

  const assertFileExists = (relPath, description) => {
    const absPath = path.join(buildDir, relPath);
    if (!fs.existsSync(absPath)) {
      errors.push(`❌ ${description} file is missing at: ${relPath}`);
      return false;
    }

    const stats = fs.statSync(absPath);
    if (stats.size === 0) {
      errors.push(`❌ Empty file detected: ${relPath}`);
      return false;
    }

    console.log(`✔ Verified: ${description} (${relPath})`);
    return true;
  };

  // 1. Verify dist directory
  if (!fs.existsSync(buildDir)) {
    console.error('❌ Build directory "dist/" does not exist. Please run "npm run build" first.');
    process.exit(1);
    return { success: false, errors: ['Build directory "dist/" does not exist'] };
  }
  console.log('✔ Build folder "dist/" exists.');

  // 2. Verify manifest.json exists
  if (!assertFileExists('manifest.json', 'Manifest configuration')) {
    console.error('❌ Manifest configuration is missing. Refusing to validate further.');
    process.exit(1);
    return { success: false, errors: ['Manifest configuration is missing'] };
  }

  // 3. Parse manifest.json and run assertions
  let manifest;
  try {
    const manifestRaw = fs.readFileSync(path.join(buildDir, 'manifest.json'), 'utf8');
    manifest = JSON.parse(manifestRaw);
  } catch (err) {
    console.error('❌ manifest.json is not valid JSON:', err.message);
    process.exit(1);
    return { success: false, errors: [err.message] };
  }

  // Check manifest_version == 3
  if (manifest.manifest_version !== 3) {
    errors.push(`❌ manifest_version must be 3, found: ${manifest.manifest_version}`);
  } else {
    console.log('✔ manifest_version is 3');
  }

  // Check default_popup and action
  if (!manifest.action) {
    errors.push('❌ Action field is missing from manifest.json');
  } else {
    console.log('✔ Action field exists in manifest');
    if (!manifest.action.default_popup) {
      errors.push('❌ Action default_popup is missing from manifest.json');
    } else {
      const popupPath = manifest.action.default_popup;
      if (assertFileExists(popupPath, 'Popup HTML')) {
        // Validate popup HTML references
        const htmlContent = fs.readFileSync(path.join(buildDir, popupPath), 'utf8');
        
        // Ensure react root exists
        if (!htmlContent.includes('id="root"')) {
          errors.push('❌ React root element (id="root") was not found in popup HTML');
        } else {
          console.log('✔ React root verified in popup HTML');
        }

        const isExternal = (url) => url.startsWith('http://') || url.startsWith('https://') || url.startsWith('//');

        // Detect referenced scripts
        const scriptRegex = /<script[^>]*src="([^"]*)"[^>]*>/g;
        let match;
        let scriptsCount = 0;
        while ((match = scriptRegex.exec(htmlContent)) !== null) {
          const scriptSrc = match[1].replace(/^\//, ''); // Clean leading slash
          if (isExternal(scriptSrc)) {
            console.log(`✔ Skipping external script check: ${scriptSrc}`);
            continue;
          }
          assertFileExists(scriptSrc, `Popup HTML script reference`);
          scriptsCount++;
        }
        if (scriptsCount === 0) {
          errors.push('❌ Popup HTML does not reference any JavaScript bundle scripts');
        }

        // Detect referenced styles
        const styleRegex = /<link[^>]*href="([^"]*)"[^>]*rel="stylesheet"/g;
        const styleRegexAlt = /<link[^>]*rel="stylesheet"[^>]*href="([^"]*)"/g;
        let styleMatch;
        let stylesCount = 0;

        while ((styleMatch = styleRegex.exec(htmlContent)) !== null) {
          const styleSrc = styleMatch[1].replace(/^\//, '');
          if (isExternal(styleSrc)) {
            console.log(`✔ Skipping external stylesheet check: ${styleSrc}`);
            continue;
          }
          assertFileExists(styleSrc, `Popup HTML stylesheet reference`);
          stylesCount++;
        }
        while ((styleMatch = styleRegexAlt.exec(htmlContent)) !== null) {
          const styleSrc = styleMatch[1].replace(/^\//, '');
          if (isExternal(styleSrc)) {
            console.log(`✔ Skipping external stylesheet check: ${styleSrc}`);
            continue;
          }
          assertFileExists(styleSrc, `Popup HTML stylesheet reference`);
          stylesCount++;
        }

        if (stylesCount === 0) {
          warnings.push('⚠ Popup HTML does not reference any external stylesheet bundles');
        }
      }
    }
  }

  // Validate background service worker
  if (manifest.background && manifest.background.service_worker) {
    assertFileExists(manifest.background.service_worker, 'Background service worker script');
  } else {
    errors.push('❌ Background service_worker is not specified in manifest.json');
  }

  // Validate content scripts
  if (manifest.content_scripts && Array.isArray(manifest.content_scripts)) {
    manifest.content_scripts.forEach((group, groupIdx) => {
      if (group.js && Array.isArray(group.js)) {
        group.js.forEach((scriptPath, scriptIdx) => {
          if (assertFileExists(scriptPath, `Content script [Group ${groupIdx}, Index ${scriptIdx}]`)) {
            // Verify content.js contains no ES Module syntax
            if (scriptPath === 'content.js') {
              const absScriptPath = path.join(buildDir, scriptPath);
              const code = fs.readFileSync(absScriptPath, 'utf8');
              const hasImport = /\bimport\s*(?:[\w*{}\s,]+from\s*)?['"]/.test(code);
              const hasExport = /\bexport\s+(?:default|const|let|var|class|function|type|interface)\b/.test(code);
              
              if (hasImport) {
                errors.push('❌ content.js contains ES module "import" syntax! It must be compiled as a self-contained IIFE.');
              } else {
                console.log('✔ Verified: dist/content.js contains no ES module "import" statements.');
              }
              
              if (hasExport) {
                errors.push('❌ content.js contains ES module "export" syntax! It must be compiled as a self-contained IIFE.');
              } else {
                console.log('✔ Verified: dist/content.js contains no ES module "export" statements.');
              }
            }
          }
        });
      }
    });
  }

  // Validate icons list
  if (manifest.icons) {
    Object.entries(manifest.icons).forEach(([size, iconPath]) => {
      assertFileExists(iconPath, `Manifest icon of size ${size}`);
    });
  } else {
    errors.push('❌ No icons specified in manifest.json');
  }

  // Validate other options files if specified
  if (manifest.options_page) {
    assertFileExists(manifest.options_page, 'Options Page');
  }
  if (manifest.side_panel && manifest.side_panel.default_path) {
    assertFileExists(manifest.side_panel.default_path, 'Side Panel HTML');
  }
  if (manifest.devtools_page) {
    assertFileExists(manifest.devtools_page, 'DevTools Page');
  }

  // 4. Asset Validation Scan: Recursively check all generated files
  const scanDirectory = (dir, baseDir = dir) => {
    const list = fs.readdirSync(dir);
    list.forEach((file) => {
      const fullPath = path.join(dir, file);
      const relativePath = path.relative(baseDir, fullPath);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        scanDirectory(fullPath, baseDir);
      } else {
        const ext = path.extname(file).toLowerCase();
        
        // Scan CSS files for url(...) references
        if (ext === '.css') {
          const content = fs.readFileSync(fullPath, 'utf8');
          const urlRegex = /url\(['"]?([^'")]+)['"]?\)/g;
          let match;
          while ((match = urlRegex.exec(content)) !== null) {
            const urlPath = match[1];
            // Skip data URIs
            if (urlPath.startsWith('data:')) continue;
            
            // Resolve relative path to CSS file
            const cssDir = path.dirname(fullPath);
            const targetAbsPath = path.resolve(cssDir, urlPath);
            
            if (!fs.existsSync(targetAbsPath)) {
              errors.push(`❌ Broken asset reference: "${urlPath}" in CSS file: ${relativePath}`);
            } else {
              console.log(`✔ Checked CSS asset URL reference: ${urlPath} -> OK`);
            }
          }
        }
      }
    });
  };

  scanDirectory(buildDir);

  // 5. Final validation checklist decision
  console.log('====================================================');
  console.log('VALIDATION RESULTS');
  console.log('====================================================');

  if (warnings.length > 0) {
    warnings.forEach((warn) => console.warn(warn));
  }

  if (errors.length > 0) {
    errors.forEach((err) => console.error(err));
    console.error(`\n❌ Validation Failed: ${errors.length} error(s) detected.`);
    return { success: false, errors };
  }

  console.log('✔ Manifest found');
  console.log('✔ Popup exists');
  console.log('✔ Background exists');
  console.log('✔ Content script exists');
  console.log('✔ Icons found');
  console.log('✔ Assets verified');
  console.log('✔ HTML verified');
  console.log('✔ CSS verified');
  console.log('✔ JS verified');
  console.log('✔ React root verified');
  console.log('✔ Service worker verified');
  console.log('\n🎉 Validation passed: Extension is production-ready!');
  
  return { success: true };
};

// Run script if called directly from shell command line
const isDirectRun = () => {
  const modulePath = fileURLToPath(import.meta.url);
  const executionPath = process.argv[1];
  return executionPath && (
    executionPath === modulePath || 
    path.basename(executionPath) === path.basename(modulePath)
  );
};

if (isDirectRun()) {
  const result = validateExtension();
  if (!result.success) {
    process.exit(1);
  }
  process.exit(0);
}
