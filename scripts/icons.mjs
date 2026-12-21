// Renders public/icon.svg to the PNG sizes of the manifest. Needs Playwright (not a dependency).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const svg = readFileSync('public/icon.svg', 'utf8');
const square = svg.replace(' rx="112"', '');
const browser = await chromium.launch();
for (const [file, size, src] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['icon-maskable-512', 512, square], ['apple-touch-icon', 180, square]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${src}`);
  await page.screenshot({ path: `public/${file}.png`, omitBackground: true });
  await page.close();
}
await browser.close();
