'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Ledger } = require('../public/ledger.js');

function mem() {
  const m = {};
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; }, _m: m };
}
const fresh = () => new Ledger(mem());

test('starts with demo data', () => {
  const L = fresh();
  assert.ok(L.state.customers.length >= 5);
  assert.ok(L.state.entries.length > 5);
  assert.ok(L.summary().sales > 0, 'today has demo sales');
});

test('sale and expense update today totals', () => {
  const L = fresh();
  const before = L.summary();
  let r = L.handle('500 ka maal becha');
  assert.equal(r.type, 'saved');
  r = L.handle('chai patti ke 300 diye');
  assert.equal(r.type, 'saved');
  const after = L.summary();
  assert.equal(after.sales, before.sales + 500);
  assert.equal(after.expenses, before.expenses + 300);
  assert.equal(after.profit, before.profit + 200);
});

test('credit then payment changes balance', () => {
  const L = fresh();
  const before = L.balanceOf('c3');
  let r = L.handle('Sunita ne 200 udhar liye');
  assert.equal(r.balance, before + 200);
  r = L.handle('Sunita ne 500 de diye');
  assert.equal(r.balance, before - 300);
  r = L.handle('Sunita ka kitna baaki hai');
  assert.equal(r.type, 'balance');
  assert.equal(r.balance, before - 300);
});

test('new customer is created on first udhar, payment from unknown is refused', () => {
  const L = fresh();
  const n = L.state.customers.length;
  let r = L.handle('Pooja ne 120 udhar liye');
  assert.equal(r.type, 'saved');
  assert.equal(r.created, true);
  assert.equal(L.state.customers.length, n + 1);
  r = L.handle('Vikram ne 50 de diye');
  assert.equal(r.type, 'unknown_customer');
  assert.equal(L.state.customers.length, n + 1, 'no phantom customer');
});

test('undo removes the entry and a customer it created', () => {
  const L = fresh();
  const n = L.state.customers.length;
  const e = L.state.entries.length;
  L.handle('Pooja ne 120 udhar liye');
  const r = L.handle('undo');
  assert.equal(r.type, 'undone');
  assert.equal(L.state.customers.length, n);
  assert.equal(L.state.entries.length, e);
  assert.equal(L.handle('undo').type === 'undone' || L.handle('undo').type === 'nothing_to_undo', true);
});

test('voice correction: "nahi 300 nahi 200"', () => {
  const L = fresh();
  L.handle('Sunita ne 300 udhar liye');
  const b = L.balanceOf('c3');
  const r = L.handle('nahi 300 nahi 200');
  assert.equal(r.type, 'corrected');
  assert.equal(r.entry.amount, 200);
  assert.equal(L.balanceOf('c3'), b - 100);
});

test('ambiguous name asks, then completes on answer', () => {
  const L = fresh();
  const n = L.state.entries.length;
  let r = L.handle('Ramesh ne 200 udhar liye');
  assert.equal(r.type, 'ask');
  assert.equal(r.needs.type, 'choose');
  assert.equal(L.state.entries.length, n, 'nothing saved yet');
  r = L.handle('Bhau');
  assert.equal(r.type, 'saved');
  assert.equal(r.customer.id, 'c2');
});

test('missing amount: asks, accepts answer, cancels after two failures', () => {
  const L = fresh();
  let r = L.handle('Sunita ne udhar liye');
  assert.equal(r.needs.type, 'amount');
  r = L.handle('teen sau');
  assert.equal(r.type, 'saved');
  assert.equal(r.entry.amount, 300);

  r = L.handle('Sunita ne udhar liye');
  r = L.handle('umm');
  assert.equal(r.type, 'ask');
  assert.equal(r.retry, true);
  r = L.handle('hmm');
  assert.equal(r.type, 'cancelled');
  assert.equal(L.pending, null);
});

test('large amount is read back and only saved after "haan"', () => {
  const L = fresh();
  const n = L.state.entries.length;
  let r = L.handle('500000 ka maal becha');
  assert.equal(r.needs.type, 'confirm_large');
  assert.equal(L.state.entries.length, n);
  r = L.handle('haan');
  assert.equal(r.type, 'saved');
  assert.equal(L.state.entries.length, n + 1);
  r = L.handle('500000 ka maal becha');
  r = L.handle('nahi');
  assert.equal(r.type, 'cancelled');
  assert.equal(L.state.entries.length, n + 1);
});

test('dues list, stock list, stock add', () => {
  const L = fresh();
  let r = L.handle('kiska paisa baaki hai');
  assert.equal(r.type, 'dues');
  assert.ok(r.list.length >= 3);
  assert.equal(r.total, r.list.reduce((s, d) => s + d.balance, 0));
  r = L.handle('tel khatam ho raha hai');
  assert.equal(r.type, 'stock_added');
  assert.ok(r.items.includes('tel'));
  r = L.handle('kal kya kharidna hai');
  assert.equal(r.type, 'stock_list');
  assert.ok(r.items.includes('tel') && r.items.includes('cheeni'));
  L.handle('undo');
  assert.ok(!L.handle('kal kya kharidna hai').items.includes('tel'));
});

test('unrecognised speech saves nothing and shows help after two misses', () => {
  const L = fresh();
  const n = L.state.entries.length;
  assert.equal(L.handle('hello kaise ho').type, 'unknown');
  assert.equal(L.handle('blah blah').type, 'help');
  assert.equal(L.state.entries.length, n);
});

test('uses the best recognition alternative', () => {
  const L = fresh();
  const r = L.handle(['hello world', '500 ka maal becha']);
  assert.equal(r.type, 'saved');
  assert.equal(r.entry.amount, 500);
});

test('data persists across reloads, corrupt storage does not crash', () => {
  const s = mem();
  const a = new Ledger(s);
  a.handle('777 ka maal becha');
  const b = new Ledger(s);
  assert.ok(b.state.entries.some((e) => e.amount === 777));
  s.setItem('bolkhata.v1', '{not json');
  const c = new Ledger(s);
  assert.ok(c.state.customers.length >= 5);
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const d = new Ledger(broken);
  assert.equal(d.handle('100 ka maal becha').type, 'saved');
  const e = new Ledger(null);
  assert.equal(e.handle('100 ka maal becha').type, 'saved');
});

test('reset restores demo data', () => {
  const L = fresh();
  L.handle('Pooja ne 120 udhar liye');
  L.handle('unrecognised gibberish xyz');
  L.reset();
  assert.ok(!L.state.customers.some((c) => c.name === 'Pooja'));
  assert.equal(L.handle('unrecognised gibberish xyz').type, 'unknown');
});

test('follow-up uses recognition alternatives and avoids float precision drift', () => {
  const L = fresh();
  let r = L.handle('maal becha');
  assert.equal(r.type, 'ask');
  r = L.handle(['hello', '300']);
  assert.equal(r.type, 'saved');
  assert.equal(r.entry.amount, 300);
  assert.equal(r.heard, '300');

  L.handle('Pooja ne 10.1 udhar liye');
  L.handle('Pooja ne 0.2 udhar liye');
  const pay = L.handle('Pooja ne 10.3 de diye');
  assert.equal(pay.balance, 0);
});
