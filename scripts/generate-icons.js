import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// A simple 1x1 green PNG base64 representation
const BASE64_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const iconsDir = path.resolve(__dirname, '../extension/icons');

if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

const buffer = Buffer.from(BASE64_PNG, 'base64');

['icon-16.png', 'icon-48.png', 'icon-128.png'].forEach(iconName => {
  const iconPath = path.join(iconsDir, iconName);
  fs.writeFileSync(iconPath, buffer);
  console.log(`Generated mock icon: ${iconPath}`);
});
