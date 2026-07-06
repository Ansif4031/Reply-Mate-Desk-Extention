import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.resolve(__dirname, '../extension');
const destDir = path.resolve(__dirname, '../dist');

const copyRecursiveSync = (src, dest) => {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();

  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach((childItemName) => {
      // Don't copy compiled js files if they are already built by Vite,
      // but copy manifest, icons, background, content if they aren't built, or copy them.
      // Wait, Vite already builds 'background.js' and 'content.js' into 'dist/background.js' and 'dist/content.js'.
      // If we blindly copy background.js and content.js, we will overwrite Vite's compiled outputs with the raw uncompiled files!
      // This is a CRITICAL bug to avoid!
      if (childItemName === 'background.js' || childItemName === 'content.js') {
        return; // Skip copying raw background and content script files, Vite bundles them
      }
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else {
    fs.copyFileSync(src, dest);
  }
};

try {
  console.log('Copying static extension assets (manifest, icons) to dist...');
  
  // Copy manifest.json
  const manifestSrc = path.join(srcDir, 'manifest.json');
  const manifestDest = path.join(destDir, 'manifest.json');
  if (fs.existsSync(manifestSrc)) {
    fs.copyFileSync(manifestSrc, manifestDest);
    console.log('Copied manifest.json');
  }

  // Copy icons directory
  const iconsSrc = path.join(srcDir, 'icons');
  const iconsDest = path.join(destDir, 'icons');
  if (fs.existsSync(iconsSrc)) {
    copyRecursiveSync(iconsSrc, iconsDest);
    console.log('Copied icons directory');
  }

  console.log('Static asset copy completed successfully.');
} catch (error) {
  console.error('Failed to copy static extension assets:', error);
  process.exit(1);
}
