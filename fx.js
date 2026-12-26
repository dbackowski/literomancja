// Literomancja – efekty: portrety wrogów (SVG), cząsteczki (canvas), napisy, dźwięk (WebAudio).
(function (G) {
  'use strict';
  const C = { paper: '#efe5cf', paper2: '#ddd0b3', ink: '#2a2233', night: '#1b1530', violet: '#5a4790', wax: '#d24a3a', gold: '#e0b04f', stone: '#9aa3b5', sky: '#79a7e8', verd: '#5fb89f' };

  // ---------- portrety ----------
  const eyes = (x1, y1, x2, y2, r = 7, white = '#fff', pupil = C.ink) =>
    `<g class="eyes"><circle cx="${x1}" cy="${y1}" r="${r}" fill="${white}"/><circle cx="${x2}" cy="${y2}" r="${r}" fill="${white}"/>` +
    `<circle class="pup" cx="${x1 + r * .2}" cy="${y1 + r * .25}" r="${r * .5}" fill="${pupil}"/><circle class="pup" cx="${x2 + r * .2}" cy="${y2 + r * .25}" r="${r * .5}" fill="${pupil}"/></g>`;
  const P = {
    literowka: `<g class="i-hop">
      <line x1="46" y1="92" x2="40" y2="110" stroke="${C.paper2}" stroke-width="5" stroke-linecap="round"/><line x1="74" y1="92" x2="80" y2="110" stroke="${C.paper2}" stroke-width="5" stroke-linecap="round"/>
      <rect x="26" y="24" width="68" height="72" rx="10" fill="#a8987a"/><rect x="26" y="20" width="68" height="70" rx="10" fill="${C.paper}"/>
      ${eyes(47, 40, 73, 40, 7)}
      <text x="60" y="76" text-anchor="middle" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="30" fill="${C.ink}">żle</text>
      <path d="M38 83 q4 -4 8 0 t8 0 t8 0 t8 0 t8 0 t4 0" stroke="${C.wax}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`,
    kleks: `<g class="i-blob">
      <path d="M60 16 C78 16 84 32 94 36 C110 42 106 62 99 70 C108 86 92 102 78 97 C70 110 50 108 45 97 C28 104 14 88 23 74 C10 63 17 42 34 38 C40 24 46 16 60 16Z" fill="${C.night}" stroke="${C.violet}" stroke-width="2"/>
      <circle cx="100" cy="98" r="5" fill="${C.night}" stroke="${C.violet}" stroke-width="1.5"/><circle cx="16" cy="96" r="3.5" fill="${C.night}" stroke="${C.violet}" stroke-width="1.5"/>
      ${eyes(47, 56, 73, 56, 9)}
      <path d="M44 76 q16 14 32 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g>`,
    chochlik: `<g class="i-hop">
      <path d="M38 44 L30 14 L50 36Z M82 44 L90 14 L70 36Z" fill="#7d2f1f"/>
      <path d="M34 60 L14 52 L34 70Z M86 60 L106 52 L86 70Z" fill="#b14d33"/>
      <circle cx="60" cy="62" r="30" fill="#c95b3c"/>
      ${eyes(48, 56, 72, 56, 8, C.gold, '#2a1408')}
      <path d="M44 74 q16 12 32 0" stroke="#2a1408" stroke-width="3" fill="#2a1408"/><path d="M50 76 l3 5 l3 -4 l4 5 l3 -5 l4 4 l3 -5" stroke="#fff" stroke-width="1.5" fill="none"/>
      <g transform="rotate(12 92 96)"><rect x="80" y="84" width="24" height="26" rx="4" fill="${C.paper}"/><text x="92" y="104" text-anchor="middle" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="18" fill="${C.ink}">?</text></g></g>`,
    byk: `<g class="i-breathe">
      <path d="M30 40 C12 36 6 20 12 8 C18 22 28 28 40 30Z M90 40 C108 36 114 20 108 8 C102 22 92 28 80 30Z" fill="${C.paper}"/>
      <path d="M28 40 C28 26 92 26 92 40 L88 78 C86 96 34 96 32 78Z" fill="#6b4a3a"/>
      <path d="M18 44 L32 40 L32 56Z M102 44 L88 40 L88 56Z" fill="#553a2d"/>
      <path d="M40 46 l14 6 M80 46 l-14 6" stroke="#1b0f0a" stroke-width="4" stroke-linecap="round"/>
      ${eyes(48, 58, 72, 58, 6, '#ffd9cf', C.wax)}
      <ellipse cx="60" cy="86" rx="22" ry="14" fill="#c99a7a"/><circle cx="52" cy="86" r="3.5" fill="#3a2418"/><circle cx="68" cy="86" r="3.5" fill="#3a2418"/>
      <path d="M50 96 a10 8 0 0 0 20 0" stroke="${C.gold}" stroke-width="4" fill="none"/>
      <text x="60" y="40" text-anchor="middle" font-family="Alegreya, serif" font-weight="800" font-size="12" fill="#c99a7a" letter-spacing="1">ó/u</text></g>`,
    cenzor: `<g class="i-sway">
      <path d="M26 112 C28 92 92 92 94 112Z" fill="#30293d"/><path d="M50 94 L60 106 L70 94Z" fill="${C.paper}"/>
      <ellipse cx="60" cy="58" rx="28" ry="34" fill="#d8cfc0"/>
      <rect x="26" y="46" width="68" height="16" rx="2" fill="#0d0b10"/>
      <line x1="48" y1="80" x2="72" y2="80" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>
      <g transform="rotate(-14 86 30)"><circle cx="86" cy="30" r="15" fill="none" stroke="${C.wax}" stroke-width="3"/><text x="86" y="35" text-anchor="middle" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="13" fill="${C.wax}">✕</text></g></g>`,
    echo: `<g><circle class="ring r1" cx="60" cy="60" r="20" fill="none" stroke="${C.sky}" stroke-width="3"/><circle class="ring r2" cx="60" cy="60" r="20" fill="none" stroke="${C.sky}" stroke-width="3"/><circle class="ring r3" cx="60" cy="60" r="20" fill="none" stroke="${C.sky}" stroke-width="3"/>
      <g class="i-breathe"><circle cx="60" cy="60" r="24" fill="#24304a" stroke="${C.sky}" stroke-width="2"/>${eyes(51, 54, 69, 54, 5)}<ellipse cx="60" cy="70" rx="6" ry="8" fill="#0d0b10"/></g></g>`,
    purysta: `<g class="i-sway">
      <rect x="36" y="4" width="48" height="34" rx="3" fill="#15121a"/><rect x="36" y="30" width="48" height="6" fill="${C.gold}"/><rect x="24" y="36" width="72" height="6" rx="3" fill="#15121a"/>
      <ellipse cx="60" cy="72" rx="26" ry="32" fill="${C.paper}"/>
      <path d="M42 58 l12 -4 M66 52 l12 2" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
      ${eyes(49, 64, 71, 64, 5)}
      <circle cx="71" cy="64" r="9" fill="none" stroke="${C.gold}" stroke-width="2.5"/><path d="M80 66 q8 20 0 40" stroke="${C.gold}" stroke-width="1.5" fill="none"/>
      <path d="M42 84 q9 -8 18 -2 q9 -6 18 2 q-9 4 -18 0 q-9 4 -18 0Z" fill="#4a3a2e"/></g>`,
    redaktor: `<g class="i-tap">
      <path d="M60 4 L92 58 C92 82 76 100 60 116 C44 100 28 82 28 58Z" fill="${C.wax}" stroke="#5c1a12" stroke-width="3"/>
      <path d="M60 116 L60 80" stroke="#5c1a12" stroke-width="3"/><circle cx="60" cy="78" r="5" fill="#5c1a12"/>
      ${eyes(48, 52, 72, 52, 7)}
      <circle cx="48" cy="52" r="10" fill="none" stroke="${C.ink}" stroke-width="2.5"/><circle cx="72" cy="52" r="10" fill="none" stroke="${C.ink}" stroke-width="2.5"/><line x1="58" y1="52" x2="62" y2="52" stroke="${C.ink}" stroke-width="2.5"/>
      <path d="M38 36 l16 6 M82 36 l-16 6" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M50 68 q10 -5 20 0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`,
    tautolog: `<g><g class="i-bobA"><circle cx="38" cy="62" r="22" fill="${C.stone}"/>${eyes(31, 58, 45, 58, 4.5)}<path d="M30 72 h16" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/></g>
      <g class="i-bobB"><circle cx="82" cy="62" r="22" fill="${C.stone}"/>${eyes(75, 58, 89, 58, 4.5)}<path d="M74 72 h16" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/></g>
      <text x="60" y="108" text-anchor="middle" font-family="Alegreya, serif" font-style="italic" font-weight="700" font-size="13" fill="${C.stone}">to samo</text></g>`,
    zecer: `<g class="i-breathe">
      <rect x="14" y="40" width="92" height="62" rx="4" fill="#6a4a30" stroke="#3c2818" stroke-width="2"/>
      ${[0, 1, 2, 3].map(c => [0, 1].map(r => `<rect x="${20 + c * 21}" y="${46 + r * 16}" width="17" height="12" fill="#3c2818"/>`).join('')).join('')}
      <rect x="24" y="26" width="12" height="20" fill="${C.stone}"/><rect x="40" y="20" width="12" height="26" fill="#c4c9d3"/><rect x="70" y="24" width="12" height="22" fill="${C.stone}"/>
      ${eyes(46, 86, 74, 86, 6)}<path d="M50 96 q10 -6 20 0" stroke="#1a110a" stroke-width="4" fill="none" stroke-linecap="round"/></g>`,
    grafoman: `<g class="i-breathe">
      <rect x="30" y="30" width="62" height="78" rx="3" fill="${C.paper2}" transform="rotate(8 61 69)"/><rect x="26" y="26" width="62" height="78" rx="3" fill="${C.paper}" transform="rotate(-4 57 65)"/>
      <g transform="rotate(-4 57 65)" stroke="#8c7d64" stroke-width="2" stroke-linecap="round"><path d="M34 40 h40 M34 48 h44 M34 92 h36 M34 98 h28"/></g>
      ${eyes(46, 60, 68, 58, 7)}
      <ellipse cx="58" cy="80" rx="9" ry="6" fill="${C.ink}"/>
      <path class="quill" d="M92 6 C108 18 104 44 86 60 L82 64 C84 44 86 24 92 6Z" fill="${C.verd}" stroke="#2c5d50" stroke-width="1.5"/></g>`,
    kartka: `<g class="i-float">
      <path d="M26 10 H80 L98 28 V112 H26Z" fill="#f8f6f1"/><path d="M80 10 V28 H98Z" fill="#d6d1c4"/>
      <ellipse cx="48" cy="56" rx="7" ry="10" fill="#141118"/><ellipse cx="74" cy="56" rx="7" ry="10" fill="#141118"/>
      <ellipse cx="61" cy="84" rx="6" ry="8" fill="#141118"/></g>`,
  };
  Object.assign(P, {
    dyktando: `<g class="i-sway">
      <rect x="22" y="20" width="76" height="88" rx="5" fill="#2f5d50" stroke="#1d3b33" stroke-width="2"/><rect x="29" y="27" width="62" height="74" rx="2" fill="${C.paper}"/>
      <path d="M35 74 h50 M35 84 h50 M35 94 h34" stroke="#9db4d6" stroke-width="2"/><path d="M39 27 v74" stroke="${C.wax}" stroke-width="1.5"/>
      ${eyes(51, 48, 73, 48, 7)}<path d="M43 38 l13 4 M81 38 l-13 4" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="62" cy="64" rx="8" ry="5" fill="${C.ink}"/>
      <g transform="translate(74 2)"><path d="M4 0 h30 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-22 l-7 7 v-7 h-1 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4Z" fill="${C.gold}"/><text x="19" y="16" text-anchor="middle" font-family="Alegreya, serif" font-weight="800" font-size="14" fill="${C.ink}">rz/ż</text></g></g>`,
    plagiator: `<g class="i-tap">
      <path d="M24 112 C26 88 94 88 96 112Z" fill="#30293d"/>
      <ellipse cx="60" cy="60" rx="27" ry="32" fill="#d8b89a"/>
      <path d="M32 48 h56 v14 q-14 6 -28 0 q-14 6 -28 0Z" fill="#15121a"/>${eyes(48, 54, 72, 54, 5)}
      <path d="M34 42 C34 16 86 16 86 42Z" fill="#4b3d68"/><rect x="28" y="38" width="64" height="7" rx="3.5" fill="#5a4790"/>
      <path d="M50 78 q12 8 20 -2" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g transform="rotate(12 94 92)"><rect x="80" y="76" width="26" height="32" rx="2" fill="${C.paper2}"/><rect x="84" y="72" width="26" height="32" rx="2" fill="${C.paper}"/><text x="97" y="95" text-anchor="middle" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="17" fill="${C.wax}">©</text></g></g>`,
    krytyk: `<g class="i-breathe">
      <path d="M22 112 C24 88 96 88 98 112Z" fill="#5c1a12"/><path d="M48 92 L60 104 L72 92Z" fill="${C.paper}"/>
      <ellipse cx="60" cy="56" rx="29" ry="36" fill="#cdbfae"/><path d="M32 40 C36 12 84 12 88 40 C74 28 46 28 32 40Z" fill="#8c8794"/>
      ${eyes(48, 54, 72, 54, 6)}<path d="M40 49 h16 M64 49 h16" stroke="#cdbfae" stroke-width="7"/><path d="M40 52 h16 M64 52 h16" stroke="${C.ink}" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="72" cy="55" r="10" fill="none" stroke="${C.gold}" stroke-width="2.5"/><path d="M82 58 q6 18 0 34" stroke="${C.gold}" stroke-width="1.5" fill="none"/>
      <path d="M50 79 q10 -7 20 0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g transform="rotate(-10 22 30)"><circle cx="22" cy="28" r="16" fill="${C.paper}" stroke="${C.wax}" stroke-width="3"/><text x="22" y="34" text-anchor="middle" font-family="Alegreya, serif" font-weight="800" font-size="17" fill="${C.wax}">2−</text></g></g>`,
    przecinek: `<g class="i-sway">
      <path d="M78 66 C84 90 70 108 42 116 C58 100 64 88 62 74Z" fill="${C.night}" stroke="${C.violet}" stroke-width="2"/>
      <circle cx="60" cy="50" r="28" fill="${C.night}" stroke="${C.violet}" stroke-width="2"/>
      ${eyes(50, 46, 70, 46, 7)}<path d="M50 62 q10 6 20 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`,
    anglicyzm: `<g class="i-sway">
      <rect x="32" y="40" width="56" height="62" rx="20" fill="#e8b9a0"/>
      <ellipse cx="60" cy="40" rx="38" ry="6" fill="#15121a"/><path d="M38 40 C38 14 82 14 82 40Z" fill="#15121a"/>
      <path d="M42 56 l12 -2 M66 52 l12 4" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
      ${eyes(49, 64, 71, 64, 5)}
      <path d="M52 86 q8 -4 16 0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g transform="translate(78 4)"><path d="M0 4 h36 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-26 l-6 6 v-6 h-4 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4Z" fill="${C.paper}"/><text x="18" y="20" text-anchor="middle" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="11" fill="${C.ink}">sorry?</text></g>
      <path d="M86 92 h16 v8 a8 8 0 0 1 -16 0Z M102 94 a4 4 0 0 1 0 8" fill="${C.paper}" stroke="${C.paper2}" stroke-width="2"/></g>`,
    pleonazm: `<g><g class="i-bobB" opacity=".45"><circle cx="70" cy="56" r="28" fill="${C.violet}"/></g>
      <g class="i-bobA"><circle cx="52" cy="62" r="28" fill="#7d68b8"/>${eyes(43, 56, 61, 56, 6)}<path d="M42 74 q10 6 20 0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/></g>
      <text x="60" y="112" text-anchor="middle" font-family="Alegreya, serif" font-style="italic" font-weight="700" font-size="12" fill="#b8a8e8">do tyłu ← ←</text></g>`,
    kaligraf: `<g class="i-breathe">
      <rect x="24" y="22" width="72" height="80" rx="4" fill="${C.paper}"/><rect x="18" y="16" width="84" height="10" rx="5" fill="${C.paper2}"/><rect x="18" y="98" width="84" height="10" rx="5" fill="${C.paper2}"/>
      ${eyes(48, 44, 72, 44, 7)}
      <text x="60" y="86" text-anchor="middle" font-family="Alegreya, serif" font-style="italic" font-weight="800" font-size="34" fill="${C.gold}">Aa</text>
      <path d="M40 34 q8 -6 16 0 M64 34 q8 -6 16 0" stroke="${C.ink}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path class="quill" d="M100 4 C114 16 110 40 94 54 L90 58 C92 40 94 22 100 4Z" fill="${C.gold}" stroke="#8a6620" stroke-width="1.5"/></g>`,
    zapozyczenie: `<g class="i-breathe">
      <path d="M40 36 C30 50 22 70 26 90 C30 110 90 110 94 90 C98 70 90 50 80 36Z" fill="#8a6a50" stroke="#4a3626" stroke-width="2"/>
      <path d="M38 36 C50 28 70 28 82 36 C74 42 46 42 38 36Z" fill="#6b4f3a"/><path d="M44 32 C50 20 70 20 76 32" stroke="#c9a66b" stroke-width="3" fill="none"/>
      ${eyes(48, 66, 72, 66, 7)}<path d="M50 84 q10 -4 20 0" stroke="#2a1a10" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M92 78 C102 74 108 66 110 58" stroke="#8a6a50" stroke-width="7" stroke-linecap="round" fill="none"/>
      <g transform="rotate(-14 108 46)"><rect x="98" y="34" width="20" height="22" rx="3" fill="${C.paper}"/><text x="108" y="51" text-anchor="middle" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="15" fill="${C.ink}">Ż</text></g></g>`,
    cudzyslow: `<g class="i-sway">
      <ellipse cx="60" cy="66" rx="33" ry="36" fill="#d8b8c4"/>
      ${eyes(48, 60, 72, 60, 7)}<path d="M40 48 l14 5 M82 46 l-14 3" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M48 82 q14 -8 24 2" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g font-family="Alegreya, serif" font-weight="800" font-size="64" fill="${C.gold}" text-anchor="middle"><text x="18" y="108">„</text><text x="102" y="52">”</text></g></g>`,
    palimpsest: `<g class="i-breathe">
      <path d="M26 20 q8 -6 16 0 t18 0 t18 0 t16 0 V100 q-8 6 -16 0 t-18 0 t-18 0 t-16 0Z" fill="#c9b48a" stroke="#7d6742" stroke-width="2"/>
      <g stroke="#8a7550" stroke-width="2" stroke-linecap="round" opacity=".5"><path d="M34 34 h50 M34 84 h44 M34 92 h50"/></g>
      <text x="60" y="80" text-anchor="middle" font-family="Alegreya, serif" font-style="italic" font-weight="800" font-size="26" fill="#a08a5e" opacity=".6">dawniej</text>
      ${eyes(48, 52, 72, 52, 7)}<path d="M50 68 q10 5 20 0" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path class="quill" d="M100 8 C114 20 110 44 94 58 L90 62 C92 44 94 26 100 8Z" fill="${C.verd}" stroke="#2c5d50" stroke-width="1.5"/></g>`,
    wielokropek: `<g>
      <g class="i-bobA"><circle cx="24" cy="70" r="16" fill="${C.night}" stroke="${C.violet}" stroke-width="2"/></g>
      <g class="i-breathe"><circle cx="60" cy="62" r="24" fill="${C.night}" stroke="${C.violet}" stroke-width="2"/>${eyes(51, 58, 69, 58, 6)}<path d="M54 74 h12" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></g>
      <g class="i-bobB"><circle cx="96" cy="70" r="16" fill="${C.night}" stroke="${C.wax}" stroke-width="2.5"/></g></g>`,
    korektor: `<g class="i-tap">
      <rect x="50" y="6" width="20" height="22" rx="3" fill="${C.wax}"/><rect x="36" y="26" width="48" height="84" rx="10" fill="#fbfaf6" stroke="#cfcab9" stroke-width="2"/>
      <rect x="36" y="70" width="48" height="22" fill="${C.wax}"/><text x="60" y="85" text-anchor="middle" font-family="Alegreya Sans, sans-serif" font-weight="800" font-size="9" fill="#fff" letter-spacing=".5">KOREKTOR</text>
      ${eyes(50, 48, 70, 48, 6)}<path d="M52 60 h16" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
      <path d="M86 40 l18 -10" stroke="#cfcab9" stroke-width="4" stroke-linecap="round"/><ellipse cx="106" cy="29" rx="5" ry="3" fill="#fbfaf6"/></g>`,
  });
  function portrait(key) { return `<svg viewBox="0 0 120 120" class="pt pt-${key}" aria-hidden="true">${P[key] || ''}</svg>`; }

  // ---------- scena (warstwa nad stroną) ----------
  let stage, cv, cx, parts = [], raf = 0, dpr = 1, last = 0;
  function init() {
    stage = document.createElement('div'); stage.id = 'stage'; document.body.appendChild(stage);
    cv = document.createElement('canvas'); cv.id = 'fxc'; document.body.appendChild(cv); cx = cv.getContext('2d');
    const rs = () => { dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    rs(); addEventListener('resize', rs);
  }
  const center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };
  function burst(x, y, o = {}) {
    const n = o.n || 12;
    for (let i = 0; i < n; i++) {
      const a = (o.angle != null ? o.angle : Math.random() * Math.PI * 2) + (o.spread != null ? (Math.random() - .5) * o.spread : 0);
      const sp = (o.speed || 4) * (.4 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.lift || 0), g: o.g != null ? o.g : .18, life: 0, max: (o.life || 700) * (.6 + Math.random() * .6),
        size: (o.size || 4) * (.5 + Math.random()), color: Array.isArray(o.color) ? o.color[i % o.color.length] : (o.color || C.violet),
        ch: o.chars ? o.chars[i % o.chars.length] : null, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, font: o.font });
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(t) {
    const dt = Math.min(40, t - last) / 16.7; last = t;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(p => (p.life += dt * 16.7) < p.max);
    for (const p of parts) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .99; p.rot += p.vr * dt;
      const a = 1 - p.life / p.max; cx.globalAlpha = Math.max(0, Math.min(1, a * 1.6));
      cx.fillStyle = p.color;
      if (p.ch) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.font = `800 ${p.size}px ${p.font || "'Alegreya Sans', sans-serif"}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(p.ch, 0, 0); cx.restore(); }
      else { cx.beginPath(); cx.arc(p.x, p.y, p.size, 0, Math.PI * 2); cx.fill(); }
    }
    cx.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
  }
  function el(tag, cls, html, style) { const e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; if (style) Object.assign(e.style, style); stage.appendChild(e); return e; }
  function anim(e, kf, o, k = 1) {
    if (!e || !e.animate) return Promise.resolve();
    const a = e.animate(kf, Object.assign({}, o, { duration: (o.duration || 300) * k, delay: (o.delay || 0) * k }));
    return a.finished.catch(() => {});
  }
  function pop(x, y, text, cls, k = 1) {
    const e = el('div', 'pop ' + (cls || ''), text, { left: x + 'px', top: y + 'px' });
    anim(e, [{ transform: 'translate(-50%,-30%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-60%) scale(1.15)', opacity: 1, offset: .18 }, { transform: 'translate(-50%,-140%) scale(1)', opacity: 0 }], { duration: 1000, easing: 'ease-out' }, k).then(() => e.remove());
  }
  function banner(text, cls, k = 1) {
    const e = el('div', 'banner ' + (cls || ''), text);
    return anim(e, [{ transform: 'translate(-50%,-50%) scale(1.8) rotate(-4deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: .2 },
      { transform: 'translate(-50%,-50%) scale(1.04) rotate(-4deg)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-50%) scale(1.1) rotate(-4deg)', opacity: 0 }], { duration: 1100, easing: 'ease-out' }, k).then(() => e.remove());
  }
  function vignette(color, k = 1) {
    const e = el('div', 'vign', null, { boxShadow: `inset 0 0 90px 10px ${color}` });
    anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' }, k).then(() => e.remove());
  }
  function flash(color, k = 1, dur = 350) {
    const e = el('div', 'flash', null, { background: color });
    return anim(e, [{ opacity: .85 }, { opacity: 0 }], { duration: dur, easing: 'ease-out' }, k).then(() => e.remove());
  }
  function shake(e, strength = 6, k = 1, dur = 380) {
    const s = strength;
    return anim(e, [{ transform: 'translate(0,0)' }, { transform: `translate(${-s}px,${s / 2}px)` }, { transform: `translate(${s}px,${-s / 2}px)` }, { transform: `translate(${-s / 2}px,${s / 3}px)` }, { transform: `translate(${s / 3}px,0)` }, { transform: 'translate(0,0)' }], { duration: dur }, k);
  }
  const SHIELD = `<svg viewBox="0 0 60 70"><path d="M30 3 L56 13 V34 C56 52 44 63 30 68 C16 63 4 52 4 34 V13Z" fill="rgba(154,163,181,.35)" stroke="${C.stone}" stroke-width="3"/><path d="M30 12 V60 M14 28 H46" stroke="${C.stone}" stroke-width="2" opacity=".6"/></svg>`;
  function shieldUp(x, y, size, k = 1) {
    const e = el('div', 'shieldfx', SHIELD, { left: x + 'px', top: y + 'px', width: size + 'px', height: size * 1.16 + 'px' });
    return anim(e, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-50%) scale(1.05)', opacity: 0 }], { duration: 800 }, k).then(() => e.remove());
  }
  function shieldBreak(x, y, size, k = 1) {
    const mk = side => el('div', 'shieldfx', SHIELD, { left: x + 'px', top: y + 'px', width: size + 'px', height: size * 1.16 + 'px', clipPath: side ? 'polygon(50% 0,100% 0,100% 100%,45% 100%,55% 60%,42% 35%)' : 'polygon(0 0,50% 0,42% 35%,55% 60%,45% 100%,0 100%)' });
    const a = mk(0), b = mk(1);
    const go = (e, dir) => anim(e, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(-50%,-50%)', opacity: 1, offset: .25 }, { transform: `translate(calc(-50% + ${dir * 40}px), -20%) rotate(${dir * 30}deg)`, opacity: 0 }], { duration: 650, easing: 'ease-in' }, k).then(() => e.remove());
    burst(x, y, { n: 10, color: [C.stone, '#c4c9d3'], size: 3, speed: 4 });
    return Promise.all([go(a, -1), go(b, 1)]);
  }

  // ---------- ataki wrogów ----------
  const STYLE = { korektor: 'wipe', pleonazm: 'rings', kaligraf: 'redslash', kleks: 'splash', byk: 'charge', echo: 'rings', tautolog: 'rings', grafoman: 'pages', zecer: 'pages', cenzor: 'stamp', kartka: 'wipe', redaktor: 'redslash', wielokropek: 'charge', palimpsest: 'pages', dyktando: 'pages', plagiator: 'stamp', krytyk: 'redslash' };
  async function attack(key, portraitEl, k = 1) {
    const st = STYLE[key] || 'slash', p = center(portraitEl), W = innerWidth, H = innerHeight;
    const lunge = st === 'charge' ? 46 : 22;
    anim(portraitEl, [{ transform: 'none' }, { transform: `translateY(-8px) scale(.95)`, offset: .3 }, { transform: `translateY(${lunge}px) scale(${st === 'charge' ? 1.35 : 1.15})`, offset: .6 }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' }, k);
    await new Promise(r => setTimeout(r, 290 * k));
    if (st === 'splash') {
      for (let i = 0; i < 5; i++) {
        const s = 60 + Math.random() * 90, e = el('div', 'splat', `<svg viewBox="0 0 120 120"><path d="${P_SPLAT}" fill="${C.night}"/></svg>`, { left: Math.random() * (W - s) + 'px', top: H * .3 + Math.random() * H * .55 + 'px', width: s + 'px', height: s + 'px' });
        anim(e, [{ transform: `scale(.2) rotate(${i * 70}deg)`, opacity: .95 }, { transform: `scale(1) rotate(${i * 70}deg)`, opacity: .95, offset: .15 }, { opacity: .9, offset: .7 }, { opacity: 0 }], { duration: 1300, delay: i * 50 }, k).then(() => e.remove());
      }
      burst(p.x, p.y + 30, { n: 24, color: [C.night, C.violet], angle: Math.PI / 2, spread: 1.6, speed: 7, size: 5 });
    } else if (st === 'charge') {
      shake(document.getElementById('app'), 12, k, 500);
      burst(W / 2, H * .75, { n: 30, color: ['#8a6a50', '#6b4a3a', C.paper2], speed: 6, size: 4, lift: 3 });
    } else if (st === 'rings') {
      for (let i = 0; i < 3; i++) {
        const e = el('div', 'ringfx', null, { left: p.x + 'px', top: p.y + 'px' });
        anim(e, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(6)', opacity: 0 }], { duration: 800, delay: i * 140, easing: 'ease-out' }, k).then(() => e.remove());
      }
    } else if (st === 'pages') {
      for (let i = 0; i < 8; i++) {
        const isType = key === 'zecer';
        const e = el('div', isType ? 'typefx' : 'pagefx', isType ? 'aąbcćdeę'[i].toUpperCase() : '', { left: p.x + 'px', top: p.y + 'px' });
        const tx = (Math.random() - .5) * W * .9, ty = H * .45 + Math.random() * H * .3;
        anim(e, [{ transform: 'translate(-50%,-50%) rotate(0) scale(.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${tx}px), ${ty}px) rotate(${(Math.random() - .5) * 720}deg) scale(1)`, opacity: 0 }], { duration: 750, delay: i * 45, easing: 'cubic-bezier(.3,.1,.6,1)' }, k).then(() => e.remove());
      }
    } else if (st === 'stamp') {
      const e = el('div', 'stampfx', key === 'plagiator' ? 'SKOPIOWANO' : 'OCENZUROWANO');
      anim(e, [{ transform: 'translate(-50%,-50%) scale(2.4) rotate(-12deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-12deg)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-12deg)', opacity: 1, offset: .7 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1) rotate(-12deg)' }], { duration: 900 }, k).then(() => e.remove());
      shake(document.getElementById('app'), 5, k, 250);
    } else if (st === 'wipe') {
      const e = el('div', 'wipefx');
      anim(e, [{ transform: 'translateY(-100%)', opacity: 1 }, { transform: 'translateY(0)', opacity: .9, offset: .45 }, { transform: 'translateY(0)', opacity: 0 }], { duration: 800, easing: 'ease-in' }, k).then(() => e.remove());
    } else {
      const red = st === 'redslash';
      for (let i = 0; i < 3; i++) {
        const e = el('div', 'slashfx' + (red ? ' red' : ''), null, { top: H * (.45 + i * .1) + 'px' });
        anim(e, [{ transform: 'rotate(-20deg) scaleX(0)', opacity: 1, transformOrigin: 'left' }, { transform: 'rotate(-20deg) scaleX(1)', opacity: 1, offset: .4 }, { transform: 'rotate(-20deg) scaleX(1)', opacity: 0 }], { duration: 480, delay: i * 70, easing: 'ease-out' }, k).then(() => e.remove());
      }
    }
    await new Promise(r => setTimeout(r, 240 * k));
  }
  const P_SPLAT = 'M60 20 C70 22 72 6 80 12 C86 18 76 28 86 34 C98 40 112 30 112 44 C112 56 96 54 98 66 C100 78 116 84 106 94 C96 102 88 88 78 94 C68 100 72 116 58 112 C46 108 54 94 44 92 C30 90 20 106 12 96 C6 86 22 78 18 66 C14 54 2 50 8 40 C16 28 28 40 36 32 C44 24 48 18 60 20Z';

  // ---------- śmierć wroga ----------
  async function death(portraitEl, name, boss, k = 1) {
    const p = center(portraitEl);
    const letters = [...name.replace(/\s/g, '').toUpperCase()];
    burst(p.x, p.y, { n: letters.length * (boss ? 3 : 2), chars: letters, color: [C.paper, C.paper2, C.gold], size: boss ? 26 : 20, speed: 6, lift: 4, g: .25, life: 1400 });
    burst(p.x, p.y, { n: boss ? 60 : 30, color: [C.night, C.violet, C.gold], size: 4, speed: 7, life: 900 });
    if (boss) flash('rgba(224,176,79,.45)', k, 500);
    await anim(portraitEl, [{ transform: 'none', opacity: 1, filter: 'none' }, { transform: 'scale(1.15) rotate(-6deg)', filter: 'brightness(3)', opacity: 1, offset: .2 }, { transform: 'scale(.2) rotate(30deg) translateY(40px)', opacity: 0, filter: 'brightness(1)' }], { duration: boss ? 900 : 600, easing: 'ease-in', fill: 'forwards' }, k);
    if (boss) await banner('Pokonany!', 'gold', k);
  }

  // ---------- dźwięk ----------
  let ac = null, on = false;
  function A() { if (!on) return null; try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return null; } return ac; }
  function tone(f, dur, type = 'sine', vol = .15, slide = 1, delay = 0) {
    const a = A(); if (!a) return; const t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .03);
  }
  function noise(dur, vol = .2, freq = 1000, delay = 0, q = 1) {
    const a = A(); if (!a) return; const t = a.currentTime + delay;
    const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq; fl.Q.value = q;
    const g = a.createGain(); g.gain.value = vol; s.connect(fl).connect(g).connect(a.destination); s.start(t);
  }
  const SFX = {
    tick: i => { noise(.04, .35, 2600 + i * 200, 0, 3); tone(420 + i * 55, .07, 'triangle', .08); },
    deal: () => noise(.03, .15, 3200, 0, 2),
    mult: () => { tone(520, .1, 'square', .05, 1.6); tone(780, .14, 'triangle', .07, 1.3, .05); },
    tal: () => { tone(880, .18, 'sine', .09, 1.25); tone(1320, .12, 'sine', .05, 1, .06); },
    hit: big => { tone(big ? 110 : 150, big ? .45 : .28, 'sine', .4, .35); noise(big ? .35 : .2, .45, 380, 0, .8); if (big) tone(60, .5, 'sawtooth', .08, .5); },
    clang: () => { tone(1250, .25, 'square', .04, .85); tone(1870, .18, 'triangle', .05); noise(.1, .2, 4000, 0, 4); },
    hurt: () => { tone(230, .3, 'sawtooth', .1, .45); noise(.16, .25, 600); },
    heal: () => { tone(523, .14, 'sine', .08); tone(784, .2, 'sine', .08, 1, .08); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .3, 'triangle', .1, 1, i * .09)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .4, 'triangle', .1, .98, i * .16)),
    nope: () => { tone(180, .1, 'square', .06); tone(150, .14, 'square', .06, 1, .09); },
    flip: () => { noise(.05, .2, 3000, 0, 2); noise(.05, .2, 2400, .07, 2); },
    blot: () => { tone(300, .2, 'sine', .12, .3); noise(.12, .2, 400); },
    scribble: () => { for (let i = 0; i < 4; i++) noise(.06, .12, 1800 + i * 300, i * .06, 2); },
  };
  function sfx(name, arg) { if (on && SFX[name]) try { SFX[name](arg); } catch (e) {} }
  function setSound(v) { on = !!v; if (on) A(); }

  G.FX = { C, portrait, inner: k => P[k] || '', init, burst, center, pop, banner, vignette, flash, shake, anim, shieldUp, shieldBreak, attack, death, sfx, setSound, el: (...a) => el(...a) };
})(window);
