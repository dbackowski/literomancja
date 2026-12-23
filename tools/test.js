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
console.log('OK');
