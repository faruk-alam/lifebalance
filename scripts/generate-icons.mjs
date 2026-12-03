/**
 * Generates PNG app icons, favicon.ico and the default Open Graph image from SVG sources.
 * Run after changing the logo:  npm run icons
 */
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';

const logo = await readFile(new URL('../public/favicon.svg', import.meta.url));
const out = (p) => new URL(`../public/${p}`, import.meta.url);

// Maskable icons need the artwork inside the central 80% "safe zone", on a full-bleed background.
const maskable = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#f0fdfa"/>
  <g transform="translate(20 20) scale(0.9375)">${logo.toString().replace(/<\/?svg[^>]*>/g, '')}</g>
</svg>`);

const og = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0fdfa"/><stop offset="1" stop-color="#99f6e4"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <g transform="translate(90 175) scale(4.4)">${logo.toString().replace(/<\/?svg[^>]*>/g, '')}</g>
  <text x="440" y="285" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="88" font-weight="800" fill="#134e4a">DailyBalance</text>
  <text x="440" y="365" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="40" fill="#115e59">Plan Your 24 Hours.</text>
  <text x="440" y="420" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="40" fill="#115e59">Balance Your Life.</text>
</svg>`);

const png = (svg, size) => sharp(svg, { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

await writeFile(out('icons/icon-192.png'), await png(logo, 192));
await writeFile(out('icons/icon-512.png'), await png(logo, 512));
await writeFile(out('icons/icon-maskable-512.png'), await png(maskable, 512));
await writeFile(out('icons/apple-touch-icon.png'), await png(maskable, 180));
await writeFile(out('images/og-default.png'), await sharp(og).png({ compressionLevel: 9 }).toBuffer());

// favicon.ico containing a single 32×32 PNG (supported by all current browsers).
const ico32 = await png(logo, 32);
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt8(0, 8);
header.writeUInt8(0, 9);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(ico32.length, 14);
header.writeUInt32LE(22, 18);
await writeFile(out('favicon.ico'), Buffer.concat([header, ico32]));

console.log('Icons, favicon.ico and og-default.png generated.');
