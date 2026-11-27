/*
 * Bol Khata - ledger core
 * -----------------------
 * Holds the shop data (customers, entries, reorder list), runs a voice command
 * through the parser and returns a plain "result" object that the UI turns
 * into a card + spoken reply. No DOM here, so it is unit-tested from Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./parser.js'));
  else root.BolLedger = factory(root.BolParser);
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';

  const KEY = 'bolkhata.v1';
  const DAY = 86400000;

  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const round2 = (n) => (Math.round(n * 100) / 100) || 0;

  function titleCase(s) {
    return String(s || '')
      .trim()
      .split(/\s+/)
      .map((w) => (/[ऀ-ॿ]/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
  }

  function demoData(now) {
    const c = (id, name) => ({ id, name });
    const customers = [
      c('c1', 'Ramesh Patil'), c('c2', 'Ramesh Bhau'), c('c3', 'Sunita Tai'),
      c('c4', 'Mohan Kaka'), c('c5', 'Anita Sharma'),
    ];
    const e = (daysAgo, hour, type, amount, label, customerId) => ({
      id: uid(), ts: now - daysAgo * DAY - (24 - hour) * 3600000 * 0 - (new Date(now).getHours() - hour) * 3600000,
      type, amount, label: label || null, customerId: customerId || null,
    });
    const entries = [
      e(3, 10, 'credit', 450, null, 'c1'), e(3, 12, 'sale', 1800, null), e(2, 11, 'credit', 300, null, 'c3'),
      e(2, 15, 'expense', 600, 'dukan ka kiraya'), e(2, 17, 'sale', 2200, null), e(1, 9, 'credit', 700, null, 'c4'),
      e(1, 13, 'payment', 200, null, 'c1'), e(1, 16, 'credit', 120, null, 'c5'), e(1, 18, 'sale', 1500, null),
      e(0, 8, 'sale', 650, null), e(0, 9, 'expense', 300, 'chai patti'), e(0, 10, 'credit', 250, null, 'c2'),
      e(0, 11, 'sale', 900, null),
    ].map((x) => (x.ts > now ? Object.assign(x, { ts: now - 60000 }) : x));
    return { customers, entries, stock: [{ id: uid(), item: 'cheeni', ts: now - 3600000 }], lang: 'hi-IN' };
  }

  function Ledger(storage, opts) {
    opts = opts || {};
    const now = opts.now || (() => Date.now());
    let state = null;
    let pending = null; // {needs, parsed}
    let fails = 0;
    const undoStack = [];

    function load() {
      try {
        const raw = storage && storage.getItem(KEY);
        if (raw) {
          const s = JSON.parse(raw);
          if (s && Array.isArray(s.customers) && Array.isArray(s.entries)) return s;
        }
      } catch (_) { /* corrupt or blocked storage: fall through to demo data */ }
      return demoData(now());
    }
    function save() {
      try { storage && storage.setItem(KEY, JSON.stringify(state)); } catch (_) { /* storage full or blocked: keep working in memory */ }
    }
    state = load();
    save();

    const customerById = (id) => state.customers.find((c) => c.id === id);
    function balanceOf(id) {
      let b = 0;
      for (const e of state.entries) {
        if (e.customerId !== id) continue;
        if (e.type === 'credit') b += e.amount;
        else if (e.type === 'payment') b -= e.amount;
      }
      return round2(b);
    }
    function typicalAmount() {
      const a = state.entries.slice(-30).map((e) => e.amount).sort((x, y) => x - y);
      return a.length ? a[Math.floor(a.length / 2)] : 0;
    }
    const ctx = () => ({ customers: state.customers, typicalAmount: typicalAmount() });

    function summary() {
      let sales = 0, expenses = 0, count = 0;
      for (const e of state.entries) {
        if (!sameDay(e.ts, now())) continue;
        if (e.type === 'sale') { sales += e.amount; count++; }
        else if (e.type === 'expense') { expenses += e.amount; count++; }
      }
      return { sales: round2(sales), expenses: round2(expenses), profit: round2(sales - expenses), count };
    }
    function dues() {
      return state.customers
        .map((c) => ({ id: c.id, name: c.name, balance: balanceOf(c.id) }))
        .filter((d) => d.balance > 0)
        .sort((a, b) => b.balance - a.balance);
    }

    function ensureCustomer(p) {
      const m = p.customer.matches && p.customer.matches[0];
      if (m && p.customer.status !== 'none') return { customer: customerById(m.id) || m, created: false };
      const name = titleCase(p.customer.nameText);
      const existing = state.customers.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (existing) return { customer: existing, created: false };
      const c = { id: uid(), name };
      state.customers.push(c);
      return { customer: c, created: true };
    }

    function execute(p) {
      if (p.needs) {
        pending = { needs: p.needs, parsed: p };
        return { type: 'ask', needs: p.needs, parsed: p };
      }
      pending = null;
      switch (p.intent) {
        case 'sale':
        case 'expense': {
          const entry = { id: uid(), ts: now(), type: p.intent, amount: p.amount, label: p.label || null, customerId: null };
          state.entries.push(entry);
          undoStack.push({ entryId: entry.id });
          save();
          return { type: 'saved', entry, summary: summary() };
        }
        case 'credit':
        case 'payment': {
          const { customer, created } = ensureCustomer(p);
          if (p.intent === 'payment' && created) {
            state.customers.pop();
            save();
            return { type: 'unknown_customer', name: customer.name };
          }
          const entry = { id: uid(), ts: now(), type: p.intent, amount: p.amount, label: null, customerId: customer.id };
          state.entries.push(entry);
          undoStack.push({ entryId: entry.id, createdCustomerId: created ? customer.id : null });
          save();
          return { type: 'saved', entry, customer, balance: balanceOf(customer.id), created };
        }
        case 'balance': {
          const m = p.customer.matches[0];
          if (!m) return { type: 'unknown_customer', name: p.customer.nameText };
          return { type: 'balance', customer: customerById(m.id), balance: balanceOf(m.id) };
        }
        case 'summary': return { type: 'summary', summary: summary() };
        case 'dues': {
          const list = dues();
          return { type: 'dues', list, total: list.reduce((s, d) => s + d.balance, 0) };
        }
        case 'stock_add': {
          const item = String(p.item).trim();
          if (!state.stock.some((s) => s.item.toLowerCase() === item.toLowerCase())) {
            const s = { id: uid(), item, ts: now() };
            state.stock.push(s);
            undoStack.push({ stockId: s.id });
            save();
          }
          return { type: 'stock_added', item, items: state.stock.map((s) => s.item) };
        }
        case 'stock_list': return { type: 'stock_list', items: state.stock.map((s) => s.item) };
        case 'undo': return undo();
        case 'correct': return correctLast(p.amount);
        case 'help': return { type: 'help' };
        case 'negative': return { type: 'nothing_to_fix' };
        default: return { type: 'unknown' };
      }
    }

    function undo() {
      const a = undoStack.pop();
      if (!a) return { type: 'nothing_to_undo' };
      if (a.entryId) {
        const i = state.entries.findIndex((e) => e.id === a.entryId);
        if (i < 0) return { type: 'nothing_to_undo' };
        const [entry] = state.entries.splice(i, 1);
        if (a.createdCustomerId) state.customers = state.customers.filter((c) => c.id !== a.createdCustomerId);
        save();
        return { type: 'undone', entry, customer: entry.customerId ? customerById(entry.customerId) : null };
      }
      if (a.stockId) {
        const i = state.stock.findIndex((s) => s.id === a.stockId);
        if (i >= 0) state.stock.splice(i, 1);
        save();
        return { type: 'undone', item: true };
      }
      return { type: 'nothing_to_undo' };
    }

    function correctLast(amount) {
      for (let i = undoStack.length - 1; i >= 0; i--) {
        const a = undoStack[i];
        if (!a.entryId) continue;
        const entry = state.entries.find((e) => e.id === a.entryId);
        if (!entry) continue;
        entry.amount = amount;
        save();
        return { type: 'corrected', entry, customer: entry.customerId ? customerById(entry.customerId) : null,
          balance: entry.customerId ? balanceOf(entry.customerId) : null };
      }
      return { type: 'nothing_to_fix' };
    }

    /** Run a spoken or typed sentence. Several recognition alternatives may be passed. */
    function handle(input) {
      const texts = (Array.isArray(input) ? input : [input]).map((t) => String(t == null ? '' : t)).filter((t) => t.trim());
      if (!texts.length) return { type: 'empty' };
      let res;
      if (pending) {
        let f = null;
        let heard = texts[0];
        for (const t of texts) {
          const cand = P.resolveFollowUp(pending, t, ctx());
          if (!f) f = cand;
          if (cand.action !== 'again') { f = cand; heard = t; break; }
        }
        if (f.action === 'cancel') { pending = null; res = { type: 'cancelled' }; }
        else if (f.action === 'again') {
          pending.tries = (pending.tries || 0) + 1;
          if (pending.tries >= 2) { pending = null; res = { type: 'cancelled' }; }
          else res = { type: 'ask', needs: pending.needs, parsed: pending.parsed, retry: true };
        } else res = execute(f.parsed);
        res.heard = heard;
      } else {
        // pick the first recognition alternative that makes sense
        let parsed = null;
        for (const t of texts) {
          const cand = P.parse(t, ctx());
          if (!parsed) parsed = cand;
          if (cand.intent !== 'unknown') { parsed = cand; break; }
        }
        res = execute(parsed);
        res.heard = parsed.raw;
      }
      if (res.type === 'unknown') {
        fails++;
        if (fails >= 2) { res = { type: 'help', afterFails: true }; fails = 0; }
      } else if (res.type !== 'ask') fails = 0;
      res.pending = !!pending;
      return res;
    }

    return {
      handle, undo, summary, dues, balanceOf,
      get state() { return state; },
      get pending() { return pending; },
      cancelPending() { pending = null; },
      history(id) {
        return state.entries.filter((e) => e.customerId === id).sort((a, b) => b.ts - a.ts);
      },
      recent(n) { return state.entries.slice(-n).reverse(); },
      removeStock(item) {
        state.stock = state.stock.filter((s) => s.item !== item);
        save();
      },
      setLang(l) { state.lang = l; save(); },
      reset() {
        state = demoData(now());
        pending = null;
        fails = 0;
        undoStack.length = 0;
        save();
      },
      customerById,
    };
  }

  return { Ledger, demoData, KEY };
});
