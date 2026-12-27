// Testy zasad: node tools/test.js
const assert = require('assert'); require('../core.js'); const L = globalThis.LM;

// Wyprawa dnia: wybrana ścieżka i przebieg pierwszej walki nie zmieniają mapy, worka ani następnego wroga.
for (let i = 0; i < 200; i++) {
  const go = (cls, turns) => {
    const r = L.newRun('d' + i, true, cls), start = JSON.stringify([r.cls, r.bag, r.map]);
    L.enterNode(r, ...L.available(r)[0]); const first = r.fight.enemy.key; r.hp = r.hpMax = 9999;
    for (let k = 0; k < turns; k++) L.exchange(r, []);
    L.advance(r); r.map[1].forEach(n => n && (n.type = 'fight')); L.enterNode(r, ...L.available(r)[0]);
    const second = [r.fight.enemy.key, r.fight.hand];
    L.advance(r); r.row = L.MAP_ROWS; L.advance(r);   // następny rozdział
    return JSON.stringify([start, first, second, r.map]);
  };
  assert.strictEqual(go('kaligrafia', 1), go('poezja', 7));
}
const days = new Set(Array.from({ length: 60 }, (_, i) => L.dailyClass('d' + (20260101 + i))));
assert.strictEqual(days.size, Object.keys(L.CLASSES).length);

// Antykwariat nigdy nie oddaje talizmanu, który właśnie zabrał.
for (let i = 0; i < 2000; i++) {
  const r = L.newRun('a' + i, false, 'poezja'); r.event = { id: 'antykwariat', data: null, result: null };
  L.eventChoose(r, 0); assert.strictEqual(r.talismans.length, 1); assert.notStrictEqual(r.talismans[0], 'rymopis');
}
// Bossowie: każdy z sześciu się trafia, a w walce czeka ten, którego pokazuje mapa.
const seen = new Set();
for (let i = 0; i < 60; i++) for (let ch = 0; ch < 3; ch++) {
  const r = L.newRun('b' + i, false); r.chapter = ch; r.row = L.MAP_ROWS - 1; const boss = L.bossOf(r);
  L.enterNode(r, L.MAP_ROWS, 0); assert.strictEqual(r.fight.enemy.key, boss); seen.add(boss);
}
assert.strictEqual(seen.size, 6);

// Punktacja i zasady wrogów. fight() daje walkę z wybranym wrogiem i ręką z podanych liter.
globalThis.dict = { has: () => true };
function fight(key, hand) {
  const r = L.newRun('t', false, 'kaligrafia'); r.talismans = []; L.enterNode(r, ...L.available(r)[0]);
  const f = r.fight; f.enemy = { key, hp: 500, hpMax: 500, armor: 0, step: 0, rage: 0, atkS: 1 }; f.blot = f.need = f.last = f.ban = null; f.tmp = {};
  r.bag = [...hand].map((ch, i) => ({ id: i + 1, ch, mod: null })); f.hand = r.bag.map(t => t.id); f.draw = []; f.discard = []; r.hp = r.hpMax = 9999;
  return r;
}
const dmg = (r, w) => L.evaluate(r, L.assign(r, r.fight.hand, w)).dmg;
const cast = (r, w, guard) => L.play(r, L.assign(r, r.fight.hand, w), guard);
assert.strictEqual(dmg(fight('literowka', 'kotyabcd'), 'kot'), 5);          // (2+1+2) × 1
assert.strictEqual(dmg(fight('literowka', 'kotyabcd'), 'koty'), 11);        // 7 × 1,5 = 10,5
assert.strictEqual(dmg(fight('byk', 'kotyabcd'), 'kot'), 0);
{ const r = fight('dyktando', 'kotyabcd'); r.fight.need = 'y'; assert.strictEqual(dmg(r, 'koty'), 11); assert.strictEqual(dmg(r, 'kot'), 3); }
{ const r = fight('plagiator', 'kotykoty'); assert.strictEqual(cast(r, 'kot').dmg, 5); assert.strictEqual(dmg(r, 'koty'), 3); }   // zostaje tylko y: 2 × 1,5
{ const r = fight('krytyk', 'kotykoty'); cast(r, 'kot'); assert.strictEqual(dmg(r, 'koty'), 5); assert.strictEqual(dmg(r, 'toky'), 11); }
{ const r = fight('literowka', 'kotyabcd'), ev = cast(r, 'koty', true); assert.strictEqual(ev.hit, 0); assert.strictEqual(ev.guardArmor, 4); }
{ const r = fight('literowka', 'kotykoty'); cast(r, 'kot'); assert.strictEqual(cast(r, 'kot'), null); }   // powtórka w tej samej walce

// Talizmany: limity premii i warunki słów.
const withTal = (id, hand, set = {}) => { const r = fight('literowka', hand); r.talismans = [id]; r.collect = set.collect || 0; r.fight.words = set.words || 0; return r; };
assert.strictEqual(dmg(withTal('kolekcjoner', 'kotyabcd', { collect: 3 }), 'kot'), 8);
assert.strictEqual(dmg(withTal('kolekcjoner', 'kotyabcd', { collect: 40 }), 'kot'), 10);   // najwyżej +5
assert.strictEqual(dmg(withTal('rozped', 'kotyabcd', { words: 2 }), 'kot'), 10);
assert.strictEqual(dmg(withTal('rozped', 'kotyabcd', { words: 40 }), 'kot'), 13);          // 5 × (1 + 1,5) = 12,5
assert.strictEqual(dmg(withTal('chrzaszcz', 'krztyabc'), 'krzty'), 32);                    // 8 × 2 × 2
assert.strictEqual(dmg(withTal('abstrakcja', 'panieabc'), 'panie'), 36);                   // 6 × 2 × 3
assert.strictEqual(dmg(withTal('epopeja', 'kotamiab'), 'kotami'), 41);                     // 9 × (2,5 + 2) = 40,5

// Duety: premia tylko z obu talizmanów; żaden talizman nie jest w dwóch duetach.
{
  const all = L.DUETS.flatMap(d => d.t);
  assert.strictEqual(new Set(all).size, all.length); assert.ok(all.every(id => L.TAL[id]));
  const r = withTal('zwiezlosc', 'kotyabcd'); assert.strictEqual(dmg(r, 'kot'), 11);
  r.talismans.push('zdrobnienie'); assert.strictEqual(dmg(r, 'kot'), 14); assert.deepStrictEqual(L.activeDuets(r).map(d => d.n), ['Fraszka']);
  const g = withTal('alchemik', 'kotyabcd'); g.talismans.push('kalamarz'); g.bag[0].mod = 'gold'; assert.strictEqual(dmg(g, 'kot'), 20);   // (10+1+2) × 1,5 = 19,5
}

// Elity: Cudzysłów zeruje skrajne litery, Palimpsest się leczy, a elity nie powtarzają się, dopóki są nowe.
assert.strictEqual(dmg(fight('cudzyslow', 'kotyabcd'), 'koty'), 5);   // (0+1+2+0) × 1,5 = 4,5
{ const r = fight('palimpsest', 'kotykoty'); assert.strictEqual(cast(r, 'koty').regen, 11); assert.strictEqual(r.fight.enemy.hp, 500); }
{
  const r = L.newRun('elity', false), met = [];
  for (let i = 0; i < L.ELITES.length; i++) { r.row = 2; r.map[3] = [{ c: 0, type: 'elite', next: [0] }]; r.map[2] = [{ c: 0, type: 'fight', next: [0] }]; r.col = 0; L.enterNode(r, 3, 0); met.push(r.fight.enemy.key); }
  assert.strictEqual(new Set(met).size, L.ELITES.length);
}

// Mapa: co najmniej dwa Kramy w rozdziale, nigdy jeden zaraz po drugim, i co najmniej jedna elita.
let few = 0;
for (let i = 0; i < 2000; i++) {
  const m = L.newRun('mapa' + i, false).map, shops = m.flat().filter(n => n && n.type === 'shop');
  if (shops.length < 2) few++;
  m.forEach((row, r) => row.forEach(n => { if (n && n.type === 'shop') n.next.forEach(c => assert.notStrictEqual(m[r + 1][c].type, 'shop')); }));
  assert.ok(m.flat().some(n => n && n.type === 'elite'));
}
assert.strictEqual(few, 0);

// Kram: oprawa działa tylko z talizmanem, który zadziałał; siódma przegródka jest jedna.
{
  const r = withTal('epopeja', 'kotamiab'); r.talismans.push('plaster');
  assert.strictEqual(L.apply(r, { t: 'bind' }, ['plaster']), false); assert.strictEqual(L.apply(r, { t: 'bind' }, []), false);
  assert.ok(L.apply(r, { t: 'bind' }, ['epopeja'])); assert.strictEqual(L.apply(r, { t: 'bind' }, ['epopeja']), false);
  assert.strictEqual(dmg(r, 'kotami'), 54);   // (9 + 3) × 4,5
  assert.strictEqual(dmg(r, 'kot'), 5);
  r.talismans = Object.keys(L.TAL).slice(0, 6); const next = { t: 'tal', id: Object.keys(L.TAL)[6] };
  assert.strictEqual(L.apply(r, next, []), false); assert.ok(L.apply(r, { t: 'slot' }, [])); assert.strictEqual(L.apply(r, { t: 'slot' }, []), false);
  assert.ok(L.apply(r, next, [])); assert.strictEqual(r.talismans.length, 7);
}

// Wyrocznia pomija wulgaryzmy, ale nie zwykłe słowa, które je przypominają.
for (const w of ['kurwa', 'chujem', 'dupa', 'zasrany', 'jebać']) assert.ok(L.RUDE.test(w), w);
for (const w of ['cechuje', 'zakochuje', 'ciotka', 'ciotce', 'duplikat', 'żydem', 'ruch', 'sprany', 'pedagog']) assert.ok(!L.RUDE.test(w), w);
{ const words = ['dupa', 'kot'], old = globalThis.dict; globalThis.dict = { has: w => words.includes(w), each: (l, cb) => words.forEach(w => cb(w, 1)) };
  assert.strictEqual(L.oracle(fight('literowka', 'dupakotb')).w, 'kot'); assert.strictEqual(L.oracle(fight('literowka', 'dupabcde')), null); globalThis.dict = old; }

// Statystyki: zliczanie wypraw, pogromców i słów; limit słów zostawia najczęstsze.
{
  const end = (win, words) => ({ cls: 'poezja', pen: 2, result: { win }, fight: { enemy: { key: 'byk' } }, usedRun: words });
  let s = L.addRun(null, end(true, ['kot', 'pies'])); s = L.addRun(s, end(false, ['kot']));
  assert.deepStrictEqual(s, { runs: { poezja: { 2: [2, 1] } }, killers: { byk: 1 }, words: { kot: 2, pies: 1 } });
  const many = Array.from({ length: 300 }, (_, i) => 'a' + L.ALPHA[i % 32] + L.ALPHA[Math.floor(i / 32)]); s = L.addRun(s, end(true, many));
  assert.strictEqual(Object.keys(s.words).length, 200); assert.strictEqual(s.words.kot, 2);
}

// Wydarzenia: każdy wybór w każdym wydarzeniu działa, nie psuje liczb i daje tekst.
globalThis.dict = { has: () => true };
for (const [id, E] of Object.entries(L.EVENTS)) E.choices.forEach((c, i) => { for (let k = 0; k < 40; k++) {
  const r = L.newRun(id + k, false, 'poezja'); r.ink = 100; r.scrolls = []; r.talismans = k % 2 ? ['rymopis', 'epopeja'] : ['rymopis', 'lustro']; r.bag.push({ id: r.nextId++, ch: '#', mod: null });
  r.event = { id, data: E.setup ? E.setup(r) : null, result: null }; if (c.can && !c.can(r, r.event)) continue;
  const res = L.eventChoose(r, i, 'próba'); assert.ok(res && res.text && !/undefined|NaN/.test(res.text), id);
  assert.ok(r.hp > 0 && r.hp <= r.hpMax && r.ink >= 0 && r.talismans.length <= L.talMax(r) && r.scrolls.length <= L.SCROLL_MAX && r.talismans.every(t => L.TAL[t]) && new Set(r.talismans).size === r.talismans.length, id + i);
} });
{
  const ask = w => { const r = L.newRun('rym', false); r.event = { id: 'pojedynek', data: { word: 'morze', end: 'orze' }, result: null }; return !!L.eventChoose(r, 0, w).pick; };
  assert.deepStrictEqual(['pisorze', 'morze', 'zorze', 'orze', 'kotek'].map(ask), [true, false, true, false, false]);
  const r = L.newRun('para', false); r.ink = 30; r.talismans = ['prolog']; r.event = { id: 'swaty', data: null, result: null }; L.eventChoose(r, 0);
  assert.deepStrictEqual([r.talismans, r.ink], [['prolog', 'inicjal'], 0]);
}

// Serie wypraw dnia: przełom miesiąca i roku, przerwa, jeszcze nierozegrane dzisiaj.
assert.deepStrictEqual(L.streaks(['20261231', '20270101', '20261230'], '20270101'), { now: 3, best: 3 });
assert.deepStrictEqual(L.streaks(['20260227', '20260228', '20260301'], '20260302'), { now: 3, best: 3 });
assert.deepStrictEqual(L.streaks(['20260301', '20260302', '20260305'], '20260308'), { now: 0, best: 2 });
assert.deepStrictEqual(L.streaks([], '20260308'), { now: 0, best: 0 });
// Kopia postępu: powrót bez strat, łączenie bez cofania, odrzucanie śmieci i obcego HTML.
{
  const ids = ['byk', 'osiem'], stats = { runs: {}, killers: {}, words: {} }, empty = { ach: {}, best: {}, daily: {}, stats };
  const p = { ach: { byk: '20261201' }, best: { dmg: 900, word: 'żółw', wdmg: 80, wins: 2, pen: 3, daily: '20261220' }, daily: { 20261220: { win: true, ch: 3, cls: 'poezja', dmg: 900, word: 'żółw' } }, stats: { runs: { poezja: { 0: [3, 1], 2: [4, 2] } }, killers: { byk: 2 }, words: { żółw: 5, kot: 1 } } };
  const code = L.packProgress(p);
  assert.deepStrictEqual(L.mergeProgress(empty, code.slice(0, 30) + '\n ' + code.slice(30), ids), p);
  assert.deepStrictEqual(L.mergeProgress(p, code, ids), p);   // dwukrotne wczytanie niczego nie podwaja
  const mine = { ach: { osiem: '20261101' }, best: { dmg: 1000, wins: 1, pen: 1 }, daily: { 20261220: { win: false, ch: 1, cls: 'alchemia', dmg: 5, word: '' } } };
  const m = L.mergeProgress(mine, code, ids);
  assert.deepStrictEqual(m.ach, { osiem: '20261101', byk: '20261201' });
  assert.deepStrictEqual([m.best.dmg, m.best.wins, m.best.pen, m.best.word], [1000, 2, 3, 'żółw']);
  assert.strictEqual(m.daily[20261220].ch, 1);   // zostaje pierwszy wynik z tego urządzenia
  for (const bad of ['', 'abc', 'LM1.', 'LM1.%%%', code.slice(0, -20), L.packProgress(null)]) assert.strictEqual(L.mergeProgress(mine, bad, ids), null);
  assert.deepStrictEqual(m.stats, p.stats);   // starszy zapis bez statystyk
  const x = '<img src=x onerror=alert(1)>';
  const evil = L.packProgress({ ach: { byk: x, obce: '20261201' }, best: { dmg: x, word: x, wdmg: 99, wins: -1, pen: 99, daily: x }, daily: { [x]: { win: 1, ch: 1, cls: 'poezja' }, 20269999: { ch: 1, cls: 'poezja' }, 20261201: { win: x, ch: x, cls: 'poezja' }, 20261202: { win: x, ch: 2, cls: 'constructor' }, 20261203: { win: x, ch: 2, cls: 'poezja', dmg: x, word: x } }, stats: { runs: { [x]: { 0: [1, 1] }, poezja: { 0: [2, 5], 1: x, 9: [1, 1] } }, killers: { [x]: 1, byk: x }, words: { [x]: 3, kot: -1, pies: x } } });
  assert.deepStrictEqual(L.mergeProgress(empty, evil, ids), { ach: {}, best: {}, daily: { 20261203: { win: false, ch: 2, cls: 'poezja', dmg: 0, word: '' } }, stats: { runs: { poezja: { 0: [2, 0] } }, killers: {}, words: {} } });
}
console.log('OK');
