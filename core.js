// Literomancja – rdzeń gry (słownik, punktacja, walka, wyprawa). Działa w przeglądarce i w Node.
(function (G) {
  'use strict';
  const ALPHA = 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż';
  const IDX = {}; [...ALPHA].forEach((c, i) => (IDX[c] = i + 1));
  const VAL = { a: 1, ą: 5, b: 3, c: 2, ć: 6, d: 2, e: 1, ę: 5, f: 5, g: 3, h: 3, i: 1, j: 3, k: 2, l: 2, ł: 3, m: 2, n: 1, ń: 7, o: 1, ó: 5, p: 2, r: 1, s: 1, ś: 5, t: 2, u: 3, w: 1, y: 2, z: 1, ź: 9, ż: 5 };
  const DIAC = new Set('ąćęłńóśźż');
  const VOW = new Set('aąeęioóuy');
  const POW = []; for (let i = 0; i < 10; i++) POW[i] = Math.pow(33, 9 - i);
  const LEN_MULT = [0, 0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6];
  const MAXLEN = 10;
  const GUARD = 0.35;   // Osłona: słowo zamiast obrażeń daje pancerz = GUARD × obrażenia

  // ---------- słownik ----------
  function Dict(raw) {
    let n = 0; for (let p = 0; p < raw.length; p++) if (raw[p] >= 64) n++;
    const codes = new Float64Array(n), cur = new Uint8Array(10), pop = new Uint8Array(n);   // pop: popularne słowo (bajt 33)
    let len = 0, k = -1;
    const flush = () => { let c = 0; for (let i = 0; i < 10; i++) c = c * 33 + (i < len ? cur[i] : 0); codes[k] = c; };
    for (let p = 0; p < raw.length; p++) { const b = raw[p]; if (b >= 64) { if (k >= 0) flush(); k++; len = b - 64; } else if (b === 33) pop[k] = 1; else cur[len++] = b; }
    if (k >= 0) flush();
    this.codes = codes; this.n = n; this.pop = pop; this.masks = null;
  }
  Dict.prototype.code = function (w) {
    if (w.length < 2 || w.length > 10) return -1;
    let c = 0;
    for (let i = 0; i < 10; i++) { let d = 0; if (i < w.length) { d = IDX[w[i]]; if (!d) return -1; } c = c * 33 + d; }
    return c;
  };
  Dict.prototype.has = function (w) {
    const c = this.code(w); if (c < 0) return false;
    let lo = 0, hi = this.n - 1; const a = this.codes;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (a[m] === c) return true; if (a[m] < c) lo = m + 1; else hi = m - 1; }
    return false;
  };
  Dict.prototype.decode = function (c, out) { // -> długość, cyfry w out
    let r = c, L = 0;
    for (let i = 0; i < 10; i++) { const d = Math.floor(r / POW[i]); r -= d * POW[i]; out[i] = d; if (d) L = i + 1; }
    return L;
  };
  Dict.prototype.buildMasks = function () {
    if (this.masks) return; const m = new Uint32Array(this.n), out = new Uint8Array(10);
    for (let k = 0; k < this.n; k++) { const L = this.decode(this.codes[k], out); let x = 0; for (let i = 0; i < L; i++) x |= 1 << (out[i] - 1); m[k] = x >>> 0; }
    this.masks = m;
  };
  // Wszystkie słowa możliwe do ułożenia z liter (tablica znaków, '?' = dowolna). cb(word) dla każdego.
  Dict.prototype.each = function (letters, cb) {
    this.buildMasks();
    const cnt = new Int8Array(33); let blanks = 0, hm = 0;
    for (const ch of letters) { if (ch === '?') blanks++; else { cnt[IDX[ch]]++; hm |= 1 << (IDX[ch] - 1); } }
    hm >>>= 0; const need = new Int8Array(33), out = new Uint8Array(10), maxL = letters.length;
    for (let k = 0; k < this.n; k++) {
      if (!blanks && (this.masks[k] & ~hm) !== 0) continue;
      const L = this.decode(this.codes[k], out); if (L > maxL) continue;
      need.fill(0); let miss = 0;
      for (let i = 0; i < L; i++) { const d = out[i]; if (++need[d] > cnt[d]) miss++; }
      if (miss > blanks) continue;
      let w = ''; for (let i = 0; i < L; i++) w += ALPHA[out[i] - 1];
      cb(w, this.pop[k]);
    }
  };

  // ---------- losowość ----------
  function rnd(run) { // mulberry32, stan w run.rng
    let t = (run.rng = (run.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const ri = (run, n) => Math.floor(rnd(run) * n);
  const pick = (run, a) => a[ri(run, a.length)];
  function shuffle(run, a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(run, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h | 0; }

  // ---------- treść ----------
  const START_BAG = 'aaaaaeeeeiiiioooozzznnrrwwsscc yyttkkddppmmljłubghąęóśż'.replace(/ /g, '');
  const COMMON = 'aaaaeeeiiiooozzznnrrwwssccyttkkddppmmljłub';
  const MODS = {
    gold: { n: 'Złota', d: 'Wartość litery ×3.' },
    fire: { n: 'Ognista', d: '+1 do mnożnika słowa.' },
    heal: { n: 'Zielona', d: 'Leczy 3 PŻ, gdy jej użyjesz.' },
    stone: { n: 'Kamienna', d: 'Daje 5 pancerza, gdy jej użyjesz.' },
  };
  const endsAny = (w, a) => a.some(s => w.length > s.length && w.endsWith(s));
  const DIGR = ['dź', 'dż', 'sz', 'cz', 'rz', 'dz', 'ch'];
  function digraphs(w) { let n = 0; for (let i = 0; i < w.length - 1; i++) if (DIGR.includes(w[i] + w[i + 1])) { n++; i++; } return n; }
  function consRun(w) { let best = 0, c = 0; for (const ch of w) { if (VOW.has(ch)) c = 0; else best = Math.max(best, ++c); } return best; }

  // score(c, run, fight): c = {w, L, base, mult, x, heal, armor, notes}
  const TAL = {
    ogonek: { n: 'Ogonek', p: 34, d: 'Każda litera z ogonkiem lub kreską (ą ć ę ł ń ó ś ź ż): +5 do sumy.',
      score(c) { const k = [...c.w].filter(ch => DIAC.has(ch)).length; if (k) { c.base += 5 * k; c.notes.push(`Ogonek +${5 * k}`); } } },
    szelest: { n: 'Szelest', p: 36, d: 'Każdy dwuznak (sz, cz, rz, dz, dź, dż, ch): +1,5 do mnożnika.',
      score(c) { const k = digraphs(c.w); if (k) { c.mult += 1.5 * k; c.notes.push(`Szelest +${fmt(1.5 * k)} mn.`); } } },
    chrzaszcz: { n: 'Chrząszcz', p: 32, d: 'Słowa z co najmniej 3 spółgłoskami pod rząd: ×2.',
      score(c) { if (consRun(c.w) >= 3) { c.x *= 2; c.notes.push('Chrząszcz ×2'); } } },
    dopelniacz: { n: 'Dopełniacz', p: 30, d: 'Słowa zakończone na -ów: ×2.',
      score(c) { if (endsAny(c.w, ['ów'])) { c.x *= 2; c.notes.push('Dopełniacz ×2'); } } },
    abstrakcja: { n: 'Abstrakcja', p: 30, d: 'Słowa zakończone na -ość, -ości, -ością, -nie lub -cie: ×3.',
      score(c) { if (endsAny(c.w, ['ość', 'ości', 'ością', 'nie', 'cie'])) { c.x *= 3; c.notes.push('Abstrakcja ×3'); } } },
    bezokolicznik: { n: 'Bezokolicznik', p: 32, d: 'Słowa zakończone na -ć: ×2,5.',
      score(c) { if (endsAny(c.w, ['ć'])) { c.x *= 2.5; c.notes.push('Bezokolicznik ×2,5'); } } },
    zdrobnienie: { n: 'Zdrobnienie', p: 28, d: 'Słowa zakończone na -ek, -ik, -yk, -ka, -ko lub -ki: +2 do mnożnika.',
      score(c) { if (endsAny(c.w, ['ek', 'ik', 'yk', 'ka', 'ko', 'ki'])) { c.mult += 2; c.notes.push('Zdrobnienie +2 mn.'); } } },
    samogloski: { n: 'Samogłoskarz', p: 28, d: 'Każda samogłoska w słowie: +2 do sumy.',
      score(c) { const k = [...c.w].filter(ch => VOW.has(ch)).length; if (k) { c.base += 2 * k; c.notes.push(`Samogłoski +${2 * k}`); } } },
    zwiezlosc: { n: 'Zwięzłość', p: 26, d: 'Słowa 2–4-literowe: +6 do sumy i 4 pancerza.',
      score(c) { if (c.L <= 4) { c.base += 6; c.armor += 4; c.notes.push('Zwięzłość +6'); } } },
    epopeja: { n: 'Epopeja', p: 36, d: 'Słowa od 6 liter: +2 do mnożnika.',
      score(c) { if (c.L >= 6) { c.mult += 2; c.notes.push('Epopeja +2 mn.'); } } },
    lustro: { n: 'Lustro', p: 24, d: 'Palindromy (kajak, potop, oko…): ×6.',
      score(c) { if (c.L >= 3 && [...c.w].reverse().join('') === c.w) { c.x *= 6; c.notes.push('Lustro ×6'); } } },
    inicjal: { n: 'Inicjał', p: 30, d: 'Na początku walki losowana jest litera. Słowa, które się od niej zaczynają: ×2.',
      score(c, run, f) { if (f && c.w[0] === f.initial) { c.x *= 2; c.notes.push('Inicjał ×2'); } } },
    prolog: { n: 'Prolog', p: 30, d: 'Pierwsze słowo w każdej walce: ×3.',
      score(c, run, f) { if (f && f.words === 0) { c.x *= 3; c.notes.push('Prolog ×3'); } } },
    rozped: { n: 'Rozpęd', p: 34, d: 'Każde kolejne słowo w walce: +0,5 do mnożnika (najwyżej +1,5).',
      score(c, run, f) { if (f && f.words) { const k = Math.min(1.5, 0.5 * f.words); c.mult += k; c.notes.push(`Rozpęd +${fmt(k)} mn.`); } } },
    rymopis: { n: 'Rymopis', p: 28, d: 'Słowo rymujące się z poprzednim (ta sama ostatnia litera): ×2.',
      score(c, run, f) { if (f && f.last && f.last.slice(-1) === c.w.slice(-1)) { c.x *= 2; c.notes.push('Rym ×2'); } } },
    kolekcjoner: { n: 'Kolekcjoner', p: 32, d: 'Każde nowe słowo od 6 liter w tej wyprawie daje na stałe +1 do sumy wszystkich słów (najwyżej +5).',
      score(c, run) { const k = Math.min(5, run.collect); if (k) { c.base += k; c.notes.push(`Kolekcja +${k}`); } } },
    alchemik: { n: 'Alchemik', p: 30, d: 'Złote płytki mnożą wartość ×5 zamiast ×3.' },
    pijawka: { n: 'Pijawka', p: 30, d: 'Leczysz się o 15% zadanych obrażeń.' },
    dlon: { n: 'Szeroka dłoń', p: 38, d: '+1 płytka w ręce.' },
    gumka: { n: 'Gumka', p: 22, d: '+1 wymiana liter w każdej walce.' },
    kalamarz: { n: 'Kałamarz', p: 20, d: '+6 atramentu po każdej walce.' },
    plaster: { n: 'Plaster', p: 22, d: 'Po każdej walce leczysz 6 PŻ.' },
  };
  const TAL_MAX = 6;
  const talMax = run => TAL_MAX + (run.slot ? 1 : 0);   // run.slot: dokupiona siódma przegródka
  const BIND = 3;   // Oprawa (run.bound): premia do sumy, gdy talizman zadziała
  const canBind = run => run.talismans.filter(id => TAL[id].score && !(run.bound || []).includes(id));
  // Duety: gdy masz oba talizmany z pary (t), działa dodatkowa premia. Każdy talizman należy najwyżej do jednego duetu.
  const diacs = w => [...w].filter(ch => DIAC.has(ch)).length;
  const DUETS = [
    { t: ['szelest', 'chrzaszcz'], n: 'Szczebrzeszyn', d: 'Słowa z dwuznakiem: ×1,5.',
      score(c) { if (digraphs(c.w)) { c.x *= 1.5; c.notes.push('Szczebrzeszyn ×1,5'); } } },
    { t: ['bezokolicznik', 'abstrakcja'], n: 'Odsłownik', d: 'Słowa zakończone na -ć, -nie lub -cie: +8 do sumy.',
      score(c) { if (endsAny(c.w, ['ć', 'nie', 'cie'])) { c.base += 8; c.notes.push('Odsłownik +8'); } } },
    { t: ['ogonek', 'dopelniacz'], n: 'Fleksja', d: 'Słowa z co najmniej dwiema literami z ogonkiem lub kreską: ×2.',
      score(c) { if (diacs(c.w) >= 2) { c.x *= 2; c.notes.push('Fleksja ×2'); } } },
    { t: ['zwiezlosc', 'zdrobnienie'], n: 'Fraszka', d: 'Słowa 2–4-literowe: +3 do sumy.',
      score(c) { if (c.L <= 4) { c.base += 3; c.notes.push('Fraszka +3'); } } },
    { t: ['epopeja', 'samogloski'], n: 'Heksametr', d: 'Słowa z co najmniej 3 samogłoskami: +1 do mnożnika.',
      score(c) { if ([...c.w].filter(ch => VOW.has(ch)).length >= 3) { c.mult += 1; c.notes.push('Heksametr +1 mn.'); } } },
    { t: ['rymopis', 'lustro'], n: 'Refren', d: 'Rym z poprzednim słowem leczy 5 PŻ i daje 5 pancerza.',
      score(c, run, f) { if (f && f.last && f.last.slice(-1) === c.w.slice(-1)) { c.heal += 5; c.armor += 5; c.notes.push('Refren +5 PŻ'); } } },
    { t: ['alchemik', 'kalamarz'], n: 'Złoty atrament', d: 'Każda złota płytka w słowie: +0,5 do mnożnika.',
      score(c) { if (c.gold) { c.mult += c.gold / 2; c.notes.push(`Złoty atrament +${fmt(c.gold / 2)} mn.`); } } },
    { t: ['inicjal', 'prolog'], n: 'Incipit', d: 'Pierwsze słowo w każdej walce daje 10 pancerza.',
      score(c, run, f) { if (f && f.words === 0) { c.armor += 10; c.notes.push('Incipit +10 pancerza'); } } },
  ];
  const duetOf = id => DUETS.find(d => d.t.includes(id));
  const partnerOf = id => { const d = duetOf(id); return d ? d.t.find(x => x !== id) : null; };
  const activeDuets = run => DUETS.filter(d => d.t.every(id => run.talismans.includes(id)));

  const SCROLLS = {
    moc: { n: 'Zwój mocy', d: 'Następne słowo zadaje ×2 obrażeń.' },
    tarcza: { n: 'Zwój tarczy', d: '+12 pancerza przed najbliższym atakiem.' },
    leczenie: { n: 'Zwój leczenia', d: 'Leczy 15 PŻ.' },
    ogien: { n: 'Zwój ognia', d: 'Od razu zadaje wrogowi 10 obrażeń (+6 w każdym kolejnym rozdziale), z pominięciem pancerza.' },
    cisza: { n: 'Zwój ciszy', d: 'Wróg pomija swoją najbliższą akcję.' },
    tasowanie: { n: 'Zwój tasowania', d: 'Wymienia całą rękę bez zużycia wymiany.' },
    wglad: { n: 'Zwój wglądu', d: 'Pokazuje najlepsze słowo z ręki.' },
  };
  const SCROLL_MAX = 3;
  const CLASSES = {
    kaligrafia: { n: 'Kaligrafia', d: 'Zrównoważony początek. Ognista płytka w worku i Zwój mocy.', hp: 56, tal: [], mods: { fire: 1 }, scrolls: ['moc'] },
    poezja: { n: 'Poezja', d: 'Talizman Rymopis, więcej samogłosek, dwie zielone płytki (leczą) i Zwój tasowania.', hp: 60, tal: ['rymopis'], extra: 'aeoi', mods: { heal: 2 }, scrolls: ['tasowanie'] },
    gramatyka: { n: 'Gramatyka', d: 'Odmiana to broń. Talizman Dopełniacz, dodatkowe Ó i W, więcej życia.', hp: 66, tal: ['dopelniacz'], extra: 'ów', scrolls: [] },
    alchemia: { n: 'Alchemia', d: 'Talizman Alchemik i trzy złote płytki (×5 wartości).', hp: 58, tal: ['alchemik'], mods: { gold: 3 }, scrolls: ['leczenie'], lock: 'byk' },
  };

  // Poziomy trudności (run.pen). Każdy wiersz zawiera też utrudnienia poprzednich; d opisuje tylko to, co dochodzi.
  // hp, atk – mnożniki wrogów; ink – atrament po walce; heal – PŻ po walce; rest – odpoczynek w Czytelni
  const PENS = [
    { n: 'Zwykła wyprawa', d: 'Bez utrudnień.', hp: 1, atk: 1, ink: 1, heal: 6, rest: 0.3 },
    { n: 'Pióro I', d: 'Wrogowie mają o 10% więcej PŻ.', hp: 1.1, atk: 1, ink: 1, heal: 6, rest: 0.3 },
    { n: 'Pióro II', d: 'O 25% mniej atramentu po walce.', hp: 1.1, atk: 1, ink: 0.75, heal: 6, rest: 0.3 },
    { n: 'Pióro III', d: 'Słabszy odpoczynek: 3 PŻ po walce (zamiast 6) i 20% w Czytelni (zamiast 30%).', hp: 1.1, atk: 1, ink: 0.75, heal: 3, rest: 0.2 },
    { n: 'Pióro IV', d: 'Ataki i osłony wrogów są o 15% silniejsze.', hp: 1.1, atk: 1.15, ink: 0.75, heal: 3, rest: 0.2 },
    { n: 'Pióro V', d: 'Wrogowie mają o 25% więcej PŻ (zamiast 10%).', hp: 1.25, atk: 1.15, ink: 0.75, heal: 3, rest: 0.2 },
  ];
  const penOf = run => PENS[run.pen] || PENS[0];   // starsze zapisy nie mają pola pen

  // Wrogowie: pattern = zamiary po kolei; passive opisuje zasadę. Zamiary poza atk/def nakładają utrudnienie (f.curse):
  // ['cut', n] – następne słowo liczy się jak o n liter krótsze; ['end', n] – n następnych słów z zakazaną ostatnią literą zadaje połowę.
  const ENEMIES = {
    literowka: { n: 'Literówka', hp: 36, pat: [['atk', 3], ['atk', 4], ['def', 6], ['atk', 4]], pass: 'Zwykła pomyłka. Nic szczególnego.' },
    kleks: { n: 'Kleks', hp: 40, pat: [['atk', 2], ['atk', 6]], pass: 'Co turę zakleja jedną płytkę w ręce. Zaklejonej nie da się użyć.', blot: 1 },
    chochlik: { n: 'Chochlik drukarski', hp: 38, pat: [['atk', 4], ['atk', 4], ['atk', 5]], pass: 'Co turę podmienia literę na jednej płytce w ręce (do końca walki).', swap: 1 },
    byk: { n: 'Byk ortograficzny', hp: 70, boss: 1, pat: [['atk', 5], ['atk', 5], ['def', 10], ['atk', 11]], pass: 'Słowa krótsze niż 4 litery nie zadają mu obrażeń.', minLen: 4 },
    dyktando: { n: 'Dyktando', hp: 64, boss: 1, pat: [['atk', 5], ['atk', 6], ['def', 8], ['atk', 9]], pass: 'Co turę dyktuje literę z twojej ręki. Słowa bez niej zadają połowę obrażeń.', dict: 1 },
    cenzor: { n: 'Cenzor', hp: 66, pat: [['atk', 7], ['atk', 8], ['def', 10]], pass: 'Wybiera zakazaną literę. Słowa z nią zadają połowę obrażeń.', ban: 1 },
    echo: { n: 'Echo', hp: 60, pat: [['atk', 7], ['atk', 9]], pass: 'Odbija w ciebie 20% zadanych mu obrażeń.', reflect: 0.2 },
    purysta: { n: 'Purysta językowy', hp: 68, pat: [['atk', 7], ['end', 2], ['atk', 7], ['atk', 10]], pass: 'Słowa bez polskich znaków (ą ć ę ł ń ó ś ź ż) zadają o 30% mniej.', pure: 1 },
    redaktor: { n: 'Redaktor naczelny', hp: 120, boss: 1, pat: [['atk', 8], ['cut', 2], ['atk', 9], ['def', 12], ['atk', 13]], pass: '„Za krótko!” Każde słowo krótsze niż 5 liter leczy go o 6 PŻ.', short: [5, 6] },
    plagiator: { n: 'Plagiator', hp: 135, boss: 1, pat: [['atk', 9], ['atk', 11], ['def', 12], ['atk', 14]], pass: '„To już moje!” Litery z twojego poprzedniego słowa są warte 0 pkt.', copycat: 1 },
    tautolog: { n: 'Tautolog', hp: 122, pat: [['atk', 9], ['end', 2], ['atk', 11], ['def', 16]], pass: 'Nie przyjmuje słów, które padły już w tej wyprawie.', runBan: 1 },
    zecer: { n: 'Zecer', hp: 127, pat: [['atk', 10], ['atk', 12], ['cut', 2]], pass: 'Rozsypał czcionki: masz o jedną płytkę mniej w ręce.', hand: -1 },
    grafoman: { n: 'Grafoman', hp: 127, pat: [['atk', 6]], pass: 'Rozpisuje się: każdy jego atak jest o 2 silniejszy od poprzedniego.', rage: 2 },
    przecinek: { n: 'Przecinek', hp: 32, pat: [['atk', 2, 2], ['atk', 2, 2], ['def', 5]], pass: 'Wtrąca się: każdy jego atak trafia dwa razy.' },
    anglicyzm: { n: 'Anglicyzm', hp: 64, pat: [['atk', 8], ['atk', 8], ['def', 10]], pass: '„Sorry, nie rozumiem.” Słowa z polskimi znakami (ą ć ę ł ń ó ś ź ż) zadają o 30% mniej.', anti: 1 },
    pleonazm: { n: 'Pleonazm', hp: 125, pat: [['atk', 6, 2], ['def', 14], ['atk', 7, 2]], pass: 'Powtarza się dwa razy: każdy atak trafia podwójnie.' },
    kaligraf: { n: 'Kaligraf', hp: 58, elite: 1, pat: [['atk', 5], ['def', 8], ['atk', 8]], pass: 'Ceni tylko długie, piękne słowa. Słowa krótsze niż 5 liter zadają połowę obrażeń.', halfBelow: 5 },
    zapozyczenie: { n: 'Zapożyczenie', hp: 54, elite: 1, pat: [['atk', 5], ['atk', 6], ['def', 7]], pass: 'Co turę pożycza jedną płytkę z twojej ręki i oddaje dopiero po walce.', steal: 1 },
    korektor: { n: 'Korektor w płynie', hp: 56, elite: 1, pat: [['atk', 6], ['atk', 6], ['def', 8], ['atk', 7]], pass: 'Co turę zamalowuje jedną płytkę w ręce: do końca walki jest warta 0 pkt.', zero: 1 },
    cudzyslow: { n: 'Cudzysłów', hp: 46, elite: 1, pat: [['atk', 5], ['atk', 7], ['def', 8]], pass: '„Tak zwane” słowa. Pierwsza i ostatnia litera słowa są warte 0 pkt.', quote: 1 },
    palimpsest: { n: 'Palimpsest', hp: 49, elite: 1, pat: [['atk', 5], ['atk', 6], ['def', 6], ['atk', 8]], pass: 'Zapisuje się od nowa: po każdej turze odzyskuje 8% maks. PŻ.', regen: 0.08 },
    wielokropek: { n: 'Wielokropek', hp: 58, elite: 1, pat: [['atk', 3], ['def', 8], ['atk', 17]], pass: 'Zawiesza głos… a potem uderza z całej siły. Co trzeci ruch to potężny cios.' },
    kartka: { n: 'Biała kartka', hp: 211, boss: 1, pat: [['atk', 11], ['atk', 12], ['def', 18], ['atk', 18]], pass: 'Co dwie tury odbiera ci jedną płytkę z ręki (najmniej 5).', shrink: 1 },
    krytyk: { n: 'Krytyk literacki', hp: 290, boss: 1, pat: [['atk', 15], ['cut', 2], ['atk', 18], ['def', 20], ['atk', 24]], pass: '„To już było.” Kolejne słowo na tę samą literę zadaje połowę obrażeń.', bored: 1 },
  };
  const CHAPTERS = [
    { n: 'Rozdział I · Brudnopis', pool: ['literowka', 'kleks', 'chochlik', 'przecinek'], bosses: ['byk', 'dyktando'] },
    { n: 'Rozdział II · Korekta', pool: ['cenzor', 'echo', 'purysta', 'anglicyzm'], bosses: ['redaktor', 'plagiator'] },
    { n: 'Rozdział III · Rękopis', pool: ['tautolog', 'zecer', 'grafoman', 'pleonazm'], bosses: ['kartka', 'krytyk'] },
  ];
  const ELITES = ['kaligraf', 'zapozyczenie', 'korektor', 'cudzyslow', 'palimpsest', 'wielokropek'];
  const ELITE_HP = [1, 1.8, 2.6], ELITE_ATK = [1, 1.4, 1.7];
  const NODES = ['fight', 'elite', 'event', 'shop', 'rest', 'boss'];
  const NODE_NAMES = { fight: 'Walka', elite: 'Elita', event: 'Wydarzenie', shop: 'Kram', rest: 'Czytelnia', boss: 'Boss' };
  const MAP_ROWS = 6, MAP_COLS = 4; // rzędy 0..5, potem boss

  // Wyprawa dnia: każda mapa i każde pole mają własne ziarno, więc przebieg walk nie zmienia dalszej drogi.
  function reseed(run, ...at) { if (run.daily) run.rng = hashStr([run.seed, run.chapter, ...at].join(':')); }
  const dailyClass = seed => pick({ rng: hashStr(seed + ':ścieżka') }, Object.keys(CLASSES));   // jedna ścieżka dnia dla wszystkich

  // ---------- mapa ----------
  function genMap(run) {
    reseed(run);
    const rows = Array.from({ length: MAP_ROWS }, () => []); // rows[r][c] = {type, next:Set}
    const node = (r, c) => (rows[r][c] = rows[r][c] || { c, type: null, next: [] });
    const crosses = (r, a, b) => rows[r].some(n => n && n.next.some(nb => (n.c < a && nb > b) || (n.c > a && nb < b)));
    const starts = shuffle(run, [0, 1, 2, 3]);
    for (let pth = 0; pth < 4; pth++) {
      let c = pth < 3 ? starts[pth] : ri(run, MAP_COLS);
      for (let r = 0; r < MAP_ROWS; r++) {
        const n = node(r, c);
        if (r === MAP_ROWS - 1) break;
        const opts = shuffle(run, [c - 1, c, c + 1].filter(x => x >= 0 && x < MAP_COLS && !crosses(r, c, x)));
        const nc = opts.length ? opts[0] : c;
        if (!n.next.includes(nc)) n.next.push(nc);
        c = nc;
      }
    }
    const W = [null, { fight: 6, event: 4 }, { fight: 45, event: 30, shop: 25 }, { fight: 35, elite: 25, event: 20, shop: 20 }, { fight: 40, elite: 30, event: 30 }];
    const roll = w => { let t = 0; for (const k in w) t += w[k]; let x = rnd(run) * t; for (const k in w) if ((x -= w[k]) < 0) return k; return 'fight'; };
    rows.forEach((row, r) => row.forEach(n => { if (n) n.type = r === 0 ? 'fight' : r === MAP_ROWS - 1 ? 'rest' : roll(W[r]); }));
    rows.forEach((row, r) => row.forEach(n => { if (n && r < MAP_ROWS - 1) n.next.forEach(c => { const m = rows[r + 1][c]; if (m && m.type === n.type && (n.type === 'elite' || n.type === 'shop')) m.type = r + 1 === 1 ? 'fight' : 'event'; }); }));
    const all = (r1, r2) => rows.slice(r1, r2 + 1).flat().filter(Boolean);
    // Co najmniej dwa Kramy w rozdziale, nigdy jeden zaraz po drugim; drugi najchętniej w tym samym rzędzie, czyli na innej drodze.
    const linked = (r, n) => [...(rows[r - 1] || []).filter(m => m && m.next.includes(n.c)), ...n.next.map(c => rows[r + 1][c])].some(m => m && m.type === 'shop');
    for (let k = all(2, 3).filter(n => n.type === 'shop').length; k < 2; k++) {   // rzędy 1 i 4 tylko z braku miejsca w 2 i 3
      const spots = rs => rs.flatMap(r => rows[r].filter(n => n && n.type !== 'shop' && !linked(r, n)).map(n => ({ n, side: rows[r].some(m => m && m.type === 'shop') })));
      const mid = spots([2, 3]), free = mid.length ? mid : spots([1, 4]);
      const best = free.some(x => x.side) ? free.filter(x => x.side) : free;
      if (best.length) pick(run, best).n.type = 'shop';
    }
    if (!all(3, 4).some(n => n.type === 'elite')) pick(run, all(3, 4).filter(n => n.type !== 'shop')).type = 'elite';
    return rows.map(row => row.map(n => n ? { c: n.c, type: n.type, next: n.next.sort() } : null));
  }
  function mapNode(run, r = run.row, c = run.col) { return r >= MAP_ROWS ? { type: 'boss', c: 1.5, next: [] } : (run.map[r] || [])[c]; }
  function available(run) {
    if (run.row < 0) return run.map[0].map((n, c) => n ? c : -1).filter(c => c >= 0).map(c => [0, c]);
    if (run.row === MAP_ROWS - 1) return [[MAP_ROWS, 0]];
    if (run.row >= MAP_ROWS) return [];
    return mapNode(run).next.map(c => [run.row + 1, c]);
  }
  function enterNode(run, r, c) {
    if (!available(run).some(([a, b]) => a === r && b === c)) return false;
    run.row = r; run.col = c; run.visited.push([r, c]); reseed(run, r, c);
    const t = mapNode(run).type;
    run.fight = null; run.offer = null; run.shop = null; run.event = null;
    if (t === 'shop') { run.rolls = 0; run.shop = makeShop(run); run.screen = 'shop'; }
    else if (t === 'event') startEvent(run, pickEvent(run));
    else if (t === 'rest') startEvent(run, 'czytelnia');
    else startFight(run);
    return true;
  }

  function fmt(x) { return String(Math.round(x * 100) / 100).replace('.', ','); }

  // ---------- wyprawa ----------
  function newRun(seed, daily, cls, pen) {
    if (daily) cls = dailyClass(seed);
    const C = CLASSES[cls] || CLASSES.kaligrafia;
    const run = { v: 2, seed, daily: !!daily, pen: !daily && PENS[pen] ? +pen : 0, cls: CLASSES[cls] ? cls : 'kaligrafia', rng: hashStr(String(seed)), hpMax: C.hp, hp: C.hp, scrolls: C.scrolls.slice(), ink: 0, nextId: 1, bag: [], talismans: [],
      chapter: 0, row: -1, col: 0, map: null, visited: [], eventsSeen: [], collect: 0, collected: [], usedRun: [], removePrice: 10,
      stats: { dmg: 0, words: 0, best: null, longest: '', elites: 0 }, screen: 'map', fight: null, offer: null, shop: null, result: null };
    for (const ch of START_BAG + (C.extra || '')) run.bag.push({ id: run.nextId++, ch, mod: null });
    for (const [m, n] of Object.entries(C.mods || {})) shuffle(run, run.bag.filter(t => !t.mod && 'aeiozn'.includes(t.ch))).slice(0, n).forEach(t => (t.mod = m));
    run.talismans = C.tal.slice();
    run.map = genMap(run);
    return run;
  }
  const has = (run, id) => run.talismans.includes(id);
  const handSize = (run, f) => { let n = 8 + (has(run, 'dlon') ? 1 : 0); if (f) { n += ENEMIES[f.enemy.key].hand || 0; n -= f.shrunk || 0; } return Math.max(5, n); };
  // Boss rozdziału wynika z ziarna wyprawy, żeby mapa mogła go pokazać z góry.
  const bossOf = run => pick({ rng: hashStr(run.seed + ':boss:' + run.chapter) }, CHAPTERS[run.chapter].bosses);
  const nodeType = run => (mapNode(run) || { type: 'fight' }).type;

  function startFight(run) {
    const ch = CHAPTERS[run.chapter], nt = nodeType(run), boss = nt === 'boss', elite = nt === 'elite';
    const met = run.elitesMet || [], fresh = ELITES.filter(k => !met.includes(k));   // elity nie powtarzają się, dopóki są nowe
    const pool = elite ? (fresh.length ? fresh : ELITES) : ch.pool;
    let key = boss ? bossOf(run) : pick(run, pool);
    if (!boss && run.lastEnemy === key) key = pick(run, pool);
    run.lastEnemy = key; if (elite) run.elitesMet = [...met, key];
    const E = ENEMIES[key];
    const P = penOf(run), hpS = P.hp * (elite ? ELITE_HP[run.chapter] : 1), atkS = P.atk * (elite ? ELITE_ATK[run.chapter] : 1), hp = Math.round(E.hp * hpS);
    const f = { enemy: { key, hp, hpMax: hp, armor: 0, step: 0, rage: 0, atkS, elite: !!elite }, stolen: [], zero: [], hpStart: run.hp, power: 0, silenced: false, draw: shuffle(run, run.bag.map(t => t.id)), hand: [], discard: [],
      used: [], words: 0, turn: 0, exch: 2 + (has(run, 'gumka') ? 1 : 0), armor: 0, last: null, initial: pick(run, [...'pskwzmdbortngc']),
      ban: E.ban ? pick(run, [...'aeiozn']) : null, blot: null, tmp: {}, shrunk: 0, log: [] };
    run.fight = f; run.screen = 'fight';
    drawUp(run);
    turnStart(run);
    return f;
  }
  const tileById = (run, id) => run.bag.find(t => t.id === id);
  function tileCh(run, id) { const f = run.fight; return (f && f.tmp[id]) || tileById(run, id).ch; }
  function drawUp(run) {
    const f = run.fight, n = handSize(run, f);
    while (f.hand.length > n) f.discard.push(f.hand.pop());
    while (f.hand.length < n) {
      if (!f.draw.length) { if (!f.discard.length) break; f.draw = shuffle(run, f.discard); f.discard = []; }
      f.hand.push(f.draw.pop());
    }
  }
  function turnStart(run) {
    const f = run.fight, E = ENEMIES[f.enemy.key];
    f.blot = null; f.fx = [];
    if (E.dict) f.need = pick(run, f.hand.map(id => tileCh(run, id)).filter(ch => ch !== '#' && ch !== '?')) || null;
    if (E.blot && f.hand.length) { f.blot = pick(run, f.hand); f.fx.push({ t: 'blot', id: f.blot }); }
    if (E.steal && f.hand.length > 3) { const cand = f.hand.filter(id => id !== f.blot); const id = pick(run, cand); f.hand.splice(f.hand.indexOf(id), 1); f.stolen.push(id); f.fx.push({ t: 'steal', id, ch: tileCh(run, id) }); f.log.push(`Zapożyczenie pożyczyło ${tileCh(run, id).toUpperCase()}.`); }
    if (E.zero) { const cand = f.hand.filter(id => !f.zero.includes(id)); if (cand.length) { const id = pick(run, cand); f.zero.push(id); f.fx.push({ t: 'zero', id }); } }
    if (E.swap && f.turn > 0 && f.hand.length) { const id = pick(run, f.hand); const old = tileCh(run, id); let nw = pick(run, [...COMMON]); if (nw === old) nw = pick(run, [...COMMON]); f.tmp[id] = nw; f.fx.push({ t: 'swap', id, from: old, to: nw }); f.log.push(`Chochlik zmienił ${old.toUpperCase()} na ${nw.toUpperCase()}.`); }
  }
  function intent(run) {
    const f = run.fight, E = ENEMIES[f.enemy.key], s = f.enemy.atkS || 1; const [t, v, n] = E.pat[f.enemy.step % E.pat.length];
    if (f.silenced) return { t: 'skip', v: 0, n: 1 };
    if (t === 'cut' || t === 'end') return { t, v, n: 1 };
    return { t, v: Math.round((t === 'atk' ? v + f.enemy.rage : v) * s), n: n || 1 };
  }

  // Płytka warta 0 pkt: zamalowana przez Korektora albo z literą, którą przywłaszczył Plagiator.
  function worthless(run, id, ch) { const f = run.fight; return !!f && ((f.zero || []).includes(id) || !!(ENEMIES[f.enemy.key].copycat && f.last && f.last.includes(ch))); }
  // sel: [{id, ch}] – ch istotne dla płytek '?'
  function selWord(run, sel) { return sel.map(s => s.ch).join(''); }
  function evaluate(run, sel) {
    const f = run.fight, E = ENEMIES[f.enemy.key];
    const w = selWord(run, sel), L = w.length;
    const c = { w, L, base: 0, mult: LEN_MULT[Math.min(L, MAXLEN)] || 0, x: 1, gold: sel.filter(s => tileById(run, s.id).mod === 'gold').length, heal: 0, armor: 0, notes: [], steps: [], ok: false, why: '' };
    // steps: przebieg liczenia do animacji (litery, mnożnik długości, talizmany, wróg)
    const c0 = c.mult; let fire = 0;
    sel.forEach((s, i) => {
      const t = tileById(run, s.id); let v = t.ch === '?' ? 0 : VAL[s.ch] || 0;
      if (t.mod === 'gold') v *= has(run, 'alchemik') ? 5 : 3;
      if (worthless(run, s.id, s.ch) || (E.quote && (i === 0 || i === sel.length - 1))) v = 0;
      c.base += v;
      if (t.mod === 'fire') { c.mult += 1; fire++; }
      if (t.mod === 'heal') c.heal += 3;
      if (t.mod === 'stone') c.armor += 5;
      c.steps.push({ t: 'tile', i, v, mod: t.mod, base: c.base });
    });
    c.steps.push({ t: 'len', L, mult: c.mult, fire });
    const snap = (src, n0) => { if (c.notes.length > n0) c.steps.push({ t: 'mod', src, text: c.notes[c.notes.length - 1], base: c.base, mult: c.mult, x: c.x }); };
    for (const id of run.talismans) { const n0 = c.notes.length; TAL[id].score && TAL[id].score(c, run, f); snap(id, n0);
      if (c.notes.length > n0 && (run.bound || []).includes(id)) { const n1 = c.notes.length; c.base += BIND; c.notes.push(`Oprawa +${BIND}`); snap(id, n1); } }
    for (const d of activeDuets(run)) { const n0 = c.notes.length; d.score(c, run, f); snap(d.t[0], n0); }
    let n0 = c.notes.length;
    const cu = f && f.curse;
    if (cu && cu.t === 'cut') { const less = c0 - (LEN_MULT[Math.max(2, Math.min(L, MAXLEN) - cu.v)] || 0); if (less > 0) { c.mult -= less; c.notes.push(`Skrót −${fmt(less)} mn.`); snap('enemy', n0); } }
    if (cu && cu.t === 'end' && w.endsWith(cu.ch)) { c.x *= 0.5; c.notes.push(`Zakaz „-${cu.ch}” ×0,5`); snap('enemy', n0); }
    n0 = c.notes.length;
    if (E.minLen && L < E.minLen) { c.x = 0; c.notes.push('Byk: za krótkie'); snap('enemy', n0); }
    n0 = c.notes.length;
    if (E.ban && w.includes(f.ban)) { c.x *= 0.5; c.notes.push(`Cenzor ×0,5`); snap('enemy', n0); }
    n0 = c.notes.length;
    if (E.dict && f.need && !w.includes(f.need)) { c.x *= 0.5; c.notes.push('Dyktando ×0,5'); snap('enemy', n0); }
    n0 = c.notes.length;
    if (E.bored && f.used.some(u => u[0] === w[0])) { c.x *= 0.5; c.notes.push('Krytyk ×0,5'); snap('enemy', n0); }
    n0 = c.notes.length;
    if (E.anti && [...w].some(ch => DIAC.has(ch))) { c.x *= 0.7; c.notes.push('Anglicyzm ×0,7'); snap('enemy', n0); }
    n0 = c.notes.length;
    if (E.halfBelow && L < E.halfBelow) { c.x *= 0.5; c.notes.push('Kaligraf ×0,5'); snap('enemy', n0); }
    n0 = c.notes.length;
    if (f && f.power) { c.x *= 2; c.notes.push('Zwój mocy ×2'); snap('scroll', n0); }
    n0 = c.notes.length;
    if (E.pure && ![...w].some(ch => DIAC.has(ch))) { c.x *= 0.7; c.notes.push('Purysta ×0,7'); snap('enemy', n0); }
    c.dmg = Math.round(c.base * c.mult * c.x);
    if (L < 2) c.why = '';
    else if (sel.some(s => s.ch === '?')) c.why = 'Wybierz literę dla płytki „?”.';
    else if (sel.some(s => s.ch === '#')) c.why = 'Kleks nie jest literą. Wymień go albo wyrzuć z worka.';
    else if (!G.dict || !G.dict.has(w)) c.why = 'Nie ma takiego słowa w słowniku.';
    else if (f.used.includes(w)) c.why = 'To słowo było już w tej walce.';
    else if (E.runBan && run.usedRun.includes(w)) c.why = 'Tautolog: to słowo padło już w tej wyprawie.';
    else if (sel.some(s => s.id === f.blot)) c.why = 'Zaklejonej płytki nie można użyć.';
    else c.ok = true;
    return c;
  }
  function hurtPlayer(run, n) {
    const f = run.fight; const a = Math.min(f.armor, n); f.armor -= a; const d = n - a; run.hp = Math.max(0, run.hp - d); return d;
  }
  const guardOf = c => Math.round(c.dmg * GUARD);
  // Zwraca zdarzenia do animacji. guard: Osłona – zamiast obrażeń pancerz.
  function play(run, sel, guard) {
    const f = run.fight, E = ENEMIES[f.enemy.key], en = f.enemy;
    const c = evaluate(run, sel); if (!c.ok) return null;
    const ev = { word: c.w, dmg: c.dmg, guard: !!guard, notes: c.notes, steps: c.steps, base: c.base, mult: c.mult, x: c.x, prevBest: run.stats.best ? run.stats.best.dmg : 0, armorGain: c.armor, hit: 0, blocked: 0, taken: 0, heal: 0, win: false, lose: false };
    // obrażenia albo osłona
    if (guard) { const g = guardOf(c); c.armor += g; ev.armorGain = c.armor; ev.guardArmor = g; }
    const blocked = guard ? 0 : Math.min(en.armor, c.dmg); en.armor -= blocked; const hit = guard ? 0 : c.dmg - blocked;
    en.hp = Math.max(0, en.hp - hit); ev.hit = hit; ev.blocked = blocked;
    f.armor += c.armor;
    let heal = c.heal + (has(run, 'pijawka') ? Math.round(hit * 0.15) : 0);
    if (heal) { const h0 = run.hp; run.hp = Math.min(run.hpMax, run.hp + heal); ev.heal = run.hp - h0; }
    if (E.reflect && hit) { const r = Math.round(hit * E.reflect); ev.reflect = hurtPlayer(run, r); }
    if (E.short && c.L < E.short[0] && en.hp > 0) { en.hp = Math.min(en.hpMax, en.hp + E.short[1]); ev.enemyHeal = E.short[1]; }
    // statystyki
    run.stats.dmg += hit; run.stats.words++;
    if (!guard && (!run.stats.best || c.dmg > run.stats.best.dmg)) run.stats.best = { w: c.w, dmg: c.dmg };
    if (c.L > run.stats.longest.length) run.stats.longest = c.w;
    if (c.L >= 6 && has(run, 'kolekcjoner') && !run.collected.includes(c.w)) { run.collected.push(c.w); run.collect++; }
    f.used.push(c.w); if (!run.usedRun.includes(c.w)) run.usedRun.push(c.w);
    f.words++; f.last = c.w; f.power = 0;
    if (f.curse && --f.curse.left <= 0) f.curse = null;
    for (const s of sel) { f.hand.splice(f.hand.indexOf(s.id), 1); f.discard.push(s.id); }
    f.log.push(guard ? `${c.w.toUpperCase()}: osłona, +${c.armor} pancerza.` : `${c.w.toUpperCase()}: ${hit} obrażeń${blocked ? ` (${blocked} zablokował pancerz)` : ''}.`);
    if (en.hp <= 0) { ev.win = true; winFight(run); return ev; }
    if (run.hp <= 0) { ev.lose = true; lose(run); return ev; }
    enemyAct(run, ev);
    return ev;
  }
  function enemyAct(run, ev) {
    const f = run.fight, E = ENEMIES[f.enemy.key], en = f.enemy, it = intent(run);
    en.armor = 0; ev.intent = it;
    if (f.silenced) { f.silenced = false; ev.intent = { t: 'skip', v: 0, n: 1 }; f.log.push('Wróg oniemiał i pominął turę.'); }
    else if (it.t === 'atk') {
      ev.hits = []; ev.taken = 0; ev.absorbed = 0;
      for (let i = 0; i < it.n; i++) { const taken = hurtPlayer(run, it.v); ev.hits.push({ taken, absorbed: it.v - taken }); ev.taken += taken; ev.absorbed += it.v - taken; }
      f.log.push(`${E.n} atakuje: −${ev.taken} PŻ${ev.absorbed ? ` (${ev.absorbed} zatrzymał pancerz)` : ''}.`);
      if (E.rage) en.rage += E.rage;
    }
    else if (it.t === 'def') { en.armor = it.v; ev.enemyArmor = it.v; f.log.push(`${E.n} osłania się: ${it.v} pancerza.`); }
    else if (it.t === 'cut') { f.curse = { t: 'cut', v: it.v, left: 1 }; f.log.push(`${E.n}: następne słowo liczy się jak o ${it.v} litery krótsze.`); }
    else if (it.t === 'end') { f.curse = { t: 'end', ch: pick(run, [...'aeiyo']), left: it.v }; f.log.push(`${E.n}: zakazana końcówka -${f.curse.ch}.`); }
    f.armor = 0; en.step++; f.turn++;
    if (E.shrink && f.turn % 2 === 0 && handSize(run, f) > 5) { f.shrunk++; ev.shrink = true; f.log.push('Biała kartka zabrała ci jedną płytkę z ręki.'); }
    if (E.regen && en.hp < en.hpMax) { const h0 = en.hp; en.hp = Math.min(en.hpMax, en.hp + Math.round(en.hpMax * E.regen)); ev.regen = en.hp - h0; f.log.push(`${E.n} odzyskuje ${ev.regen} PŻ.`); }
    if (run.hp <= 0) { ev.lose = true; lose(run); return; }
    drawUp(run); turnStart(run);
  }
  // Bez wymian w zapasie: „Przeczekaj” – płytki idą na stos odrzuconych, a wróg wykonuje swój ruch. Zwraca wtedy zdarzenia.
  function exchange(run, ids) {
    const f = run.fight; if (f.done) return false;
    if (!ids.length) ids = f.hand.slice();
    for (const id of ids) { f.hand.splice(f.hand.indexOf(id), 1); f.discard.push(id); }
    if (f.exch <= 0) { const ev = { pass: true }; f.log.push('Przeczekujesz turę.'); enemyAct(run, ev); return ev; }
    f.exch--; drawUp(run);
    if (f.blot && !f.hand.includes(f.blot)) f.blot = null;
    return true;
  }
  function useScroll(run, i) {
    const f = run.fight, id = run.scrolls[i]; if (!f || f.done || !id) return null;
    const en = f.enemy, ev = { scroll: id };
    run.scrolls.splice(i, 1);
    if (id === 'moc') f.power = 1;
    else if (id === 'tarcza') { f.armor += 12; ev.armor = 12; }
    else if (id === 'leczenie') { const h0 = run.hp; run.hp = Math.min(run.hpMax, run.hp + 15); ev.heal = run.hp - h0; }
    else if (id === 'cisza') f.silenced = true;
    else if (id === 'tasowanie') { const ids = f.hand.slice(); for (const t of ids) { f.hand.splice(f.hand.indexOf(t), 1); f.discard.push(t); } drawUp(run); if (f.blot && !f.hand.includes(f.blot)) f.blot = null; ev.redraw = ids; }
    else if (id === 'wglad') ev.oracle = oracle(run);
    else if (id === 'ogien') {
      const d = Math.min(en.hp, 10 + 6 * run.chapter); en.hp -= d; ev.hit = d; run.stats.dmg += d;
      f.log.push(`Zwój ognia: ${d} obrażeń.`);
      if (en.hp <= 0) { ev.win = true; winFight(run); }
    }
    f.log.push(`Użyto: ${SCROLLS[id].n}.`);
    return ev;
  }
  // Słowa, których gra sama nie podpowiada. Układać można je normalnie.
  const RUDE = /kurw|^chuj|jeb|pizd|pierd[oazln]|kutas|cwel|gówn|gówien|fiut|dziwk|^cip|^(za|wy)?dup(?!l|n)|^(na|za|ob|o|wy|po|ze|prze)?sra[ćłnjmsl]|^(wy|za|po|prze)?rucha[ćłnj]|^pedał|^ciot(?!k|c|e[ck])|^żyd(ek|k)|czarnuch/;
  function oracle(run) { // najlepsze popularne słowo z ręki (gdy żadne nie zadaje obrażeń: najlepsze w ogóle)
    const f = run.fight; const ids = f.hand.filter(id => id !== f.blot && tileCh(run, id) !== '#');
    const letters = ids.map(id => tileCh(run, id));
    const best = [null, null];
    G.dict.each(letters, (w, pop) => {
      if (RUDE.test(w)) return;
      const sel = assign(run, ids, w); if (!sel) return;
      const c = evaluate(run, sel); if (c.ok && (!best[pop] || c.dmg > best[pop].dmg)) best[pop] = { w, dmg: c.dmg, sel };
    });
    return best[1] && (best[1].dmg > 0 || !best[0]) ? best[1] : best[0];
  }
  // Dopasuj płytki do słowa (najcenniejsze płytki dla każdej litery, '?' na końcu).
  function assign(run, ids, w) {
    const pool = ids.map(id => ({ id, ch: tileCh(run, id), t: tileById(run, id) }));
    const rank = p => (p.t.mod ? 10 : 0);
    pool.sort((a, b) => rank(b) - rank(a));
    const used = new Set(), sel = [];
    for (const ch of w) {
      let p = pool.find(p => !used.has(p.id) && p.ch === ch);
      if (!p) p = pool.find(p => !used.has(p.id) && p.ch === '?');
      if (!p) return null; used.add(p.id); sel.push({ id: p.id, ch });
    }
    return sel;
  }
  function endFightCommon(run) {
    run.fight.done = true;
  }
  function winFight(run) {
    const f = run.fight, boss = ENEMIES[f.enemy.key].boss, elite = f.enemy.elite;
    endFightCommon(run);
    f.noDamage = run.hp >= f.hpStart; f.oneWord = f.words === 1;
    if (elite) run.stats.elites++;
    let ink = Math.round((boss ? 30 : elite ? 24 : 14) * penOf(run).ink); if (has(run, 'kalamarz')) ink += 6;
    run.ink += ink;
    f.reward = { ink, boss: !!boss, elite: !!elite };
    const rest = penOf(run).heal + (has(run, 'plaster') ? 6 : 0) + (boss ? Math.round(run.hpMax * 0.5) : 0);
    const h0 = run.hp; run.hp = Math.min(run.hpMax, run.hp + rest); f.reward.healed = run.hp - h0;
    if (boss && run.chapter === CHAPTERS.length - 1) { run.result = { win: true }; run.screen = 'end'; return; }
    run.offer = makeOffer(run, boss || elite); run.screen = 'reward';
  }
  function lose(run) { endFightCommon(run); run.result = { win: false, enemy: ENEMIES[run.fight.enemy.key].n }; run.screen = 'end'; }

  function freeTalismans(run) { return Object.keys(TAL).filter(k => !has(run, k)); }
  // Kolejność talizmanów w ofercie: losowa, ale czasem pierwszy jest brakujący do duetu.
  function talOrder(run) {
    const tals = shuffle(run, freeTalismans(run)), want = tals.filter(id => has(run, partnerOf(id)));
    if (want.length && rnd(run) < 0.35) { const id = pick(run, want); tals.splice(tals.indexOf(id), 1); tals.unshift(id); }
    return tals;
  }
  function makeOffer(run, boss) {
    const opts = [];
    const tals = talOrder(run);
    opts.push({ t: 'tal', id: tals[0] });
    if (boss && tals[1]) opts.push({ t: 'tal', id: tals[1] });
    const extra = shuffle(run, [
      { t: 'mod', mod: pick(run, ['gold', 'gold', 'fire', 'heal', 'stone']) },
      { t: 'mod', mod: pick(run, ['gold', 'fire', 'fire', 'stone']) },
      { t: 'tile', ch: pick(run, ['?', 'ź', 'ń', 'ć', 'f', 'ś', 'ż', 'ó', 'ą', 'ę']) },
      { t: 'remove', n: 2 },
      { t: 'heal', n: 15 },
      { t: 'hpmax', n: 8 },
      { t: 'scroll', id: pick(run, Object.keys(SCROLLS)) },
      { t: 'scroll', id: pick(run, Object.keys(SCROLLS)) },
    ]);
    if (!boss && tals[1] && rnd(run) < 0.35) opts.push({ t: 'tal', id: tals[1] });
    while (opts.length < 3) opts.push(extra.shift());
    return shuffle(run, opts);
  }
  function makeShop(run) {
    const tals = talOrder(run).slice(0, 3);
    const items = tals.map(id => ({ t: 'tal', id, price: TAL[id].p }));
    if (canBind(run).length) items.push({ t: 'bind', price: 45 });
    if (!run.slot) items.push({ t: 'slot', price: 90 });
    items.push({ t: 'mod', mod: pick(run, ['gold', 'fire']), price: 18 });
    items.push({ t: 'mod', mod: pick(run, ['heal', 'stone', 'gold']), price: 14 });
    items.push({ t: 'tile', ch: pick(run, ['?', 'ź', 'ń', 'ć', 'ś']), price: 16 });
    items.push({ t: 'scroll', id: pick(run, Object.keys(SCROLLS)), price: 12 });
    items.push({ t: 'remove', n: 1, price: run.removePrice, again: true });
    items.push({ t: 'heal', n: 15, price: 12, again: true });
    return items;
  }
  // Nowa oferta w Kramie; każda kolejna w tej samej wizycie jest droższa.
  const rerollPrice = run => 8 + 4 * (run.rolls || 0);
  function reroll(run) {
    const p = rerollPrice(run); if (run.screen !== 'shop' || run.ink < p) return false;
    run.ink -= p; run.rolls = (run.rolls || 0) + 1; run.shop = makeShop(run); return true;
  }
  // Zastosuj nagrodę. Dla mod/remove potrzebny wybór płytki: tileIds. Talizman przy pełnym komplecie: tileIds[0] = talizman do oddania.
  function apply(run, o, tileIds) {
    if (o.t === 'tal') { if (has(run, o.id)) return false; if (run.talismans.length >= talMax(run)) { const k = run.talismans.indexOf(tileIds && tileIds[0]); if (k < 0) return false; run.talismans.splice(k, 1); } run.talismans.push(o.id); }
    else if (o.t === 'bind') { if (!canBind(run).includes(tileIds && tileIds[0])) return false; run.bound = [...(run.bound || []), tileIds[0]]; }
    else if (o.t === 'slot') { if (run.slot) return false; run.slot = 1; }
    else if (o.t === 'mod') { const t = tileById(run, tileIds[0]); if (!t) return false; t.mod = o.mod; }
    else if (o.t === 'copy') { const t = tileById(run, tileIds[0]); if (!t || run.ink < o.ink) return false; run.ink -= o.ink; run.bag.push({ id: run.nextId++, ch: t.ch, mod: t.mod }); }
    else if (o.t === 'tile') run.bag.push({ id: run.nextId++, ch: o.ch, mod: null });
    else if (o.t === 'remove') { if (run.bag.length - tileIds.length < 20) return false; run.bag = run.bag.filter(t => !tileIds.includes(t.id)); }
    else if (o.t === 'heal') run.hp = Math.min(run.hpMax, run.hp + o.n);
    else if (o.t === 'hpmax') { run.hpMax += o.n; run.hp += o.n; }
    else if (o.t === 'ink') run.ink += o.n;
    else if (o.t === 'scroll') { if (run.scrolls.length >= SCROLL_MAX) return false; run.scrolls.push(o.id); }
    return true;
  }
  // po zakończeniu pola: wróć na mapę (po bossie: następny rozdział)
  function advance(run) {
    const wasBoss = run.row >= MAP_ROWS;
    run.fight = null; run.offer = null; run.shop = null; run.event = null;
    if (wasBoss) { run.chapter++; run.row = -1; run.col = 0; run.visited = []; run.map = genMap(run); }
    run.screen = 'map';
  }

  // ---------- wydarzenia ----------
  // choice: { label, desc, can(run, ev) -> bool, go(run, ev, input) -> { text, pick?, input? } }
  const CONTEST = [[['ż'], 7], [['ó'], 8], [['ś', 'ć'], 5], [['rz', 'ó'], 6], [['ź'], 5], [['ę', 'ą'], 6], [['ch', 'ł'], 6], [['sz', 'cz'], 7], [['ń'], 7], [['dź'], 5]];
  const ANAGRAMS = ['atrament', 'zakładka', 'kronika', 'opowieść', 'rękopis', 'czcionka', 'poemat', 'okładka', 'zeszyt', 'kałamarz', 'wiersz', 'przypis', 'słownik', 'legenda', 'biblioteka'];
  const RHYMES = [['morze', 'orze'], ['kwiatek', 'atek'], ['redakcja', 'acja'], ['radość', 'ość'], ['pisanie', 'anie'], ['chmura', 'ura'], ['boisko', 'isko'], ['kotek', 'otek'], ['książka', 'ążka']];
  const lonely = r => r.talismans.filter(id => partnerOf(id) && !has(r, partnerOf(id)));   // talizmany bez drugiej połowy duetu
  const sorted = w => [...w].sort().join('');
  const randTal = run => { const fr = freeTalismans(run); return fr.length ? pick(run, fr) : null; };
  const EVENTS = {
    antykwariat: { n: 'Antykwariat', art: 'shelf', text: 'Między regałami pełnymi pożółkłych tomów siedzi antykwariusz. „Każda rzecz ma swoją cenę. Albo swój zamiennik.”',
      choices: [
        { label: 'Wymień talizman', desc: 'Oddaj losowy talizman, dostań losowy inny.', can: r => r.talismans.length > 0,
          go(r) { const old = pick(r, r.talismans), nw = randTal(r); r.talismans.splice(r.talismans.indexOf(old), 1); r.talismans.push(nw); return { text: `Oddajesz ${TAL[old].n}. Antykwariusz wręcza ci ${TAL[nw].n}.` }; } },
        { label: 'Kup zakurzoną księgę', desc: 'Za ● 20 dostajesz losowy talizman.', can: r => r.ink >= 20 && r.talismans.length < talMax(r) && freeTalismans(r).length,
          go(r) { r.ink -= 20; const nw = randTal(r); r.talismans.push(nw); return { text: `Między kartkami tkwi ${TAL[nw].n}.` }; } },
        { label: 'Weź zwój z lady', desc: 'Za ● 10 losowy zwój.', can: r => r.ink >= 10 && r.scrolls.length < SCROLL_MAX,
          go(r) { r.ink -= 10; const k = pick(r, Object.keys(SCROLLS)); r.scrolls.push(k); return { text: `Kupujesz: ${SCROLLS[k].n}.`, good: 1 }; } },
        { label: 'Odejdź', desc: 'Nic tu po tobie.', go: () => ({ text: 'Antykwariusz wzrusza ramionami i wraca do lektury.' }) },
      ] },
    konkurs: { n: 'Konkurs ortograficzny', art: 'trophy', text: 'Na rynku trwa konkurs. Jury ogłasza zadanie i patrzy na ciebie wyczekująco.',
      setup(r) { const [need, min] = pick(r, CONTEST); return { need, min }; },
      choices: [
        { label: 'Zgłoś słowo', desc: 'Jedna próba. Nagroda: ● 30 i złota płytka.', input: true,
          go(r, e, w) {
            w = (w || '').trim().toLowerCase();
            const okLen = w.length >= e.data.min, okHas = e.data.need.every(x => w.includes(x)), okDict = G.dict && G.dict.has(w);
            if (okLen && okHas && okDict) { r.ink += 30; return { ach: 'ortograf', text: `„${w.toUpperCase()}”! Jury bije brawo. Dostajesz ● 30 i złotą płytkę.`, pick: { t: 'mod', mod: 'gold' } }; }
            return { text: `„${w.toUpperCase() || '…'}” – jury kręci głową. ${!okDict ? 'Nie ma takiego słowa w słowniku.' : !okLen ? 'Za krótkie.' : 'Brakuje wymaganych liter.'}` };
          } },
        { label: 'Odejdź', desc: 'Nie dziś.', go: () => ({ text: 'Odchodzisz przy akompaniamencie gwizdów.' }) },
      ] },
    biblioteka: { n: 'Zalana biblioteka', art: 'drop', text: 'Woda podchodzi pod najniższe regały. Słychać, jak puchną grzbiety książek.',
      choices: [
        { label: 'Ratuj księgi', desc: '−10 PŻ. W zamian losowy talizman.', can: r => r.hp > 10,
          go(r) { r.hp -= 10; const nw = r.talismans.length < talMax(r) ? randTal(r) : null; if (nw) { r.talismans.push(nw); return { text: `Wyciągasz z wody szkatułkę. W środku: ${TAL[nw].n}.` }; } r.ink += 40; return { text: 'Wyciągasz z wody sakiewkę: ● 40.' }; } },
        { label: 'Zabierz, co suche', desc: '+● 15, bez ryzyka.', go(r) { r.ink += 15; return { text: 'Zabierasz kilka suchych tomów i sprzedajesz je za ● 15.' }; } },
      ] },
    introligator: { n: 'Introligator', art: 'needle', text: 'Stary introligator ogląda twój worek liter. „Dobrze oprawię. Ale nic za darmo.”',
      choices: [
        { label: 'Pozłocenie', desc: '−8 PŻ. Dwie losowe zwykłe płytki stają się złote.', can: r => r.hp > 8,
          go(r) { r.hp -= 8; const c = shuffle(r, r.bag.filter(t => !t.mod && t.ch !== '?' && t.ch !== '#')).slice(0, 2); c.forEach(t => (t.mod = 'gold')); return { text: `Złocone: ${c.map(t => t.ch.toUpperCase()).join(', ')}.` }; } },
        { label: 'Przycięcie worka', desc: 'Wyrzuć 3 wybrane płytki.', can: r => r.bag.length >= 23, go: () => ({ text: 'Introligator ostrzy nożyk.', pick: { t: 'remove', n: 3 } }) },
        { label: 'Odejdź', desc: '', go: () => ({ text: 'Introligator mruczy coś pod nosem.' }) },
      ] },
    kalamarz: { n: 'Bezdenny kałamarz', art: 'ink', text: 'Na kamieniu stoi kałamarz, w którym atrament nie ma dna. Coś się w nim porusza.',
      choices: [
        { label: 'Zanurz pióro', desc: '+● 45, ale do worka trafiają 2 kleksy (bezużyteczne płytki).',
          go(r) { r.ink += 45; for (let i = 0; i < 2; i++) r.bag.push({ id: r.nextId++, ch: '#', mod: null }); return { text: 'Pióro wraca ciężkie od atramentu. Dwa kleksy kapią do worka.' }; } },
        { label: 'Odejdź', desc: '', go: () => ({ text: 'Lepiej nie ryzykować.' }) },
      ] },
    poeta: { n: 'Wędrowny poeta', art: 'lyre', text: 'Poeta stroi lutnię. „Posłuchasz ballady? A może chcesz się czegoś nauczyć?”',
      choices: [
        { label: 'Wysłuchaj ballady', desc: '+6 maks. PŻ.', go(r) { r.hpMax += 6; r.hp += 6; return { text: 'Ballada o Byku ortograficznym dodaje ci otuchy. +6 maks. PŻ.' }; } },
        { label: 'Zapłać za lekcję', desc: '● 15: talizman Rymopis, Lustro albo Szelest.', can: r => r.ink >= 15 && r.talismans.length < talMax(r) && ['rymopis', 'lustro', 'szelest'].some(k => !has(r, k)),
          go(r) { r.ink -= 15; const k = pick(r, ['rymopis', 'lustro', 'szelest'].filter(k => !has(r, k))); r.talismans.push(k); return { text: `Poeta uczy cię sztuki: ${TAL[k].n}.` }; } },
        { label: 'Odejdź', desc: '', go: () => ({ text: 'Poeta gra dalej, już tylko dla siebie.' }) },
      ] },
    kosci: { n: 'Kości z literami', art: 'dice', text: 'Hazardzista potrząsa kubkiem z kośćmi, na których zamiast oczek są litery.',
      choices: [
        { label: 'Zagraj o atrament', desc: 'Stawka ● 15. Wygrana: +● 30.', can: r => r.ink >= 15,
          go(r) { if (rnd(r) < 0.5) { r.ink += 15; return { text: 'Wypada Ź-Ź-Ź! Wygrywasz ● 30.', good: 1, ach: 'kosci' }; } r.ink -= 15; return { text: 'Wypada A-A-E. Przegrywasz ● 15.' }; } },
        { label: 'Zagraj o zdrowie', desc: 'Wygrana: +10 maks. PŻ. Przegrana: −10 PŻ.', can: r => r.hp > 10,
          go(r) { if (rnd(r) < 0.5) { r.hpMax += 10; r.hp += 10; return { text: 'Wygrywasz! +10 maks. PŻ.', good: 1, ach: 'kosci' }; } r.hp -= 10; return { text: 'Przegrywasz. −10 PŻ.' }; } },
        { label: 'Odejdź', desc: '', go: () => ({ text: 'Hazardzista wzrusza ramionami.' }) },
      ] },
    sfinks: { n: 'Sfinks z rozsypanką', art: 'sphinx', text: 'Drogę zagradza sfinks. Rozrzuca na piasku litery i mruży oczy. „Złóż je z powrotem, a przejdziesz z nagrodą.”',
      setup(r) { const w = pick(r, ANAGRAMS); let s; do s = shuffle(r, [...w]).join(''); while (s === w); return { letters: s }; },
      choices: [
        { label: 'Złóż słowo', desc: 'Jedna próba, trzeba użyć wszystkich liter. Nagroda: ● 25 i ognista płytka. Pomyłka: −5 PŻ.', input: true, can: r => r.hp > 5,
          go(r, e, w) {
            w = (w || '').trim().toLowerCase();
            if (sorted(w) === sorted(e.data.letters) && G.dict && G.dict.has(w)) { r.ink += 25; return { text: `„${w.toUpperCase()}”. Sfinks mruczy: brawo! Dostajesz ● 25 i ognistą płytkę.`, pick: { t: 'mod', mod: 'fire' } }; }
            r.hp -= 5; return { text: `„${w.toUpperCase() || '…'}” – sfinks kręci głową i macha łapą. −5 PŻ.` };
          } },
        { label: 'Obejdź sfinksa', desc: 'Bez zagadek.', go: () => ({ text: 'Sfinks ziewa i zagrzebuje litery w piasku.' }) },
      ] },
    drukarnia: { n: 'Nocna drukarnia', art: 'press', text: 'W opuszczonej drukarni prasa pracuje sama. Kaszty pełne czcionek czekają na czyjąś rękę.',
      choices: [
        { label: 'Odbij płytkę', desc: 'Za ● 15 dodaj do worka kopię wybranej płytki (razem z ulepszeniem).', can: r => r.ink >= 15, go: () => ({ text: 'Prasa sapie i czeka na wzór.', pick: { t: 'copy', ink: 15 } }) },
        { label: 'Zabierz kamienne matryce', desc: '−6 PŻ. Dwie losowe zwykłe płytki stają się kamienne.', can: r => r.hp > 6,
          go(r) { r.hp -= 6; const c = shuffle(r, r.bag.filter(t => !t.mod && t.ch !== '?' && t.ch !== '#')).slice(0, 2); c.forEach(t => (t.mod = 'stone')); return { text: `Matryce ważą swoje, ale się przydadzą. Kamienne: ${c.map(t => t.ch.toUpperCase()).join(', ')}.`, good: 1 }; } },
        { label: 'Odejdź', desc: '', go: () => ({ text: 'Za plecami prasa stuka dalej.' }) },
      ] },
    ogrod: { n: 'Ogród słów', art: 'tree', text: 'Na gałęziach zamiast liści szeleszczą litery. Kilka dojrzałych leży już w trawie.',
      choices: [
        { label: 'Zjedz owoc', desc: 'Lecz 15 PŻ.', go(r) { const h0 = r.hp; r.hp = Math.min(r.hpMax, r.hp + 15); return { text: `Smakuje jak dobrze postawiony przecinek. Odzyskujesz ${r.hp - h0} PŻ.` }; } },
        { label: 'Podlej płytkę', desc: 'Wybrana płytka staje się zielona.', go: () => ({ text: 'Litera wypuszcza listek.', pick: { t: 'mod', mod: 'heal' } }) },
        { label: 'Zerwij dziką literę', desc: 'Do worka trafia losowa litera z ogonkiem lub kreską.', go(r) { const ch = pick(r, [...DIAC]); r.bag.push({ id: r.nextId++, ch, mod: null }); return { text: `Zrywasz ${ch.toUpperCase()}. Jeszcze drży od wiatru.`, good: 1 }; } },
      ] },
    list: { n: 'Zagubiony list', art: 'letter', text: 'Na ścieżce leży zalakowany list. Adres rozmył deszcz, ale w środku coś wyraźnie brzęczy.',
      choices: [
        { label: 'Odnieś na pocztę', desc: 'Znaleźne: losowy zwój.', can: r => r.scrolls.length < SCROLL_MAX, go(r) { const k = pick(r, Object.keys(SCROLLS)); r.scrolls.push(k); return { text: `Urzędnik wręcza ci znaleźne: ${SCROLLS[k].n}.` }; } },
        { label: 'Złam pieczęć', desc: 'Pół na pół: ● 35 albo kleks w worku.', go(r) { if (rnd(r) < 0.5) { r.ink += 35; return { text: 'W kopercie jest zaliczka za niewydany tom: ● 35.', good: 1 }; } r.bag.push({ id: r.nextId++, ch: '#', mod: null }); return { text: 'Z koperty chlusta tusz. Do worka trafia kleks.' }; } },
        { label: 'Zostaw list', desc: '', go: () => ({ text: 'Ktoś na pewno po niego wróci.' }) },
      ] },
    lombard: { n: 'Lombard metafor', art: 'scales', text: '„Kupię wszystko, co ma znaczenie” – głosi szyld. Za ladą kołysze się waga.',
      choices: [
        { label: 'Zastaw trochę zdrowia', desc: '−6 maks. PŻ, +● 35.', can: r => r.hpMax > 30, go(r) { r.hpMax -= 6; r.hp = Math.min(r.hp, r.hpMax); r.ink += 35; return { text: 'Szalka opada. −6 maks. PŻ, ale w kieszeni ● 35.' }; } },
        { label: 'Sprzedaj talizman', desc: 'Oddaj losowy talizman za ● 40.', can: r => r.talismans.length > 0, go(r) { const k = pick(r, r.talismans); r.talismans.splice(r.talismans.indexOf(k), 1); r.ink += 40; return { text: `${TAL[k].n} znika pod ladą. Na blacie ląduje ● 40.` }; } },
        { label: 'Odejdź', desc: '', go: () => ({ text: 'Dzwonek nad drzwiami brzęczy na pożegnanie.' }) },
      ] },
    swaty: { n: 'Biuro matrymonialne słów', art: 'rings', text: '„Rzeczownik szuka czasownika, cel poważny”. Za biurkiem swatka przegląda kartotekę. „A twoje talizmany? Nie czują się samotne?”',
      choices: [
        { label: 'Znajdź drugą połowę', desc: 'Za ● 30 dostajesz talizman do duetu z jednym z twoich.', can: r => r.ink >= 30 && r.talismans.length < talMax(r) && lonely(r).length > 0,
          go(r) { r.ink -= 30; const a = pick(r, lonely(r)), b = partnerOf(a); r.talismans.push(b); return { text: `${TAL[a].n} i ${TAL[b].n} od razu mają się ku sobie. Duet „${duetOf(a).n}” gotowy!`, good: 1 }; } },
        { label: 'Wymień samotny talizman', desc: 'Oddaj losowy talizman bez pary. W zamian ● 25 i losowy zwój.', can: r => lonely(r).length > 0 && r.scrolls.length < SCROLL_MAX,
          go(r) { const a = pick(r, lonely(r)), k = pick(r, Object.keys(SCROLLS)); r.talismans.splice(r.talismans.indexOf(a), 1); r.ink += 25; r.scrolls.push(k); return { text: `${TAL[a].n} zostaje w kartotece. Dostajesz ● 25 i ${SCROLLS[k].n}.` }; } },
        { label: 'Odejdź', desc: '', go: () => ({ text: 'Swatka wzdycha i stempluje następny formularz.' }) },
      ] },
    pojedynek: { n: 'Pojedynek na rymy', art: 'mask', text: 'Na podwyższeniu stoi raper w pelerynie barda. Rzuca słowo w tłum i wskazuje palcem na ciebie.',
      setup(r) { const [word, end] = pick(r, RHYMES); return { word, end }; },
      choices: [
        { label: 'Odpowiedz rymem', desc: 'Jedna próba. Nagroda: ● 25 i zielona płytka.', input: true,
          go(r, e, w) {
            w = (w || '').trim().toLowerCase(); const { word, end } = e.data;
            if (w !== word && w.length >= 5 && w.endsWith(end) && G.dict && G.dict.has(w)) { r.ink += 25; return { text: `„${w.toUpperCase()}”! Tłum szaleje. Dostajesz ● 25 i zieloną płytkę.`, pick: { t: 'mod', mod: 'heal' } }; }
            return { bad: 1, text: `„${w.toUpperCase() || '…'}” – tłum kręci głową. ${w === word ? 'To samo słowo to nie rym.' : !w.endsWith(end) ? 'To się nie rymuje.' : w.length < 5 ? 'Za krótkie.' : 'Nie ma takiego słowa w słowniku.'}` };
          } },
        { label: 'Zejdź ze sceny', desc: '', go: () => ({ text: 'Bard macha peleryną i szuka kolejnej osoby.' }) },
      ] },
    skryptorium: { n: 'Skryptorium', art: 'candle', text: 'W blasku świec mnisi przepisują księgi. Jeden podnosi głowę: „Mamy złotą nić, mamy skórę. Brakuje nam tylko rąk do pracy”.',
      choices: [
        { label: 'Pomóż przy oprawie', desc: '−10 PŻ. Losowy talizman zostaje oprawiony (✦).', can: r => r.hp > 10 && canBind(r).length > 0,
          go(r) { r.hp -= 10; const id = pick(r, canBind(r)); r.bound = [...(r.bound || []), id]; return { text: `Palce bolą od igły, ale ${TAL[id].n} lśni złotą nicią. Gdy zadziała, doda jeszcze +${BIND} do sumy.`, good: 1 }; } },
        { label: 'Przepisz stronę', desc: 'Za ● 10 dodaj do worka kopię wybranej płytki (razem z ulepszeniem).', can: r => r.ink >= 10, go: () => ({ text: 'Mnich podsuwa pergamin i czeka na wzór.', pick: { t: 'copy', ink: 10 } }) },
        { label: 'Odejdź na palcach', desc: '', go: () => ({ text: 'Pióra skrzypią dalej.' }) },
      ] },
    pchlitarg: { n: 'Pchli targ liter', art: 'crate', text: 'Na kocu leżą litery po przejściach. „Bez zwrotów, bez gwarancji” – ostrzega handlarka.',
      choices: [
        { label: 'Weź karton w ciemno', desc: 'Za ● 12: dwie losowe ulepszone płytki, ale i jeden kleks.', can: r => r.ink >= 12,
          go(r) { r.ink -= 12; const got = [0, 1].map(() => { const t = { id: r.nextId++, ch: pick(r, [...COMMON]), mod: pick(r, ['gold', 'fire', 'stone']) }; r.bag.push(t); return `${t.ch.toUpperCase()} (${MODS[t.mod].n.toLowerCase()})`; }); r.bag.push({ id: r.nextId++, ch: '#', mod: null }); return { text: `W kartonie: ${got.join(' i ')}. Na dnie zasechł kleks.`, good: 1 }; } },
        { label: 'Wymień zwykłą płytkę', desc: 'Za ● 15 losowa zwykła płytka zamienia się w „?”, czyli dowolną literę.', can: r => r.ink >= 15 && r.bag.some(t => !t.mod && t.ch !== '?' && t.ch !== '#'),
          go(r) { r.ink -= 15; const t = pick(r, r.bag.filter(t => !t.mod && t.ch !== '?' && t.ch !== '#')), old = t.ch; t.ch = '?'; return { text: `Handlarka ściera z płytki ${old.toUpperCase()}. Teraz może być czymkolwiek.`, good: 1 }; } },
        { label: 'Oddaj kleksy', desc: 'Wszystkie kleksy znikają z worka.', can: r => r.bag.some(t => t.ch === '#'), go(r) { r.bag = r.bag.filter(t => t.ch !== '#'); return { text: '„Vintage!” – cieszy się handlarka i chowa kleksy do pudełka.', good: 1 }; } },
        { label: 'Odejdź', desc: '', go: () => ({ text: 'Za plecami ktoś targuje się o przecinek.' }) },
      ] },
    termin: { n: 'Termin oddania', art: 'clock', text: 'Zegar na ścianie redakcji bije północ. Tekst miał być na wczoraj, a kartka wciąż jest pusta.',
      choices: [
        { label: 'Pisz do świtu', desc: '−12 PŻ. Wybrana płytka staje się ognista.', can: r => r.hp > 12, go(r) { r.hp -= 12; return { text: 'O świcie palce są czarne od atramentu, a litery parzą.', good: 1, pick: { t: 'mod', mod: 'fire' } }; } },
        { label: 'Weź zaliczkę', desc: '+● 40, −5 maks. PŻ.', can: r => r.hpMax > 30, go(r) { r.ink += 40; r.hpMax -= 5; r.hp = Math.min(r.hp, r.hpMax); return { text: 'Podpis na umowie, ● 40 w kieszeni i lekki ucisk w żołądku. −5 maks. PŻ.', good: 1 }; } },
        { label: 'Prześpij się z tym', desc: 'Lecz 12 PŻ.', go(r) { const h0 = r.hp; r.hp = Math.min(r.hpMax, r.hp + 12); return { text: `Rano wszystko brzmi lepiej. Odzyskujesz ${r.hp - h0} PŻ.` }; } },
      ] },
    kawiarnia: { n: 'Kawiarnia literacka', art: 'cup', text: 'Dym, gwar i zapach kawy. Przy każdym stoliku ktoś kłóci się o przecinek.',
      choices: [
        { label: 'Zamów dużą czarną', desc: 'Za ● 12 lecz 25 PŻ.', can: r => r.ink >= 12, go(r) { r.ink -= 12; const h0 = r.hp; r.hp = Math.min(r.hpMax, r.hp + 25); return { text: `Kawa stawia na nogi. Odzyskujesz ${r.hp - h0} PŻ.` }; } },
        { label: 'Wystąp w duecie', desc: 'Tylko z działającym duetem (◆): +8 maks. PŻ i ● 15.', can: r => activeDuets(r).length > 0, go(r) { r.hpMax += 8; r.hp += 8; r.ink += 15; return { text: `„${activeDuets(r)[0].n}” porywa całą salę. +8 maks. PŻ i ● 15 z kapelusza.`, good: 1 }; } },
        { label: 'Podsłuchaj sąsiedni stolik', desc: 'Pół na pół: losowy zwój albo −5 PŻ.', can: r => r.scrolls.length < SCROLL_MAX && r.hp > 5, go(r) { if (rnd(r) < 0.5) { const k = pick(r, Object.keys(SCROLLS)); r.scrolls.push(k); return { text: `Ktoś zostawia na krześle ${SCROLLS[k].n}.`, good: 1 }; } r.hp -= 5; return { text: 'Kelner oblewa cię wrzątkiem. −5 PŻ.' }; } },
        { label: 'Wyjdź', desc: '', go: () => ({ text: 'Spór o przecinek trwa.' }) },
      ] },
    czytelnia: { n: 'Czytelnia', art: 'book', rest: 1, text: 'Cicha czytelnia przed ostatnim starciem rozdziału. Lampa, fotel i trochę czasu.',
      choices: [
        { label: 'Odpocznij', desc: r => `Lecz ${Math.round(penOf(r).rest * 100)}% maks. PŻ.`, go(r) { const h = Math.round(r.hpMax * penOf(r).rest), h0 = r.hp; r.hp = Math.min(r.hpMax, r.hp + h); return { text: `Odzyskujesz ${r.hp - h0} PŻ.` }; } },
        { label: 'Ćwicz kaligrafię', desc: 'Wybrana płytka staje się złota.', go: () => ({ text: 'Godzina ćwiczeń przynosi efekt.', pick: { t: 'mod', mod: 'gold' } }) },
        { label: 'Przejrzyj worek', desc: 'Wyrzuć 1 wybraną płytkę i lecz 10 PŻ.', can: r => r.bag.length > 20,
          go(r) { r.hp = Math.min(r.hpMax, r.hp + 10); return { text: 'Porządek w worku, porządek w głowie. +10 PŻ.', pick: { t: 'remove', n: 1 } }; } },
      ] },
  };
  function pickEvent(run) {
    const ids = Object.keys(EVENTS).filter(k => !EVENTS[k].rest && !run.eventsSeen.includes(k));
    const id = ids.length ? pick(run, ids) : pick(run, Object.keys(EVENTS).filter(k => !EVENTS[k].rest));
    run.eventsSeen.push(id); return id;
  }
  function startEvent(run, id) {
    const E = EVENTS[id];
    run.event = { id, data: E.setup ? E.setup(run) : null, result: null };
    run.screen = 'event';
  }
  function eventChoose(run, i, input) {
    const e = run.event, ch = EVENTS[e.id].choices[i];
    if (!ch || e.result || (ch.can && !ch.can(run, e))) return null;
    e.result = ch.go(run, e, input) || { text: '' }; e.choice = i;
    return e.result;
  }
  function describe(o) {
    if (o.t === 'tal') return { title: TAL[o.id].n, text: TAL[o.id].d, kind: 'Talizman' };
    if (o.t === 'bind') return { title: 'Oprawa talizmanu', text: `Wybrany talizman za każdym razem, gdy zadziała, dodaje jeszcze +${BIND} do sumy.`, kind: 'Ulepszenie' };
    if (o.t === 'slot') return { title: 'Siódma przegródka', text: `Miejsce na dodatkowy talizman: ${TAL_MAX + 1} zamiast ${TAL_MAX}.`, kind: 'Ulepszenie' };
    if (o.t === 'scroll') return { title: SCROLLS[o.id].n, text: SCROLLS[o.id].d + ' Jednorazowy, do użycia w walce.', kind: 'Zwój' };
    if (o.t === 'mod') return { title: `${MODS[o.mod].n} płytka`, text: `Ulepsz wybraną płytkę z worka. ${MODS[o.mod].d}`, kind: 'Ulepszenie' };
    if (o.t === 'tile') return o.ch === '?' ? { title: 'Płytka „?”', text: 'Dowolna litera, wartość 0.', kind: 'Nowa płytka' } : { title: `Płytka ${o.ch.toUpperCase()}`, text: `Rzadka litera warta ${VAL[o.ch]} pkt.`, kind: 'Nowa płytka' };
    if (o.t === 'remove') return { title: o.n > 1 ? `Wyrzuć ${o.n} płytki` : 'Wyrzuć płytkę', text: 'Usuń z worka słabe litery, żeby częściej dobierać dobre.', kind: 'Worek' };
    if (o.t === 'heal') return { title: `Lecz ${o.n} PŻ`, text: 'Odzyskaj siły przed kolejnym starciem.', kind: 'Odpoczynek' };
    if (o.t === 'hpmax') return { title: `+${o.n} maks. PŻ`, text: 'Zwiększa maksymalne punkty życia.', kind: 'Hart ducha' };
    if (o.t === 'ink') return { title: `+${o.n} atramentu`, text: 'Do wydania w kramie.', kind: 'Atrament' };
  }

  // ---------- wyprawy dnia ----------
  const dayKey = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  // Serie kolejnych dni (klucze RRRRMMDD). Bieżąca trwa, dopóki nie minie cały dzień bez wyprawy.
  function streaks(days, today) {
    const after = k => dayKey(new Date(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6) + 1));
    let n = 0, best = 0, prev = null;
    for (const k of days.slice().sort()) { n = prev && after(prev) === k ? n + 1 : 1; best = Math.max(best, n); prev = k; }
    return { now: prev && (prev === today || after(prev) === today) ? n : 0, best };
  }

  // ---------- statystyki ----------
  // { runs: { ścieżka: { pióro: [rozegrane, wygrane] } }, killers: { wróg: ile }, words: { słowo: w ilu wyprawach } }
  const WORDS_MAX = 200;
  const isNum = (x, max = 1e9) => Number.isInteger(x) && x > 0 && x <= max;
  const isWord = x => typeof x === 'string' && x.length > 1 && x.length <= MAXLEN && [...x].every(c => ALPHA.includes(c));
  const topWords = words => Object.fromEntries(Object.entries(words).sort((a, b) => b[1] - a[1]).slice(0, WORDS_MAX));
  // Łączy zestawy, biorąc z każdego pola większą liczbę (ponowne wczytanie kopii niczego nie podwaja). Przepuszcza tylko poprawne pola.
  function mergeStats(...all) {
    const out = { runs: {}, killers: {}, words: {} }, obj = x => (x && typeof x === 'object' ? x : {});
    for (const s of all.map(obj)) {
      for (const cls of Object.keys(CLASSES)) PENS.forEach((_, pen) => {
        const c = obj(obj(s.runs)[cls])[pen]; if (!Array.isArray(c) || !isNum(c[0])) return;
        const row = (out.runs[cls] = out.runs[cls] || {}), old = row[pen] || [0, 0]; row[pen] = [Math.max(old[0], c[0]), Math.max(old[1], isNum(c[1], c[0]) ? c[1] : 0)];
      });
      for (const k of Object.keys(ENEMIES)) { const n = obj(s.killers)[k]; if (isNum(n)) out.killers[k] = Math.max(out.killers[k] || 0, n); }
      for (const [w, n] of Object.entries(obj(s.words))) if (isWord(w) && isNum(n)) out.words[w] = Math.max(out.words[w] || 0, n);
    }
    out.words = topWords(out.words); return out;
  }
  function addRun(stats, run) {   // po zakończeniu wyprawy
    const s = mergeStats(stats), row = (s.runs[run.cls] = s.runs[run.cls] || {}), cell = (row[run.pen || 0] = row[run.pen || 0] || [0, 0]), win = !!run.result.win;
    cell[0]++; if (win) cell[1]++; else if (run.fight) s.killers[run.fight.enemy.key] = (s.killers[run.fight.enemy.key] || 0) + 1;
    const fresh = {}; for (const w of run.usedRun) fresh[w] = (s.words[w] || 0) + 1;   // najpierw świeże: przy równej liczbie zostają one
    s.words = topWords({ ...fresh, ...Object.fromEntries(Object.entries(s.words).filter(([w]) => !fresh[w])) }); return s;
  }

  // ---------- kopia postępu ----------
  // p: { ach: { id: RRRRMMDD }, best: { dmg, word, wdmg, wins, pen, daily }, daily: { RRRRMMDD: { win, ch, cls, dmg, word } }, stats (jak wyżej) }
  const CODE = 'LM1.';
  const packProgress = p => CODE + btoa(Array.from(new TextEncoder().encode(JSON.stringify(p)), b => String.fromCharCode(b)).join(''));
  // Łączy kod z obecnym postępem (niczego nie odbiera). Kod może pochodzić od kogokolwiek, więc przechodzą tylko sprawdzone pola. Zły kod: null.
  function mergeProgress(mine, code, achIds) {
    let p; code = String(code).replace(/\s+/g, '');
    if (!code.startsWith(CODE)) return null;
    try { p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.slice(CODE.length)), c => c.charCodeAt(0)))); } catch (e) { return null; }
    if (!p || typeof p !== 'object') return null;
    const obj = x => (x && typeof x === 'object' ? x : {});
    const num = (x, max = 1e9) => (Number.isInteger(x) && x > 0 && x <= max ? x : 0);
    const day = x => typeof x === 'string' && /^\d{8}$/.test(x) && dayKey(new Date(+x.slice(0, 4), +x.slice(4, 6) - 1, +x.slice(6))) === x;
    const word = x => (typeof x === 'string' && x.length <= MAXLEN && [...x].every(c => ALPHA.includes(c)) ? x : '');
    const ach = { ...mine.ach }, best = { ...mine.best }, daily = { ...mine.daily }, b = obj(p.best);
    for (const id of achIds) { const d = obj(p.ach)[id]; if (day(d) && !(ach[id] <= d)) ach[id] = d; }
    for (const [k, max] of [['dmg'], ['wins'], ['pen', PENS.length - 1]]) { const v = Math.max(num(best[k]), num(b[k], max)); if (v) best[k] = v; }
    if (word(b.word) && num(b.wdmg) > num(best.wdmg)) { best.word = b.word; best.wdmg = b.wdmg; }
    if (day(b.daily) && !(best.daily >= b.daily)) best.daily = b.daily;
    for (const [d, r] of Object.entries(obj(p.daily))) if (day(d) && !daily[d] && r && num(r.ch, CHAPTERS.length) && Object.keys(CLASSES).includes(r.cls)) daily[d] = { win: r.win === true, ch: r.ch, cls: r.cls, dmg: num(r.dmg), word: word(r.word) };
    return { ach, best, daily, stats: mergeStats(mine.stats, p.stats) };
  }

  G.LM = { DUETS, duetOf, partnerOf, activeDuets, reroll, rerollPrice, PENS, GUARD, guardOf, SCROLLS, SCROLL_MAX, CLASSES, useScroll, ALPHA, VAL, DIAC, LEN_MULT, TAL, TAL_MAX, BIND, talMax, canBind, RUDE, ENEMIES, CHAPTERS, NODES, NODE_NAMES, MAP_ROWS, MAP_COLS, EVENTS, ELITES, available, enterNode, mapNode, eventChoose, MODS, Dict, newRun, startFight, evaluate, play, exchange, oracle, assign,
    advance, apply, describe, dailyClass, bossOf, worthless, dayKey, streaks, packProgress, mergeProgress, mergeStats, addRun, RHYMES, intent, handSize, tileById, tileCh, makeShop, hashStr, rnd, shuffle, fmt, nodeType };
})(typeof window !== 'undefined' ? window : globalThis);
