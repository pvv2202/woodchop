// Exports the four built-in scenes as standalone SVG files in art/current/,
// with named layers, ready to drag into Figma (or any vector editor).
// Run from the project folder:  node tools/export-art.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { renderSceneSVG } from '../js/scene.js';

const names = { work: 'outside-work', idle: 'outside-idle', fire: 'inside-fire', rest: 'inside-rest' };
mkdirSync('art/current', { recursive: true });
for (const [state, file] of Object.entries(names)) {
  let svg = renderSceneSVG(state, 3).trim()
    .replace(/\s(role|aria-label|tabindex|class)="[^"]*"/g, ''); // app-only attributes
  // Clip everything to the 400 × 260 frame.
  svg = svg
    .replace(/(<svg[^>]*>)/, '$1<clipPath id="frame-clip"><rect width="400" height="260"/></clipPath><g id="scene" clip-path="url(#frame-clip)">')
    .replace(/<\/svg>$/, '</g></svg>');
  writeFileSync(`art/current/${file}.svg`, `<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`);
  console.log(`art/current/${file}.svg`);
}
