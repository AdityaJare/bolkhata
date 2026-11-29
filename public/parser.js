/*
 * Bol Khata - voice command parser
 * --------------------------------
 * Rule-based (no AI model, no API key). Understands Hindi, Marathi, English and
 * Hinglish, written in Devanagari or Latin letters, as it comes out of speech
 * recognition or a keyboard.
 *
 * Pipeline: text -> tokens -> number merging ("paanch sau" -> 500)
 *           -> intent + customer + amount -> "needs" (what is missing / unsafe).
 *
 * Works in the browser (window.BolParser) and in Node (module.exports) so the
 * same code is unit-tested from the command line.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BolParser = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const RE_DEVA = /[ऀ-ॿ]/;

  /* ------------------------------------------------------------------ */
  /* 1. Text normalisation                                               */
  /* ------------------------------------------------------------------ */

  // NFC splits precomposed nukta letters; drop the nukta, fold chandrabindu.
  function dn(s) {
    return s.normalize('NFC').replace(/़/g, '').replace(/ँ/g, 'ं');
  }

  // Latin spelling-variant key: "paanch"/"panch", "udhaar"/"udhar", "baaki"/"baki".
  function lk(w) {
    return w
      .toLowerCase()
      .replace(/aa/g, 'a')
      .replace(/ee/g, 'i')
      .replace(/ii/g, 'i')
      .replace(/oo/g, 'u')
      .replace(/w/g, 'v')
      .replace(/(.)\1+/g, '$1');
  }

  function normKey(w) {
    return RE_DEVA.test(w) ? dn(w) : lk(w);
  }

  function toAsciiDigits(s) {
    return s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
  }

  function rawTokens(text) {
    let s = dn(String(text == null ? '' : text)).toLowerCase();
    s = toAsciiDigits(s);
    s = s.replace(/(\d),(?=\d{2,3}(?!\d))/g, '$1'); // 1,500 -> 1500
    s = s.replace(/(\d)([^\d\s.,])/gu, '$1 $2').replace(/([^\d\s.,])(\d)/gu, '$1 $2'); // 500rs -> 500 rs
    s = s.replace(/₹/g, ' rupaye ').replace(/(^|\s)rs\.?(?=\s|$)/g, ' rupaye ');
    s = s.replace(/[^\p{L}\p{M}\p{N}.]+/gu, ' ');
    s = s.replace(/(^|\s)\.+|\.+(?=\s|$)/g, ' ');
    return s.trim().split(/\s+/).filter(Boolean);
  }

  /* ------------------------------------------------------------------ */
  /* 2. Vocabulary (canonical word -> spelling variants)                 */
  /* ------------------------------------------------------------------ */

  const WORDS = {
    // particles
    ne: 'ne ने',
    ko: 'ko को la ला',
    ka: 'ka ke ki का के की ची चे चा',
    se: 'se से kadun कडून',
    pe: 'par pe पर पे mein me में madhe मध्ये',
    rupaye: 'rupaye rupaiye rupay rupaya rupees rupee rs rupayanche paisa paise money पैसा पैसे रुपये रुपए रुपया रु',
    // verbs
    liya: 'liya liye li lia लिया लिए लिये ली ले ghetla ghetle ghetli घेतला घेतले घेतली',
    diya: 'diya diye de dile dila dili दिया दिए दिये दी दे दिले दिला दिली',
    jama: 'jama जमा',
    wapas: 'wapas parat वापस परत',
    chukaya: 'chukaya chukaye chukai chukvle चुकाया चुकाए चुकाये चुकवले',
    mila: 'mila mile mili milale मिला मिले मिली मिळाले',
    bhara: 'bhara bhare bhari bharle भरा भरे भरी भरले',
    becha: 'becha beche bechi bech bikri bika bike biki sale sold vikla vikle vikli vikri बेचा बेचे बेची बिक्री बिका बिके विकला विकले विकली विक्री सेल',
    kharcha: 'kharcha kharch kharacha expense खर्च खर्चा खर्चले',
    kharida: 'kharida kharide kharidi kharedi खरीदा खरीदे खरीदी खरेदी',
    lena: 'lena lene lana mangvana mangana kharidna kharidni ghyaycha ghyayche ghyayachi लेना लेने लाना मंगवाना मंगाना खरीदना खरीदनी घ्यायचे घ्यायचं घ्यायचा आणायची आणायचे आणायचा anaychi anayche',
    udhar: 'udhar udhari uthar उधार उधारी उधारीवर',
    likho: 'likho likh likha likhna note add lihi लिखो लिख लिखा लिहा लिही जोड़ो जोड़',
    // questions / reports
    baaki: 'baki baqi shillak balance due dues owe owes owns बाकी बाकि शिल्लक बैलेंस',
    kitna: 'kitna kitne kitni kiti kinta kitana कितना कितने कितनी किती',
    kiska: 'kiska kiske kiski kisko kinka kuna kunache kunacha kunachi kunala kon kaun konacha konachi konache konala who whose कौन कोण किसका किसके किसकी किसको किनका कुणा कुणाचे कुणाचा कुणाची कुणाला कोणा कोणाचा कोणाची कोणाचे कोणाला',
    sab: 'sab sabka sabke sabki sabhi sarv सब सबका सबके सबकी सभी सर्व',
    hisaab: 'hisab hishob hisheb हिसाब हिशेब हिशोब',
    summary: 'summary total ekun सारांश टोटल एकूण',
    profit: 'profit munafa nafa faida fayda kamaya kamai kamaaya kamavle नफा मुनाफा फायदा कमाया कमाई कमावले',
    aaj: 'aaj today aajcha aajchi आज आजचा आजची',
    kal: 'kal udya कल उद्या',
    kya: 'kya kay क्या काय',
    list: 'list yadi लिस्ट सूची यादी',
    maal: 'maal mal saman stock item सामान माल स्टॉक',
    reorder: 'reorder रीऑर्डर',
    // stock
    khatam: 'khatam khatm khalas finish finished sampla sampli sampale samapt खत्म खतम खलास संपला संपली संपले',
    kam: 'kam कम',
    rahi: 'rahi raha rahe gayi gaya gaye रही रहा रहे गयी गया गये गई',
    // control
    undo: 'undo cancel delete hatao hata hatado radd raddh kadha रद्द हटाओ हटा हटादो काढा',
    nahi: 'nahi nahin nai nako galat sorry नहीं नही नाही नको गलत चूक',
    yes: 'han ha yes ok okay theek thik sahi barobar bilkul hoy हाँ हां हा होय ठीक सही बरोबर बिलकुल',
    help: 'help madad मदद',
    hai: 'hai hain ho hoga tha thi hota hote aahe aahet है हैं हो होगा था थी होता आहे आहेत',
    filler:
      'mujhe mera mere meri abhi zara jara please plz pls batao bata bolo bol karo kar karna sir mala majha majhe majhi sanga bataiye aur ya and or ' +
      'maine mainne main humne hamne hum aapne tumne mi ' +
      'मुझे मेरा मेरे मेरी अभी ज़रा जरा बताओ बताइए बोलो करो करना मला माझा माझे सांगा बता और या आणि मैंने मैने हमने मी',
  };

  // [value, variants]
  const NUMS = [
    [0, 'zero shunya शून्य'],
    [1, 'ek एक'],
    [2, 'doh don दोन'],
    [3, 'teen tin तीन'],
    [4, 'char चार'],
    [5, 'panch pach पांच पाँच पाच'],
    [6, 'chhe chhah che saha छह छः छे सहा'],
    [7, 'sat सात'],
    [8, 'ath आठ'],
    [9, 'nau nav नौ नऊ'],
    [10, 'das daha दस दहा'],
    [11, 'gyarah akra ग्यारह अकरा'],
    [12, 'barah bara बारह बारा'],
    [13, 'terah tera तेरह तेरा'],
    [14, 'chaudah choda चौदह चौदा'],
    [15, 'pandrah pandhra पंद्रह पंधरा'],
    [16, 'solah sola सोलह सोळा'],
    [17, 'satrah satra सत्रह सतरा'],
    [18, 'atharah athra अठारह अठरा'],
    [19, 'unnis ekonis उन्नीस एकोणीस'],
    [20, 'bis vis बीस वीस'],
    [25, 'pachchis pachis पच्चीस पंचवीस'],
    [30, 'tis tees तीस'],
    [40, 'chalis चालीस चाळीस'],
    [50, 'pachas panas पचास पन्नास'],
    [60, 'sath साठ'],
    [70, 'sattar सत्तर'],
    [75, 'pachattar पचहत्तर'],
    [80, 'assi ashi अस्सी ऐंशी'],
    [90, 'nabbe nabbad नब्बे नव्वद'],
    [200, 'dohshe दोनशे'],
    [300, 'tinshe तीनशे'],
    [400, 'charshe चारशे'],
    [500, 'pachshe पाचशे'],
    [600, 'sahashe सहाशे'],
    [700, 'satshe सातशे'],
    [800, 'athshe आठशे'],
    [900, 'navshe नऊशे'],
  ];

  // Hindi 21-99 (irregular, so listed out). Index 0 is 21.
  const HINDI_21_99 =
    'ikkis baais teis chaubis pachchis chhabbis sattais atthais unattis tees ' +
    'ikattis battis taintis chauntis paintis chhattis saintis adtis untalis chalis ' +
    'iktalis bayalis taintalis chavalis paintalis chhiyalis saintalis adtalis unchas pachas ' +
    'ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath sath ' +
    'iksath basath tirsath chausath painsath chhiyasath sadsath adsath unhattar sattar ' +
    'ikhattar bahattar tihattar chauhattar pachattar chhihattar sattattar athattar unasi assi ' +
    'ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi athasi navasi nabbe ' +
    'ikyanve baanve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve';

  const LOOKUP = new Map();

  function addLookup(variants, entry) {
    for (const v of variants.split(/\s+/)) {
      if (v) LOOKUP.set(normKey(v), entry);
    }
  }

  for (const [canon, variants] of Object.entries(WORDS)) addLookup(variants, { k: 'w', c: canon });
  for (const [val, variants] of NUMS) addLookup(variants, { k: 'nw', v: val });
  HINDI_21_99.split(/\s+/).forEach((w, i) => LOOKUP.set(normKey(w), { k: 'nw', v: 21 + i }));
  // "do" means 2 but is also the verb "give/put" - resolved by what follows it.
  LOOKUP.set('do', { k: 'nw', v: 2, amb: true });
  LOOKUP.set('दो', { k: 'nw', v: 2, amb: true });
  addLookup('sau sao shambhar she shey sey सौ शे शंभर', { k: 'mult', v: 100 });
  addLookup('hazar hajar sahasra हजार', { k: 'mult', v: 1000 });
  addLookup('lakh lac lakhs लाख', { k: 'mult', v: 100000 });
  addLookup('dedh dhedh डेढ', { k: 'frac', v: 1.5 });
  addLookup('dhai adich ढाई अडीच', { k: 'frac', v: 2.5 });
  addLookup('sava सवा', { k: 'frac', v: 1.25 });
  addLookup('saade sade saadhe sadhe साढे साडे', { k: 'half' });

  const ATTACHED = { 'ने': 'ne', 'ला': 'ko', 'को': 'ko', 'का': 'ka', 'के': 'ka', 'की': 'ka', 'चे': 'ka', 'ची': 'ka', 'चा': 'ka', 'से': 'se', 'कडून': 'se' };

  /* ------------------------------------------------------------------ */
  /* 3. Name matching (script-independent "skeletons")                   */
  /* ------------------------------------------------------------------ */

  const DEVA_CONS = {
    'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'ङ': 'n',
    'च': 'c', 'छ': 'c', 'ज': 'j', 'झ': 'j', 'ञ': 'n',
    'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n',
    'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n',
    'प': 'p', 'फ': 'p', 'ब': 'b', 'भ': 'b', 'म': 'm',
    'य': '', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v',
    'श': 's', 'ष': 's', 'स': 's', 'ह': '', 'ं': 'n',
  };

  /** Consonant skeleton: "Ramesh" and "रमेश" both give "rms". */
  function skeleton(word) {
    let s = '';
    const w = dn(String(word)).toLowerCase();
    if (RE_DEVA.test(w)) {
      for (const ch of w) s += DEVA_CONS[ch] !== undefined ? DEVA_CONS[ch] : /[a-z]/.test(ch) ? ch : '';
      s = s.replace(/[aeiouy]/g, '');
    } else {
      s = w
        .replace(/[^a-z]/g, '')
        .replace(/c(?!h)/g, 'k')
        .replace(/q/g, 'k')
        .replace(/x/g, 'ks')
        .replace(/z/g, 'j')
        .replace(/w/g, 'v')
        .replace(/f/g, 'p')
        .replace(/[aeiouy]/g, '')
        .replace(/h/g, '');
    }
    return s.replace(/(.)\1+/g, '$1');
  }

  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function nameSkeletons(name) {
    return String(name).split(/\s+/).map(skeleton).filter(Boolean);
  }

  /**
   * Match spoken name tokens against known customers.
   * status: exact | ambiguous | fuzzy | none
   */
  function matchCustomer(nameTokens, customers) {
    const G = nameTokens.map(skeleton).filter(Boolean);
    if (!G.length || !customers.length) return { status: 'none', matches: [] };
    const exact = [];
    const partial = [];
    for (const c of customers) {
      const C = nameSkeletons(c.name);
      if (!C.length) continue;
      if (C.join(' ') === G.join(' ')) exact.push(c);
      else if (G.every((g) => C.includes(g))) partial.push(c);
    }
    if (exact.length === 1) return { status: 'exact', matches: exact };
    if (exact.length > 1) return { status: 'ambiguous', matches: exact };
    if (partial.length === 1) return { status: 'exact', matches: partial, partial: true };
    if (partial.length > 1) return { status: 'ambiguous', matches: partial };
    const fuzzy = customers.filter((c) =>
      nameSkeletons(c.name).some((ct) => ct.length >= 3 && G.some((g) => g.length >= 3 && lev(g, ct) <= 1))
    );
    if (fuzzy.length) return { status: 'fuzzy', matches: fuzzy };
    return { status: 'none', matches: [] };
  }

  /* ------------------------------------------------------------------ */
  /* 4. Tokenising and number merging                                    */
  /* ------------------------------------------------------------------ */

  function classify(raw) {
    if (/^\d+(\.\d+)?$/.test(raw)) return { k: 'd', v: parseFloat(raw) };
    const e = LOOKUP.get(normKey(raw));
    if (e) return e;
    // Marathi attached hundreds: "dohshe" handled in table; also "pachshe" style
    const m = /^(.+?)(shey|she|sey)$/.exec(normKey(raw));
    if (m) {
      const b = LOOKUP.get(m[1]);
      if (b && b.k === 'nw' && b.v >= 2 && b.v <= 9) return { k: 'nw', v: b.v * 100 };
    }
    return null;
  }

  function splitAttached(raw, customers) {
    if (RE_DEVA.test(raw)) {
      const m = /^(.{3,}?)(ने|ला|को|का|के|की|चे|ची|चा|से|कडून)$/.exec(raw);
      if (m) return [m[1], { k: 'w', c: ATTACHED[m[2]] }];
    } else if (raw.length > 4) {
      const m = /^(.{3,})(ne|la)$/.exec(raw);
      if (m && customers.length) {
        const st = matchCustomer([m[1]], customers).status;
        if (st === 'exact' || st === 'ambiguous') return [m[1], { k: 'w', c: m[2] === 'ne' ? 'ne' : 'ko' }];
      }
    }
    return null;
  }

  const isNumKind = (k) => k === 'd' || k === 'nw' || k === 'mult' || k === 'frac' || k === 'half';

  function tokenize(text, customers) {
    const items = [];
    for (const raw of rawTokens(text)) {
      const e = classify(raw);
      if (e) {
        items.push({ raw, e });
        continue;
      }
      const sp = splitAttached(raw, customers || []);
      if (sp) {
        items.push({ raw: sp[0], e: null });
        items.push({ raw: raw.slice(sp[0].length), e: sp[1] });
      } else {
        items.push({ raw, e: null });
      }
    }

    // "do" is a number only when followed by sau/hazar/lakh or "rupaye".
    for (let i = 0; i < items.length; i++) {
      const e = items[i].e;
      if (e && e.amb) {
        const nx = items[i + 1] && items[i + 1].e;
        const ok = nx && (nx.k === 'mult' || (nx.k === 'w' && nx.c === 'rupaye'));
        if (!ok) items[i].e = { k: 'w', c: 'filler' };
      }
    }

    const out = [];
    let i = 0;
    while (i < items.length) {
      const e = items[i].e;
      if (!e) {
        out.push({ t: 'x', raw: items[i].raw });
        i++;
        continue;
      }
      if (!isNumKind(e.k)) {
        out.push({ t: 'w', c: e.c, raw: items[i].raw });
        i++;
        continue;
      }
      // a run of number-like tokens
      let total = 0, cur = 0, half = false, sawMult = false, sawDigit = false, j = i, last = null;
      while (j < items.length && items[j].e && isNumKind(items[j].e.k)) {
        const x = items[j].e;
        if (x.k === 'd' && (cur > 0 || total > 0 || last === 'nw')) break;
        if (x.k === 'nw' && last === 'd') break;
        if (x.k === 'd') { cur += x.v; sawDigit = true; }
        else if (x.k === 'nw') cur += x.v;
        else if (x.k === 'frac') cur += x.v;
        else if (x.k === 'half') half = true;
        else if (x.k === 'mult') {
          sawMult = true;
          let base = cur + (half ? 0.5 : 0);
          if (base === 0) base = 1;
          if (x.v === 100) cur = base * 100;
          else { total += base * x.v; cur = 0; }
          half = false;
        }
        last = x.k;
        j++;
      }
      const value = total + cur + (half ? 0.5 : 0);
      const nx = items[j] && items[j].e;
      const rupee = nx && nx.k === 'w' && nx.c === 'rupaye';
      const qty = !sawDigit && !sawMult && value < 10 && !rupee;
      out.push({ t: 'n', v: value, qty });
      i = j === i ? i + 1 : j;
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* 5. Intent detection                                                 */
  /* ------------------------------------------------------------------ */

  const PERSON_PARTICLES = new Set(['ne', 'ko', 'se']);

  function findCustomer(toks, customers) {
    // runs of unknown words (possible names)
    const runs = [];
    let cur = null;
    toks.forEach((t, idx) => {
      if (t.t === 'x') {
        if (!cur) { cur = { start: idx, idxs: [] }; runs.push(cur); }
        cur.idxs.push(idx);
      } else cur = null;
    });
    let best = null;
    let fuzzy = null;
    for (const run of runs) {
      const n = run.idxs.length;
      for (let size = Math.min(3, n); size >= 1; size--) {
        for (let s = 0; s + size <= n; s++) {
          const idxs = run.idxs.slice(s, s + size);
          const m = matchCustomer(idxs.map((k) => toks[k].raw), customers);
          if (m.status === 'exact' || m.status === 'ambiguous') {
            if (!best || size > best.size) best = { size, idxs, m };
          } else if (m.status === 'fuzzy' && !fuzzy) fuzzy = { size, idxs, m };
        }
      }
    }
    const pick = best || fuzzy;
    if (!pick) return null;
    return {
      status: pick.m.status,
      matches: pick.m.matches,
      idxs: pick.idxs,
      nameText: pick.idxs.map((k) => toks[k].raw).join(' '),
    };
  }

  function grammarName(toks, allowKa) {
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.t === 'w' && (PERSON_PARTICLES.has(t.c) || (allowKa && t.c === 'ka'))) {
        const idxs = [];
        for (let k = i - 1; k >= 0 && toks[k].t === 'x' && idxs.length < 3; k--) idxs.unshift(k);
        if (idxs.length) return { idxs, nameText: idxs.map((k) => toks[k].raw).join(' ') };
      }
    }
    return null;
  }

  function pickAmount(toks, last, allowQty) {
    const cands = [];
    toks.forEach((t, i) => {
      if (t.t === 'n' && (allowQty || !t.qty)) cands.push({ v: t.v, i });
    });
    if (!cands.length) return { amount: null, count: 0 };
    if (last) return { amount: cands[cands.length - 1].v, count: cands.length };
    const withRupee = cands.find((c) => toks[c.i + 1] && toks[c.i + 1].t === 'w' && toks[c.i + 1].c === 'rupaye');
    return { amount: (withRupee || cands[0]).v, count: cands.length };
  }

  const TRANSACTIONS = ['sale', 'expense', 'credit', 'payment'];

  function parse(text, ctx) {
    ctx = ctx || {};
    const customers = ctx.customers || [];
    const toks = tokenize(text, customers);
    const words = toks.filter((t) => t.t === 'w').map((t) => t.c);
    const has = (c) => words.includes(c);
    const hasAny = (...cs) => cs.some(has);

    const out = {
      raw: String(text == null ? '' : text),
      intent: 'unknown',
      amount: null,
      label: null,
      item: null,
      customer: { status: 'none', matches: [], nameText: null },
      needs: null,
    };

    const first = toks[0];
    const startsNegative = first && first.t === 'w' && first.c === 'nahi';
    const { amount, count } = pickAmount(toks, startsNegative);
    const noAmount = amount == null;

    // customer
    let cust = findCustomer(toks, customers);
    if (!cust) {
      const g = grammarName(toks, hasAny('kitna', 'baaki', 'hisaab'));
      if (g) cust = { status: 'none', matches: [], idxs: g.idxs, nameText: g.nameText };
    }
    if (cust) out.customer = { status: cust.status, matches: cust.matches, nameText: cust.nameText };
    const hasName = !!cust;
    const strongName = !!cust && (cust.status === 'exact' || cust.status === 'ambiguous');
    const nameIdx = new Set(cust ? cust.idxs : []);

    // ---- control words
    if (has('undo') && noAmount) { out.intent = 'undo'; return out; }
    if (has('help') && noAmount) { out.intent = 'help'; return out; }
    if (startsNegative) {
      if (!noAmount) { out.intent = 'correct'; out.amount = amount; return finish(out, ctx); }
      out.intent = 'negative';
      return out;
    }
    if (has('galat') || (has('nahi') && !noAmount)) {
      if (!noAmount) { out.intent = 'correct'; out.amount = amount; return finish(out, ctx); }
    }

    // ---- reports
    if ((has('kya') && hasAny('lena')) || has('reorder') || (has('list') && hasAny('maal', 'lena'))) {
      out.intent = 'stock_list';
      return out;
    }
    if ((hasAny('baaki', 'udhar') && hasAny('kiska', 'sab')) || (has('list') && hasAny('baaki', 'udhar'))) {
      out.intent = 'dues';
      return out;
    }
    if (noAmount && !strongName && !(cust && cust.status === 'none') && (hasAny('hisaab', 'summary', 'profit') || (has('aaj') && hasAny('kitna', 'becha', 'kharcha')))) {
      out.intent = 'summary';
      return out;
    }
    if (noAmount && hasName && hasAny('baaki', 'hisaab', 'kitna', 'balance')) {
      out.intent = 'balance';
      return finish(out, ctx);
    }

    // ---- stock
    if (has('khatam') || (noAmount && has('kam') && hasAny('rahi', 'hai')) || (has('lena') && noAmount && !has('kya'))) {
      const item = toks.filter((t) => t.t === 'x').map((t) => t.raw).join(' ');
      out.intent = 'stock_add';
      out.item = item || null;
      return finish(out, ctx);
    }

    // ---- transactions
    const strongPay = hasAny('jama', 'wapas', 'chukaya', 'mila', 'bhara');
    const hasNe = has('ne');
    const hasKo = has('ko');
    let intent = null;

    if (hasName && strongPay) intent = 'payment';
    else if (has('udhar')) {
      if (hasName && hasNe && has('diya') && !has('liya') && !hasKo) intent = 'payment';
      else intent = 'credit';
    } else if (hasName && has('likho') && (has('baaki') || !noAmount)) intent = 'credit';
    else if (hasName && hasNe && has('diya')) intent = 'payment';
    else if (hasName && hasKo && has('diya') && !noAmount) intent = 'credit';
    else if (has('kharcha') || has('kharida') && !(hasName && hasNe)) intent = 'expense';
    else if (has('becha') || (has('kharida') && hasName && hasNe)) intent = 'sale';
    else if ((has('diya') || has('bhara')) && !noAmount) intent = 'expense';

    if (!intent) {
      if (!noAmount && count === 1 && toks.length <= 3) out.intent = 'unknown';
      return out;
    }

    out.intent = intent;
    out.amount = amount;
    if (intent === 'expense') {
      const label = toks.filter((t, i) => t.t === 'x' && !nameIdx.has(i)).map((t) => t.raw).join(' ');
      out.label = label || (has('kharida') ? 'maal' : null);
      if (hasName && out.customer.status === 'none') out.customer = { status: 'none', matches: [], nameText: null };
    }
    if (intent === 'sale' && hasName && out.customer.status !== 'none') out.label = out.customer.nameText;
    return finish(out, ctx);
  }

  /* ------------------------------------------------------------------ */
  /* 6. "needs": what is missing or unsafe before we save anything       */
  /* ------------------------------------------------------------------ */

  const NEEDS_AMOUNT = new Set(['sale', 'expense', 'credit', 'payment', 'correct']);
  const NEEDS_NAME = new Set(['credit', 'payment', 'balance']);

  function chooseOptions(p) {
    const opts = p.customer.matches.map((c) => ({ id: c.id, name: c.name }));
    if (p.customer.status === 'fuzzy' && p.customer.nameText) opts.push({ id: null, name: p.customer.nameText, isNew: true });
    return opts;
  }

  function finish(p, ctx) {
    p.needs = computeNeeds(p, ctx || {});
    return p;
  }

  function computeNeeds(p, ctx) {
    if (NEEDS_NAME.has(p.intent)) {
      const st = p.customer.status;
      if (st === 'none' && !p.customer.nameText) return { type: 'name' };
      if (st === 'ambiguous' || st === 'fuzzy') return { type: 'choose', options: chooseOptions(p) };
    }
    if (NEEDS_AMOUNT.has(p.intent) && p.amount == null) return { type: 'amount' };
    if (p.intent === 'stock_add' && !p.item) return { type: 'item' };
    if (NEEDS_AMOUNT.has(p.intent) && p.amount != null && !p.confirmed) {
      const typ = ctx.typicalAmount || 0;
      if (p.amount > 100000 || (typ > 0 && p.amount >= 2000 && p.amount > 10 * typ)) {
        return { type: 'confirm_large' };
      }
    }
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* 7. Follow-up answers (after the app asked a question)               */
  /* ------------------------------------------------------------------ */

  const ORDINALS = [
    ['pehla pehle pahila pahile first one 1 पहला पहले पहिला', 0],
    ['dusra doosra dusre dusri dusara second two 2 दूसरा दुसरा दूसरे', 1],
    ['teesra tisra third three 3 तीसरा तिसरा', 2],
  ];

  function isYes(text, ctx) {
    const toks = tokenize(text, (ctx && ctx.customers) || []);
    const ws = toks.filter((t) => t.t === 'w').map((t) => t.c);
    const raws = rawTokens(text);
    return ws.includes('yes') || raws.includes('ho') || raws.includes('हो');
  }

  function isNo(text, ctx) {
    const toks = tokenize(text, (ctx && ctx.customers) || []);
    return toks.some((t) => t.t === 'w' && (t.c === 'nahi' || t.c === 'undo'));
  }

  /**
   * pending: the `needs` object we asked about, plus `parsed` (the half-built command).
   * Returns { action: 'update', parsed } | { action: 'cancel' } | { action: 'again' }
   */
  function resolveFollowUp(pending, text, ctx) {
    ctx = ctx || {};
    const customers = ctx.customers || [];
    const p = JSON.parse(JSON.stringify(pending.parsed));
    const type = pending.needs.type;

    if (type === 'confirm_large' || type === 'confirm_heard') {
      if (isYes(text, ctx)) {
        p.confirmed = true;
        p.needs = type === 'confirm_heard' ? null : computeNeeds(p, ctx);
        return { action: 'update', parsed: p };
      }
      return { action: 'cancel' };
    }

    if (isNo(text, ctx) && type !== 'choose') return { action: 'cancel' };

    const toks = tokenize(text, customers);

    if (type === 'amount') {
      const { amount } = pickAmount(toks, true, true);
      if (amount == null) return { action: 'again' };
      p.amount = amount;
      p.needs = computeNeeds(p, ctx);
      return { action: 'update', parsed: p };
    }

    if (type === 'item') {
      const item = toks.filter((t) => t.t === 'x').map((t) => t.raw).join(' ');
      if (!item) return { action: 'again' };
      p.item = item;
      p.needs = computeNeeds(p, ctx);
      return { action: 'update', parsed: p };
    }

    if (type === 'name') {
      let c = findCustomer(toks, customers);
      if (!c) {
        const xs = toks.filter((t) => t.t === 'x').map((t) => t.raw);
        if (!xs.length) return { action: 'again' };
        c = { status: 'none', matches: [], nameText: xs.slice(0, 3).join(' ') };
      }
      p.customer = { status: c.status, matches: c.matches, nameText: c.nameText };
      p.needs = computeNeeds(p, ctx);
      return { action: 'update', parsed: p };
    }

    if (type === 'choose') {
      const opts = pending.needs.options;
      // ordinal: "pehla", "2"
      const raws = rawTokens(text).map((r) => normKey(r));
      for (const [list, idx] of ORDINALS) {
        if (opts[idx] && list.split(' ').some((w) => raws.includes(normKey(w)))) {
          return { action: 'update', parsed: applyChoice(p, opts[idx], ctx) };
        }
      }
      const reply = rawTokens(text).map(skeleton).filter(Boolean);
      let bestIdx = -1, bestScore = 0, tie = false;
      opts.forEach((o, i) => {
        const sk = nameSkeletons(o.name);
        const score = reply.filter((r) => sk.includes(r)).length;
        if (score > bestScore) { bestScore = score; bestIdx = i; tie = false; }
        else if (score === bestScore && score > 0) tie = true;
      });
      if (bestIdx >= 0 && !tie) return { action: 'update', parsed: applyChoice(p, opts[bestIdx], ctx) };
      if (isNo(text, ctx)) return { action: 'cancel' };
      return { action: 'again' };
    }

    return { action: 'cancel' };
  }

  function applyChoice(p, opt, ctx) {
    if (opt.id != null) {
      const c = ((ctx && ctx.customers) || []).find((x) => x.id === opt.id) || { id: opt.id, name: opt.name };
      p.customer = { status: 'exact', matches: [c], nameText: c.name };
    } else {
      p.customer = { status: 'none', matches: [], nameText: opt.name };
    }
    p.needs = computeNeeds(p, ctx);
    return p;
  }

  return { parse, resolveFollowUp, isYes, isNo, tokenize, matchCustomer, skeleton, rawTokens, lev };
});
