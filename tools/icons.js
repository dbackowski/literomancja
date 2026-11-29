// Renderuje ikony PWA (PNG) z SVG przez Playwright: node tools/icons.js
const { chromium } = require('playwright'); const path = require('path');
const fontDir = 'file://' + path.resolve(__dirname, '../web/fonts/');
const svg = (tile) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><radialGradient id="g" cx="50%" cy="20%" r="80%"><stop offset="0" stop-color="#3a2a58"/><stop offset="1" stop-color="#16131d"/></radialGradient>
  <linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5d98b"/><stop offset="1" stop-color="#d7a842"/></linearGradient></defs>
  <rect width="512" height="512" fill="url(#g)"/>
  <g transform="translate(256 262) scale(${tile})">
    <rect x="-150" y="-150" width="300" height="320" rx="38" fill="#9c7420"/>
    <rect x="-150" y="-168" width="300" height="320" rx="38" fill="url(#t)"/>
    <text x="0" y="78" text-anchor="middle" font-family="Alegreya Sans" font-weight="800" font-size="250" fill="#2a2233">Ł</text>
    <text x="118" y="128" text-anchor="end" font-family="Alegreya Sans" font-weight="800" font-size="56" fill="#6b4f16">3</text>
  </g>
  <g fill="#fff3c4" opacity=".9"><path d="M${256 + 150 * tile} ${262 - 190 * tile} l8 22 22 8 -22 8 -8 22 -8 -22 -22 -8 22 -8z"/></g>
</svg>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const out = path.resolve(__dirname, '../web/icons');
  for (const [name, size, tile] of [['icon-192.png', 192, .78], ['icon-512.png', 512, .78], ['maskable-512.png', 512, .58], ['apple-touch-icon.png', 180, .7], ['favicon-64.png', 64, .85]]) {
    await p.setViewportSize({ width: size, height: size });
    const html = path.join(require('os').tmpdir(), 'lm-icon.html');
    require('fs').writeFileSync(html, `<meta charset="utf-8"><style>@font-face{font-family:'Alegreya Sans';font-weight:800;src:url('${fontDir}/AlegreyaSans-800-latin-ext.woff2')}@font-face{font-family:'Alegreya Sans';font-weight:800;src:url('${fontDir}/AlegreyaSans-800-latin.woff2')}html,body{margin:0}svg{width:${size}px;height:${size}px;display:block}</style>${svg(tile)}`);
    await p.goto('file://' + html);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(out, name) });
  }
  require('fs').writeFileSync(path.join(out, 'icon.svg'), svg(.78));
  await b.close(); console.log('ok');
})();
