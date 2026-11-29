/*
 * Bol Khata - UI, speech input and speech output.
 * Voice uses the browser's built-in Web Speech API: no API key, no server, no cost.
 * If voice is missing or fails, the typed box and tappable examples do the same job.
 */
(function () {
  'use strict';

  const { Ledger } = window.BolLedger;
  const I = window.BolI18n;
  const $ = (id) => document.getElementById(id);

  let store = null;
  try { store = window.localStorage; store.getItem('x'); } catch (_) { store = null; }

  const ledger = new Ledger(store);
  let lang = (ledger.state.lang || 'hi-IN').slice(0, 2);
  if (!I.S[lang]) lang = 'hi';
  const T = (k, p) => I.t(lang, k, p);
  const rs = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

  /* ---------- speech recognition ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  let listening = false;
  let noSpeechTimer = null;
  let gotResult = false;
  let autoRelisten = 0;

  /* ---------- speech output ---------- */
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let speakSeq = 0;
  function speak(text, then) {
    const seq = ++speakSeq;
    if (!synth || !text) { if (then) then(); return; }
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = I.S[lang].speechLang;
      const voices = synth.getVoices();
      const v = voices.find((x) => x.lang === u.lang) ||
        voices.find((x) => x.lang.slice(0, 2) === u.lang.slice(0, 2)) ||
        (lang === 'mr' ? (voices.find((x) => x.lang === 'hi-IN') || voices.find((x) => x.lang.slice(0, 2) === 'hi')) : null);
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = 0.95;
      let done = false;
      const fin = () => { if (!done) { done = true; if (then && seq === speakSeq) then(); } };
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, Math.min(9000, 1500 + text.length * 90)); // never get stuck waiting on a voice
      synth.speak(u);
    } catch (_) { if (then && seq === speakSeq) then(); }
  }

  /* ---------- rendering ---------- */
  function showNotice(msg) { const n = $('notice'); n.textContent = msg || ''; n.hidden = !msg; }

  function renderTotals() {
    const s = ledger.summary();
    $('totSales').textContent = rs(s.sales);
    $('totExp').textContent = rs(s.expenses);
    $('totProfit').textContent = rs(s.profit);
  }

  function entryLine(e) {
    const c = e.customerId ? ledger.customerById(e.customerId) : null;
    const who = c ? c.name : e.label || '';
    const sign = e.type === 'sale' || e.type === 'payment' ? '+' : '−';
    const d = new Date(e.ts);
    const when = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' ' +
      d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    const li = document.createElement('li');
    const left = document.createElement('div');
    left.textContent = T(e.type) + (who ? ' · ' + who : '');
    const sm = document.createElement('small');
    sm.textContent = when;
    left.appendChild(sm);
    const right = document.createElement('span');
    right.className = 'amt ' + (e.type === 'credit' || e.type === 'expense' ? 'due' : 'ok');
    right.textContent = sign + rs(e.amount);
    li.append(left, right);
    return li;
  }

  function renderRecent() {
    const ul = $('recent');
    ul.replaceChildren(...ledger.recent(5).map(entryLine));
  }

  function renderChips() {
    const box = $('chips');
    box.replaceChildren();
    I.S[lang].examples.forEach((ex) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = ex;
      b.addEventListener('click', () => submit(ex));
      box.appendChild(b);
    });
  }

  function renderCustomers() {
    const ul = $('custList');
    const rows = ledger.state.customers
      .map((c) => ({ c, b: ledger.balanceOf(c.id) }))
      .sort((a, b) => b.b - a.b);
    ul.replaceChildren(...rows.map(({ c, b }) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'row';
      const n = document.createElement('span'); n.textContent = c.name;
      const a = document.createElement('span');
      a.className = 'amt ' + (b > 0 ? 'due' : 'ok');
      a.textContent = b > 0 ? rs(b) : b < 0 ? T('advance') + ' ' + rs(-b) : '✓';
      btn.append(n, a);
      btn.addEventListener('click', () => openCustomer(c.id));
      li.appendChild(btn);
      return li;
    }));
  }

  function openCustomer(id) {
    const c = ledger.customerById(id);
    if (!c) return;
    const b = ledger.balanceOf(id);
    $('custList').hidden = true; $('custTitle').hidden = true; $('custDetail').hidden = false;
    $('custName').textContent = c.name;
    $('custBal').textContent = b > 0 ? T('due') + ' ' + rs(b) : b < 0 ? T('advance') + ' ' + rs(-b) : T('noDues');
    $('custHist').replaceChildren(...ledger.history(id).map(entryLine));
  }
  function closeCustomer() { $('custList').hidden = false; $('custTitle').hidden = false; $('custDetail').hidden = true; }

  function renderReorder() {
    const ul = $('reList');
    const items = ledger.state.stock;
    $('reEmpty').hidden = items.length > 0;
    ul.replaceChildren(...items.map((s) => {
      const li = document.createElement('li');
      const n = document.createElement('span'); n.textContent = s.item;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ghost'; b.textContent = T('remove');
      b.addEventListener('click', () => { ledger.removeStock(s.item); renderReorder(); });
      li.append(n, b);
      return li;
    }));
  }

  function renderStatic() {
    document.documentElement.lang = lang;
    $('appName').textContent = T('app');
    $('tagline').textContent = T('tagline');
    $('lblSales').textContent = T('sales'); $('lblExp').textContent = T('expenses'); $('lblProfit').textContent = T('profit');
    $('typedInput').placeholder = T('typePlaceholder');
    $('typedSend').textContent = T('send');
    $('tryTitle').textContent = T('tryThese');
    $('recentTitle').textContent = T('recent');
    $('custTitle').textContent = T('customersTitle');
    $('custBack').textContent = '← ' + T('back');
    $('reTitle').textContent = T('reorderTitle');
    $('reEmpty').textContent = T('reorderEmpty');
    $('undoBtn').textContent = '↩ ' + T('undo');
    $('resetDemo').textContent = T('resetDemo');
    const tabs = document.querySelectorAll('.tabs button');
    tabs[0].textContent = '🏠 ' + T('tabHome'); tabs[1].textContent = '👥 ' + T('tabCustomers'); tabs[2].textContent = '🛒 ' + T('tabReorder');
    setMicLabel();
    renderChips();
  }

  function setMicLabel(state) {
    $('micLabel').textContent = state === 'live' ? T('listening') : state === 'busy' ? T('thinking') : T('tapToSpeak');
  }

  function renderAll() {
    renderStatic(); renderTotals(); renderRecent(); renderCustomers(); renderReorder();
  }

  /* ---------- result card ---------- */
  function showCard(res) {
    const d = I.describe(lang, res);
    const card = $('card');
    card.hidden = false;
    card.classList.toggle('warn', res.type === 'ask' || res.type === 'unknown' || res.type === 'help');
    $('cardTag').textContent = d.tag ? T(d.tag) : '';
    $('cardText').textContent = d.text;

    const ch = $('choices');
    ch.replaceChildren();
    if (res.type === 'ask' && res.needs.type === 'choose') {
      res.needs.options.forEach((o) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = o.name;
        b.addEventListener('click', () => submit(o.name));
        ch.appendChild(b);
      });
    }
    if (res.type === 'ask' && res.needs.type === 'confirm_large') {
      [['✓', lang === 'en' ? 'yes' : 'haan'], ['✗', lang === 'en' ? 'no' : 'nahi']].forEach(([label, say]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label; b.style.minWidth = '88px';
        b.addEventListener('click', () => submit(say));
        ch.appendChild(b);
      });
    }
    if (res.type === 'help') {
      const ex = I.S[lang].examples.slice(0, 6);
      $('cardText').textContent = d.text + ': ' + ex.join(' · ');
    }
    $('undoBtn').hidden = !(res.type === 'saved' || res.type === 'stock_added' || res.type === 'corrected');
    return d;
  }

  /* ---------- the one entry point for voice and typed input ---------- */
  function submit(input) {
    stopListening(true);
    setMicLabel('busy');
    let res;
    try {
      res = ledger.handle(input);
    } catch (err) {
      console.error(err);
      res = { type: 'unknown' };
    }
    setMicLabel();
    if (res.type === 'empty') return;
    $('heard').textContent = res.heard ? T('heard') + ': “' + res.heard + '”' : '';
    showNotice('');
    const d = showCard(res);
    renderTotals(); renderRecent(); renderCustomers(); renderReorder();
    const wantsAnswer = res.type === 'ask' && SR && autoRelisten < 2 && listeningAllowed;
    speak(d.speak, () => { if (wantsAnswer) { autoRelisten++; startListening(); } });
    if (res.type !== 'ask') autoRelisten = 0;
  }

  /* ---------- voice input ---------- */
  let listeningAllowed = !!SR;

  function startListening() {
    if (!SR || listening) return;
    speakSeq++;
    if (synth) try { synth.cancel(); } catch (_) { /* ignore */ }
    rec = new SR();
    rec.lang = I.S[lang].speechLang;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.continuous = false;
    gotResult = false;
    rec.onstart = () => {
      listening = true;
      $('mic').classList.add('live'); $('mic').setAttribute('aria-pressed', 'true');
      setMicLabel('live');
      $('heard').textContent = '';
      clearTimeout(noSpeechTimer);
      noSpeechTimer = setTimeout(() => { if (!gotResult) { try { rec.stop(); } catch (_) { /* ignore */ } } }, 7000);
    };
    rec.onresult = (ev) => {
      gotResult = true;
      const r = ev.results[ev.results.length - 1];
      const alts = Array.from(r).map((a) => a.transcript);
      $('heard').textContent = '“' + alts[0] + '”';
      if (r.isFinal) { clearTimeout(noSpeechTimer); submit(alts); }
    };
    rec.onerror = (ev) => {
      clearTimeout(noSpeechTimer);
      const code = ev.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        listeningAllowed = false; showNotice(T('micDenied')); $('mic').disabled = true;
      } else if (code === 'network') showNotice(T('netErr'));
      else if (code === 'no-speech' || code === 'audio-capture') showNotice(T('noisy'));
      else if (code !== 'aborted') showNotice(T('noisy'));
    };
    rec.onend = () => {
      clearTimeout(noSpeechTimer);
      const wasHeard = gotResult;
      listening = false;
      $('mic').classList.remove('live'); $('mic').setAttribute('aria-pressed', 'false');
      setMicLabel();
      if (!wasHeard && $('notice').hidden) showNotice(T('noisy'));
    };
    try { rec.start(); } catch (_) { listening = false; showNotice(T('noisy')); }
  }

  function stopListening(silent) {
    clearTimeout(noSpeechTimer);
    if (rec && listening) { try { silent ? rec.abort() : rec.stop(); } catch (_) { /* ignore */ } }
    listening = false;
    $('mic').classList.remove('live'); $('mic').setAttribute('aria-pressed', 'false');
  }

  /* ---------- wiring ---------- */
  $('mic').addEventListener('click', () => { if (listening) stopListening(); else { autoRelisten = 0; startListening(); } });
  $('typed').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('typedInput').value;
    $('typedInput').value = '';
    submit(v);
  });
  $('undoBtn').addEventListener('click', () => submit('undo'));
  $('custBack').addEventListener('click', closeCustomer);
  $('lang').addEventListener('change', (e) => {
    lang = e.target.value;
    ledger.setLang(I.S[lang].speechLang);
    stopListening(true);
    renderAll();
    $('card').hidden = true;
    $('heard').textContent = '';
  });
  $('resetDemo').addEventListener('click', () => {
    if (window.confirm(T('resetAsk'))) { ledger.reset(); $('card').hidden = true; closeCustomer(); renderAll(); }
  });
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== b.dataset.view; });
    if (b.dataset.view === 'viewCustomers') { closeCustomer(); renderCustomers(); }
    if (b.dataset.view === 'viewReorder') renderReorder();
  }));

  if (!SR) {
    $('mic').disabled = true;
    showNotice(T('voiceMissing'));
  }
  if (synth) {
    synth.getVoices();
    if (synth.onvoiceschanged !== undefined) synth.onvoiceschanged = () => synth.getVoices();
  }

  $('lang').value = lang;
  renderAll();
  window.__bolkhata = { ledger, submit }; // handy for demos and tests
})();
