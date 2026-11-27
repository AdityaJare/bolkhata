/* Bol Khata - texts in Hindi, Marathi and English. t(lang, key, params) fills {placeholders}. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BolI18n = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const S = {
    hi: {
      speechLang: 'hi-IN',
      app: 'बोल खाता', tagline: 'बोलिए, हिसाब अपने आप',
      sales: 'बिक्री', expenses: 'खर्च', profit: 'मुनाफा', today: 'आज',
      tapToSpeak: 'दबाकर बोलिए', listening: 'सुन रहा हूँ…', thinking: 'समझ रहा हूँ…',
      typePlaceholder: 'या यहाँ लिखें…', send: 'भेजें',
      tryThese: 'इन्हें बोलकर या दबाकर देखें', recent: 'हाल की एंट्री',
      tabHome: 'होम', tabCustomers: 'ग्राहक', tabReorder: 'मंगाना है',
      customersTitle: 'ग्राहक और बाकी', noDues: 'कोई बाकी नहीं', due: 'बाकी', advance: 'एडवांस',
      history: 'हिसाब', back: 'वापस', reorderTitle: 'कल क्या खरीदना है', reorderEmpty: 'सूची खाली है',
      remove: 'हटाएँ', undo: 'पीछे जाएँ', resetDemo: 'डेमो डेटा फिर से भरें', resetAsk: 'सारा डेटा हटाकर डेमो डेटा भरें?',
      sale: 'बिक्री', expense: 'खर्च', credit: 'उधार', payment: 'जमा',
      voiceMissing: 'इस ब्राउज़र में आवाज़ नहीं चलती (Chrome या Edge खोलें)। नीचे लिखकर या उदाहरण दबाकर चलाएँ।',
      micDenied: 'माइक की अनुमति नहीं मिली। ब्राउज़र में माइक चालू करें, या नीचे लिखें।',
      netErr: 'आवाज़ पहचानने के लिए इंटरनेट चाहिए। नीचे लिखकर चलाएँ।',
      noisy: 'आवाज़ साफ़ नहीं आई, दोबारा कोशिश करें। फ़ोन को पास रखें।',
      heard: 'सुना',
      saved_sale: 'बिक्री ₹{amount} दर्ज की।',
      saved_expense: 'खर्च ₹{amount} दर्ज किया{labelPart}।',
      saved_credit: '{name}: ₹{amount} उधार। कुल बाकी ₹{balance}।',
      saved_payment: '{name} ने ₹{amount} दिए। कुल बाकी ₹{balance}।',
      saved_payment_adv: '{name} ने ₹{amount} दिए। ₹{balance} एडवांस जमा।',
      saved_payment_clear: '{name} ने ₹{amount} दिए। अब कुछ बाकी नहीं।',
      newCustomer: ' (नया ग्राहक)',
      balance: '{name} का बाकी ₹{balance} है।', balance_zero: '{name} का कोई बाकी नहीं है।',
      balance_adv: '{name} का ₹{balance} एडवांस जमा है।',
      summary: 'आज की बिक्री ₹{sales}, खर्च ₹{expenses}, मुनाफा ₹{profit}।',
      dues: '{n} लोगों का कुल ₹{total} बाकी है। {list}', dues_none: 'किसी का कुछ बाकी नहीं है।',
      stock_added: '{item} मंगाने की सूची में जोड़ा।',
      stock_list: 'कल लेना है: {items}।', stock_empty: 'मंगाने की सूची खाली है।',
      undone: 'पिछली एंट्री हटा दी।', undone_stock: 'पिछला सामान सूची से हटाया।', nothing_undo: 'हटाने के लिए कोई एंट्री नहीं है।',
      corrected: 'ठीक किया: अब ₹{amount}।', nothing_fix: 'ठीक करने के लिए कोई एंट्री नहीं है।',
      ask_amount: 'कितने रुपये? दोबारा बोलें।', ask_name: 'किसका नाम? बोलें।', ask_item: 'कौन सा सामान? बोलें।',
      ask_choose: '{options}। कौन सा?', ask_confirm_large: '₹{amount}। पक्का? हाँ या नहीं बोलें।',
      or: 'या', cancelled: 'ठीक है, रद्द किया।', unknown: 'समझ नहीं आया। दोबारा बोलें।',
      unknown_customer: '{name} नाम का ग्राहक नहीं मिला।',
      help: 'ये बोल सकते हैं',
      examples: [
        '500 ka maal becha', 'chai patti ke 300 diye', 'Ramesh Patil ne 200 udhar liye',
        'Sunita ne 500 de diye', 'Sunita ka kitna baaki hai', 'aaj ka hisaab batao',
        'kiska paisa baaki hai', 'cheeni khatam ho rahi hai', 'kal kya kharidna hai', 'nahi 300 nahi 200', 'undo',
      ],
    },
    mr: {
      speechLang: 'mr-IN',
      app: 'बोल खाता', tagline: 'बोला, हिशेब आपोआप',
      sales: 'विक्री', expenses: 'खर्च', profit: 'नफा', today: 'आज',
      tapToSpeak: 'दाबून बोला', listening: 'ऐकतोय…', thinking: 'समजून घेतोय…',
      typePlaceholder: 'किंवा इथे लिहा…', send: 'पाठवा',
      tryThese: 'हे बोलून किंवा दाबून पहा', recent: 'अलीकडील नोंदी',
      tabHome: 'होम', tabCustomers: 'ग्राहक', tabReorder: 'आणायचे',
      customersTitle: 'ग्राहक आणि बाकी', noDues: 'काही बाकी नाही', due: 'बाकी', advance: 'अॅडव्हान्स',
      history: 'हिशेब', back: 'मागे', reorderTitle: 'उद्या काय घ्यायचे', reorderEmpty: 'यादी रिकामी आहे',
      remove: 'काढा', undo: 'मागे जा', resetDemo: 'डेमो डेटा पुन्हा भरा', resetAsk: 'सर्व डेटा काढून डेमो डेटा भरायचा?',
      sale: 'विक्री', expense: 'खर्च', credit: 'उधार', payment: 'जमा',
      voiceMissing: 'या ब्राउझरमध्ये आवाज चालत नाही (Chrome किंवा Edge उघडा). खाली लिहा किंवा उदाहरण दाबा.',
      micDenied: 'माइकची परवानगी मिळाली नाही. ब्राउझरमध्ये माइक चालू करा, किंवा खाली लिहा.',
      netErr: 'आवाज ओळखण्यासाठी इंटरनेट हवे. खाली लिहून चालवा.',
      noisy: 'आवाज नीट आला नाही, पुन्हा प्रयत्न करा. फोन जवळ धरा.',
      heard: 'ऐकले',
      saved_sale: 'विक्री ₹{amount} नोंदवली.',
      saved_expense: 'खर्च ₹{amount} नोंदवला{labelPart}.',
      saved_credit: '{name}: ₹{amount} उधार. एकूण बाकी ₹{balance}.',
      saved_payment: '{name} यांनी ₹{amount} दिले. एकूण बाकी ₹{balance}.',
      saved_payment_adv: '{name} यांनी ₹{amount} दिले. ₹{balance} अॅडव्हान्स जमा.',
      saved_payment_clear: '{name} यांनी ₹{amount} दिले. आता काही बाकी नाही.',
      newCustomer: ' (नवीन ग्राहक)',
      balance: '{name} यांचे बाकी ₹{balance} आहे.', balance_zero: '{name} यांचे काही बाकी नाही.',
      balance_adv: '{name} यांचे ₹{balance} अॅडव्हान्स जमा आहे.',
      summary: 'आजची विक्री ₹{sales}, खर्च ₹{expenses}, नफा ₹{profit}.',
      dues: '{n} जणांचे एकूण ₹{total} बाकी आहे. {list}', dues_none: 'कोणाचेही काही बाकी नाही.',
      stock_added: '{item} आणायच्या यादीत जोडले.',
      stock_list: 'उद्या घ्यायचे: {items}.', stock_empty: 'आणायची यादी रिकामी आहे.',
      undone: 'मागची नोंद काढली.', undone_stock: 'मागचा सामान यादीतून काढला.', nothing_undo: 'काढण्यासाठी नोंद नाही.',
      corrected: 'दुरुस्त केले: आता ₹{amount}.', nothing_fix: 'दुरुस्त करण्यासाठी नोंद नाही.',
      ask_amount: 'किती रुपये? पुन्हा बोला.', ask_name: 'कोणाचे नाव? बोला.', ask_item: 'कोणता सामान? बोला.',
      ask_choose: '{options}. कोणते?', ask_confirm_large: '₹{amount}. नक्की? हो किंवा नाही बोला.',
      or: 'किंवा', cancelled: 'ठीक आहे, रद्द केले.', unknown: 'समजले नाही. पुन्हा बोला.',
      unknown_customer: '{name} नावाचा ग्राहक सापडला नाही.',
      help: 'हे बोलू शकता',
      examples: [
        '500 ची विक्री', 'चहा पत्तीचे 300 दिले', 'रमेश पाटील ने 200 उधार घेतले',
        'सुनीता ने 500 दिले', 'सुनीताचे किती बाकी आहे', 'आजचा हिशेब सांगा',
        'कुणाचे पैसे बाकी आहेत', 'साखर संपली', 'उद्या काय घ्यायचे', 'नाही 300 नाही 200', 'undo',
      ],
    },
    en: {
      speechLang: 'en-IN',
      app: 'Bol Khata', tagline: 'Speak. Your books update themselves.',
      sales: 'Sales', expenses: 'Expenses', profit: 'Profit', today: 'Today',
      tapToSpeak: 'Tap and speak', listening: 'Listening…', thinking: 'Working it out…',
      typePlaceholder: 'Or type here…', send: 'Send',
      tryThese: 'Try saying or tapping these', recent: 'Recent entries',
      tabHome: 'Home', tabCustomers: 'Customers', tabReorder: 'To buy',
      customersTitle: 'Customers and dues', noDues: 'No dues', due: 'Due', advance: 'Advance',
      history: 'History', back: 'Back', reorderTitle: 'What to buy tomorrow', reorderEmpty: 'The list is empty',
      remove: 'Remove', undo: 'Undo', resetDemo: 'Reset demo data', resetAsk: 'Delete all data and restore the demo data?',
      sale: 'Sale', expense: 'Expense', credit: 'Udhar', payment: 'Paid',
      voiceMissing: 'Voice is not supported in this browser (use Chrome or Edge). Type below or tap an example.',
      micDenied: 'Microphone permission was denied. Allow the mic in the browser, or type below.',
      netErr: 'Speech recognition needs internet. Please type below.',
      noisy: 'Could not hear clearly. Try again, holding the phone closer.',
      heard: 'Heard',
      saved_sale: 'Sale of ₹{amount} recorded.',
      saved_expense: 'Expense of ₹{amount} recorded{labelPart}.',
      saved_credit: '{name}: ₹{amount} on credit. Total due ₹{balance}.',
      saved_payment: '{name} paid ₹{amount}. Total due ₹{balance}.',
      saved_payment_adv: '{name} paid ₹{amount}. ₹{balance} is now in advance.',
      saved_payment_clear: '{name} paid ₹{amount}. Nothing is due now.',
      newCustomer: ' (new customer)',
      balance: '{name} owes ₹{balance}.', balance_zero: '{name} owes nothing.',
      balance_adv: '{name} has ₹{balance} in advance.',
      summary: 'Today: sales ₹{sales}, expenses ₹{expenses}, profit ₹{profit}.',
      dues: '{n} people owe ₹{total} in total. {list}', dues_none: 'Nobody owes anything.',
      stock_added: '{item} added to the buy list.',
      stock_list: 'To buy: {items}.', stock_empty: 'The buy list is empty.',
      undone: 'Last entry removed.', undone_stock: 'Last item removed from the list.', nothing_undo: 'Nothing to undo.',
      corrected: 'Fixed: now ₹{amount}.', nothing_fix: 'No entry to fix.',
      ask_amount: 'How many rupees? Please say it again.', ask_name: "Whose name? Please say it.", ask_item: 'Which item? Please say it.',
      ask_choose: '{options}. Which one?', ask_confirm_large: '₹{amount}. Are you sure? Say yes or no.',
      or: 'or', cancelled: 'Okay, cancelled.', unknown: 'Could not understand. Please say it again.',
      unknown_customer: 'No customer named {name}.',
      help: 'You can say',
      examples: [
        '500 ka maal becha', 'chai patti ke 300 diye', 'Ramesh Patil ne 200 udhar liye',
        'Sunita ne 500 de diye', 'Sunita ka kitna baaki hai', 'aaj ka hisaab batao',
        'kiska paisa baaki hai', 'cheeni khatam ho rahi hai', 'kal kya kharidna hai', 'nahi 300 nahi 200', 'undo',
      ],
    },
  };

  const rs = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

  function t(lang, key, params) {
    const table = S[lang] || S.hi;
    let s = table[key] != null ? table[key] : S.hi[key] != null ? S.hi[key] : key;
    if (typeof s !== 'string') return s;
    return s.replace(/\{(\w+)\}/g, (_, k) => (params && params[k] != null ? params[k] : ''));
  }

  const num = (n) => String(Math.round(Number(n) * 100) / 100).replace(/\B(?=(\d{3})+(?!\d))/g, '');

  /** Turn a ledger result into { text, speak, card } for the UI. */
  function describe(lang, res) {
    const T = (k, p) => t(lang, k, p);
    const text = (s) => ({ text: s, speak: s });
    switch (res.type) {
      case 'saved': {
        const e = res.entry;
        if (e.type === 'sale') return Object.assign(text(T('saved_sale', { amount: num(e.amount) })), { tag: 'sale' });
        if (e.type === 'expense')
          return Object.assign(
            text(T('saved_expense', { amount: num(e.amount), labelPart: e.label ? ' (' + e.label + ')' : '' })),
            { tag: 'expense' }
          );
        let key = e.type === 'credit' ? 'saved_credit' : 'saved_payment';
        if (e.type === 'payment' && res.balance < 0) key = 'saved_payment_adv';
        else if (e.type === 'payment' && res.balance === 0) key = 'saved_payment_clear';
        const s = T(key, { name: res.customer.name, amount: num(e.amount), balance: num(Math.abs(res.balance)) });
        return Object.assign({ text: s + (res.created ? T('newCustomer') : ''), speak: s }, { tag: e.type });
      }
      case 'balance':
        return text(
          res.balance > 0 ? T('balance', { name: res.customer.name, balance: num(res.balance) })
            : res.balance < 0 ? T('balance_adv', { name: res.customer.name, balance: num(-res.balance) })
            : T('balance_zero', { name: res.customer.name })
        );
      case 'summary': {
        const s = res.summary;
        return text(T('summary', { sales: num(s.sales), expenses: num(s.expenses), profit: num(s.profit) }));
      }
      case 'dues': {
        if (!res.list.length) return text(T('dues_none'));
        const top = res.list.slice(0, 5).map((d) => d.name + ' ₹' + num(d.balance)).join(', ');
        return text(T('dues', { n: res.list.length, total: num(res.total), list: top }));
      }
      case 'stock_added': return text(T('stock_added', { item: res.item }));
      case 'stock_list':
        return text(res.items.length ? T('stock_list', { items: res.items.join(', ') }) : T('stock_empty'));
      case 'undone': return text(res.item ? T('undone_stock') : T('undone'));
      case 'nothing_to_undo': return text(T('nothing_undo'));
      case 'corrected': return text(T('corrected', { amount: num(res.entry.amount) }));
      case 'nothing_to_fix': return text(T('nothing_fix'));
      case 'cancelled': return text(T('cancelled'));
      case 'unknown': return text(T('unknown'));
      case 'unknown_customer': return text(T('unknown_customer', { name: res.name || '' }));
      case 'help': return Object.assign(text(T('help')), { speak: T('help') });
      case 'ask': {
        const n = res.needs;
        if (n.type === 'amount') return text(T('ask_amount'));
        if (n.type === 'name') return text(T('ask_name'));
        if (n.type === 'item') return text(T('ask_item'));
        if (n.type === 'confirm_large') return text(T('ask_confirm_large', { amount: num(res.parsed.amount) }));
        if (n.type === 'choose')
          return text(T('ask_choose', { options: n.options.map((o) => o.name).join(' ' + T('or') + ' ') }));
        return text(T('unknown'));
      }
      default: return text(T('unknown'));
    }
  }

  return { t, describe, S, rs };
});
