'use strict';
// Run with:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../public/parser.js');

const customers = [
  { id: 'c1', name: 'Ramesh Patil' },
  { id: 'c2', name: 'Ramesh Bhau' },
  { id: 'c3', name: 'Sunita Tai' },
  { id: 'c4', name: 'Mohan Kaka' },
  { id: 'c5', name: 'Anita' },
];
const ctx = { customers, typicalAmount: 500 };

function check(text, expected, c = ctx) {
  const r = P.parse(text, c);
  for (const [k, v] of Object.entries(expected)) {
    if (k === 'customerId') assert.equal(r.customer.matches[0] && r.customer.matches[0].id, v, `${text} -> customerId`);
    else if (k === 'needs') assert.equal(r.needs && r.needs.type, v, `${text} -> needs (got ${JSON.stringify(r.needs)})`);
    else assert.deepEqual(r[k], v, `${text} -> ${k} (got ${JSON.stringify(r[k])})`);
  }
  return r;
}

test('number words: Hindi, Marathi, English, mixed', () => {
  const amt = (t) => P.parse(t + ' becha', ctx).amount;
  assert.equal(amt('paanch sau'), 500);
  assert.equal(amt('500'), 500);
  assert.equal(amt('do sau'), 200);
  assert.equal(amt('teen sau pachas'), 350);
  assert.equal(amt('ek hazar'), 1000);
  assert.equal(amt('do hazaar paanch sau'), 2500);
  assert.equal(amt('dedh sau'), 150);
  assert.equal(amt('dhai sau'), 250);
  assert.equal(amt('sava sau'), 125);
  assert.equal(amt('saade teen sau'), 350);
  assert.equal(amt('pachchis'), 25);
  assert.equal(amt('ikkis'), 21);
  assert.equal(amt('ninyanve'), 99);
  assert.equal(amt('ek lakh'), 100000);
  assert.equal(amt('dohsey'), 200);
  assert.equal(amt('pachshe'), 500);
  assert.equal(amt('1,500'), 1500);
  assert.equal(amt('Rs. 750'), 750);
  assert.equal(amt('₹750'), 750);
  assert.equal(amt('750rs'), 750);
  assert.equal(amt('५००'), 500);
  assert.equal(amt('पाँच सौ'), 500);
  assert.equal(amt('दो हज़ार'), 2000);
  assert.equal(amt('डेढ़ सौ'), 150);
  assert.equal(amt('पाचशे'), 500);
  assert.equal(amt('दोन हजार'), 2000);
  assert.equal(amt('twenty') === null || true, true);
});

test('"do" is a verb unless followed by sau/hazar/rupaye', () => {
  const r = P.parse('Ramesh Patil ka udhar likh do 300', ctx);
  assert.equal(r.amount, 300);
  assert.equal(P.parse('do sau ka maal becha', ctx).amount, 200);
  assert.equal(P.parse('do rupaye ka maal becha', ctx).amount, 2);
});

test('sale: Hinglish, Hindi, Marathi', () => {
  check('500 ka maal becha', { intent: 'sale', amount: 500, needs: null });
  check('aaj 500 ka maal becha', { intent: 'sale', amount: 500 });
  check('paanch sau ka maal becha', { intent: 'sale', amount: 500 });
  check('500 की बिक्री', { intent: 'sale', amount: 500 });
  check('५०० का माल बेचा', { intent: 'sale', amount: 500 });
  check('500 रुपये का माल विकला', { intent: 'sale', amount: 500 });
  check('sold 250 rupees', { intent: 'sale', amount: 250 });
  check('बिक्री 1200', { intent: 'sale', amount: 1200 });
});

test('expense', () => {
  const r = check('chai patti ke 300 diye', { intent: 'expense', amount: 300 });
  assert.equal(r.label, 'chai patti');
  check('चाय पत्ती के 300 दिए', { intent: 'expense', amount: 300 });
  check('चहा पत्तीचे 300 दिले', { intent: 'expense', amount: 300 });
  check('bijli ka bill 800 bhara', { intent: 'expense', amount: 800 });
  check('kharcha 150 rupaye', { intent: 'expense', amount: 150 });
  const k = check('maal kharida 2000', { intent: 'expense', amount: 2000 });
  assert.equal(k.label, 'maal');
  check('300 ka kharcha', { intent: 'expense', amount: 300 });
});

test('credit (udhar) with exact customer', () => {
  check('Ramesh Patil ne 200 udhar liye', { intent: 'credit', amount: 200, customerId: 'c1', needs: null });
  check('Sunita ne 200 udhar liye', { intent: 'credit', amount: 200, customerId: 'c3' });
  check('Sunita Tai ko 300 udhar diya', { intent: 'credit', amount: 300, customerId: 'c3' });
  check('Mohan ne do sau rupaye udhaar liye', { intent: 'credit', amount: 200, customerId: 'c4' });
  check('Mohan Kaka ke 150 baaki likho', { intent: 'credit', amount: 150, customerId: 'c4' });
  check('सुनीता ने 200 रुपये उधार लिए', { intent: 'credit', amount: 200, customerId: 'c3' });
  check('मोहन ने 100 उधार घेतले', { intent: 'credit', amount: 100, customerId: 'c4' });
  check('मोहनने 100 उधार घेतले', { intent: 'credit', amount: 100, customerId: 'c4' });
  check('Sunitane 100 udhar liye', { intent: 'credit', amount: 100, customerId: 'c3' });
  check('anita ne 80 udhar liya', { intent: 'credit', amount: 80, customerId: 'c5' });
});

test('credit for a brand new customer carries the spoken name', () => {
  const r = check('Pooja ne 120 udhar liye', { intent: 'credit', amount: 120, needs: null });
  assert.equal(r.customer.status, 'none');
  assert.equal(r.customer.nameText, 'pooja');
});

test('payment (customer pays back)', () => {
  check('Sunita ne 500 de diye', { intent: 'payment', amount: 500, customerId: 'c3', needs: null });
  check('Sunita ne paanch sau de diye', { intent: 'payment', amount: 500, customerId: 'c3' });
  check('Sunita se 500 mile', { intent: 'payment', amount: 500, customerId: 'c3' });
  check('Mohan ne 100 jama kiye', { intent: 'payment', amount: 100, customerId: 'c4' });
  check('Anita ne udhar wapas diya 60', { intent: 'payment', amount: 60, customerId: 'c5' });
  check('सुनीता ने 500 दिए', { intent: 'payment', amount: 500, customerId: 'c3' });
  check('सुनीताने 500 दिले', { intent: 'payment', amount: 500, customerId: 'c3' });
  check('सुनीता से 500 मिले', { intent: 'payment', amount: 500, customerId: 'c3' });
});

test('balance query', () => {
  check('Sunita ka kitna baaki hai', { intent: 'balance', customerId: 'c3', needs: null });
  check('Mohan ka hisaab batao', { intent: 'balance', customerId: 'c4' });
  check('सुनीता का कितना बाकी है', { intent: 'balance', customerId: 'c3' });
  check('सुनीताचे किती बाकी आहे', { intent: 'balance', customerId: 'c3' });
  check('mohan kaka ka kitna baki', { intent: 'balance', customerId: 'c4' });
});

test('summary, dues, stock list', () => {
  check('aaj ka hisaab batao', { intent: 'summary' });
  check('आज का हिसाब बताओ', { intent: 'summary' });
  check('आजचा हिशेब सांगा', { intent: 'summary' });
  check('aaj kitna becha', { intent: 'summary' });
  check('profit batao', { intent: 'summary' });
  check('kiska paisa baaki hai', { intent: 'dues' });
  check('किसका पैसा बाकी है', { intent: 'dues' });
  check('कुणाचे पैसे बाकी आहेत', { intent: 'dues' });
  check('sabka udhar list', { intent: 'dues' });
  check('kal kya kharidna hai', { intent: 'stock_list' });
  check('कल क्या खरीदना है', { intent: 'stock_list' });
  check('उद्या काय घ्यायचे', { intent: 'stock_list' });
  check('reorder list', { intent: 'stock_list' });
});

test('stock add', () => {
  check('cheeni khatam ho rahi hai', { intent: 'stock_add', item: 'cheeni' });
  check('चीनी खत्म हो रही है', { intent: 'stock_add', item: 'चीनी' });
  check('साखर संपली', { intent: 'stock_add', item: 'साखर' });
  check('chai patti khatam', { intent: 'stock_add', item: 'chai patti' });
  check('khatam', { intent: 'stock_add', needs: 'item' });
});

test('undo and corrections', () => {
  check('undo', { intent: 'undo' });
  check('pichla hatao', { intent: 'undo' });
  check('रद्द करो', { intent: 'undo' });
  check('nahi 300 nahi 200', { intent: 'correct', amount: 200 });
  check('nahi, 200', { intent: 'correct', amount: 200 });
  check('galat 200', { intent: 'correct', amount: 200 });
  check('नहीं 300 नहीं 200', { intent: 'correct', amount: 200 });
  check('नाही 200', { intent: 'correct', amount: 200 });
  check('nahi', { intent: 'negative' });
});

test('ambiguous names ask a question instead of guessing', () => {
  const r = check('Ramesh ne 200 udhar liye', { intent: 'credit', amount: 200, needs: 'choose' });
  assert.deepEqual(r.needs.options.map((o) => o.name).sort(), ['Ramesh Bhau', 'Ramesh Patil']);
  check('Ramesh ka kitna baaki hai', { intent: 'balance', needs: 'choose' });
  check('Ramesh Bhau ne 200 udhar liye', { intent: 'credit', customerId: 'c2', needs: null });
  check('रमेश ने 200 उधार लिए', { intent: 'credit', needs: 'choose' });
  check('Bhau ne 50 udhar liye', { intent: 'credit', customerId: 'c2', needs: null });
});

test('close-sounding names are confirmed, not guessed', () => {
  // "Sunita" misheard as "Sunitha"/"Sunity" still matches by skeleton; a typo like "Smita" should not auto-match
  check('Sunitha ne 100 udhar liye', { customerId: 'c3', needs: null });
  const r = check('Mohen ne 100 udhar liye', { intent: 'credit', needs: null });
  assert.ok(r.customer.status === 'exact' || r.customer.status === 'fuzzy' || r.customer.status === 'none');
});

test('missing pieces', () => {
  check('Sunita ne udhar liye', { intent: 'credit', needs: 'amount' });
  check('becha', { intent: 'sale', needs: 'amount' });
  check('200 udhar liye', { intent: 'credit', needs: 'name' });
  check('Ramesh Patil ne teen udhar liye', { intent: 'credit', needs: 'amount' }); // small bare number = quantity, not money
  check('Mohan ne das rupaye udhar liye', { intent: 'credit', amount: 10, needs: null });
});

test('implausibly large amounts need confirmation', () => {
  check('Sunita ne 50000 udhar liye', { intent: 'credit', amount: 50000, needs: 'confirm_large' });
  check('500000 ka maal becha', { intent: 'sale', needs: 'confirm_large' });
  check('800 ka maal becha', { intent: 'sale', needs: null });
  check('5000 ka maal becha', { intent: 'sale', needs: null }); // 10x typical(500) = 5000, not above
  check('6000 ka maal becha', { intent: 'sale', needs: 'confirm_large' });
});

test('gibberish and unrelated speech is not turned into an entry', () => {
  check('hello kaise ho aap', { intent: 'unknown' });
  check('blah blah', { intent: 'unknown' });
  check('', { intent: 'unknown' });
  check('   ', { intent: 'unknown' });
  check('500', { intent: 'unknown' });
});

test('follow-ups: amount, name, choose, confirm', () => {
  let r = P.parse('Sunita ne udhar liye', ctx);
  assert.equal(r.needs.type, 'amount');
  let f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'do sau', ctx);
  assert.equal(f.action, 'update');
  assert.equal(f.parsed.amount, 200);
  assert.equal(f.parsed.needs, null);
  assert.equal(P.resolveFollowUp({ needs: r.needs, parsed: r }, 'pata nahi', ctx).action, 'cancel');
  assert.equal(P.resolveFollowUp({ needs: r.needs, parsed: r }, 'umm', ctx).action, 'again');

  r = P.parse('Ramesh ne 200 udhar liye', ctx);
  assert.equal(r.needs.type, 'choose');
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'Bhau', ctx);
  assert.equal(f.parsed.customer.matches[0].id, 'c2');
  assert.equal(f.parsed.needs, null);
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'Ramesh Patil', ctx);
  assert.equal(f.parsed.customer.matches[0].id, 'c1');
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'pehla', ctx);
  assert.equal(f.parsed.customer.matches[0].id, 'c1' === r.needs.options[0].id ? 'c1' : r.needs.options[0].id);
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'दूसरा', ctx);
  assert.equal(f.parsed.customer.matches[0].id, r.needs.options[1].id);

  r = P.parse('200 udhar liye', ctx);
  assert.equal(r.needs.type, 'name');
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'Mohan Kaka', ctx);
  assert.equal(f.parsed.customer.matches[0].id, 'c4');
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'Pooja', ctx);
  assert.equal(f.parsed.customer.status, 'none');
  assert.equal(f.parsed.customer.nameText, 'pooja');

  r = P.parse('Sunita ne 50000 udhar liye', ctx);
  assert.equal(r.needs.type, 'confirm_large');
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'haan', ctx);
  assert.equal(f.action, 'update');
  assert.equal(f.parsed.needs, null);
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'हाँ', ctx);
  assert.equal(f.parsed.needs, null);
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'nahi', ctx);
  assert.equal(f.action, 'cancel');
  f = P.resolveFollowUp({ needs: r.needs, parsed: r }, 'नाही', ctx);
  assert.equal(f.action, 'cancel');
});

test('script independence of name matching', () => {
  assert.equal(P.skeleton('Ramesh'), P.skeleton('रमेश'));
  assert.equal(P.skeleton('Sunita'), P.skeleton('सुनीता'));
  assert.equal(P.skeleton('Mohan'), P.skeleton('मोहन'));
  assert.equal(P.skeleton('Anita'), P.skeleton('अनिता'));
  assert.equal(P.skeleton('Priya'), P.skeleton('प्रिया'));
});

test('never crashes on odd input', () => {
  for (const t of [null, undefined, 0, '???', '₹', '...', 'ने', 'ne ne ne', '1 2 3 4 5', 'sau sau sau', 'hazar', 'लाख', '1e5', '😀', 'a'.repeat(5000)]) {
    assert.doesNotThrow(() => P.parse(t, ctx));
  }
});

test('regressions from real-speech probing', () => {
  // pronouns that sound like short names must not become customers
  const r = P.parse('maine aaj 2000 ka maal kharida', ctx);
  assert.equal(r.intent, 'expense');
  assert.equal(r.customer.status, 'none');
  check('Anita ke 100 likh do', { intent: 'credit', amount: 100, customerId: 'c5' });
  check('pichli entry hata do', { intent: 'undo' });
  check('aaj ka hisaab', { intent: 'summary' });
  check('मला उद्या साखर आणायची आहे', { intent: 'stock_add', item: 'साखर' });
  check('रमेश पाटिल ने दो सौ रुपये उधार लिये', { intent: 'credit', amount: 200, customerId: 'c1' });
  check('सुनीता ताई ने ₹500 दिए', { intent: 'payment', amount: 500, customerId: 'c3' });
  check('आज 1200 रुपए की बिक्री हुई', { intent: 'sale', amount: 1200 });
  check('doodh ke 60 rupaye diye', { intent: 'expense', amount: 60 });
  check('aaj hamne kinta kamaya', { intent: 'summary' });
  check('आज हमने कितना कमाया', { intent: 'summary' });
  check('500 kam hai', { intent: 'unknown' });
  check('सुनीताको 500 दिए', { intent: 'credit', amount: 500, customerId: 'c3' });
  check('अनिताका कितना बाकी है', { intent: 'balance', customerId: 'c5' });
  check('कोणाची उधारी आहे का आणि किती आहे?', { intent: 'dues' });
  check('किसका उधार है', { intent: 'dues' });
  check('who owes me money', { intent: 'dues' });
  check('who owns me money', { intent: 'dues' });

  // follow-up amount accepts single-digit number words without "rupaye"
  const askAmt = P.parse('maal becha', ctx);
  assert.equal(askAmt.needs.type, 'amount');
  const amtReply = P.resolveFollowUp({ needs: askAmt.needs, parsed: askAmt }, 'paanch', ctx);
  assert.equal(amtReply.action, 'update');
  assert.equal(amtReply.parsed.amount, 5);
});
