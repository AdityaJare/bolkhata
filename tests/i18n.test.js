'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../public/i18n.js');
const { Ledger } = require('../public/ledger.js');
const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

test('overpayment is described as advance, never a negative due', () => {
  for (const lang of ['hi', 'mr', 'en']) {
    const L = new Ledger(mem());
    const r = L.handle('Sunita ne 5000 de diye');
    assert.equal(r.type, 'saved');
    const d = I.describe(lang, r);
    assert.ok(!/-\d/.test(d.text) && !/-\d/.test(d.speak), `${lang}: no negative number in "${d.text}"`);
  }
});

test('paying off the exact balance says nothing is due', () => {
  const L = new Ledger(mem());
  const b = L.balanceOf('c3');
  const r = L.handle(`Sunita ne ${b} de diye`);
  const d = I.describe('en', r);
  assert.match(d.text, /Nothing is due/);
});

test('every language has every message key the Hindi table has', () => {
  const hi = Object.keys(I.S.hi);
  for (const lang of ['mr', 'en']) {
    const missing = hi.filter((k) => !(k in I.S[lang]));
    assert.deepEqual(missing, [], `${lang} missing keys`);
  }
});

test('every ledger result type produces text', () => {
  const L = new Ledger(mem());
  const inputs = ['500 ka maal becha', 'Sunita ne 100 udhar liye', 'Sunita ka kitna baaki', 'aaj ka hisaab', 'kiska paisa baaki hai',
    'tel khatam', 'kal kya kharidna hai', 'undo', 'nahi 200', 'blah', 'Ramesh ne 5 udhar liye', 'Zzz ne 5 de diye', 'help'];
  for (const lang of ['hi', 'mr', 'en']) for (const t of inputs) {
    const d = I.describe(lang, L.handle(t));
    assert.ok(d.text && d.text.length > 2 && !/\{\w+\}/.test(d.text), `${lang} "${t}" -> "${d.text}"`);
  }
});
