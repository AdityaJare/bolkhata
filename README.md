# Bol Khata · बोल खाता

**A voice-first shop ledger for India's small shopkeepers.** The shopkeeper speaks in Hindi, Marathi or Hinglish. Bol Khata records the sale, expense or udhar, and answers questions out loud. No typing, no login, no API keys.

Built for *Build for Bharat* (Scaler x Wispr Flow), Round 2.

---

## Run it (one command)

Needs only Docker.

```bash
git clone <your-repo-url> bolkhata
cd bolkhata
docker compose up --build
```

Open **http://localhost:8080** in **Chrome or Edge** (voice needs a Chromium browser; see below).

It starts and shows the main screen with **no secret keys**. Demo data (5 customers, sales, expenses) is pre-loaded so everything can be tried immediately.

Without Docker: `cd public && python3 -m http.server 8080` (or any static server). Microphone access needs `localhost` or HTTPS.

## What to say

| Say (Hinglish / Hindi / Marathi) | What happens |
|---|---|
| `500 ka maal becha` · `५०० की बिक्री` | Records a sale of ₹500 |
| `chai patti ke 300 diye` · `चहा पत्तीचे 300 दिले` | Records a ₹300 expense, labelled |
| `Ramesh Patil ne 200 udhar liye` | Adds ₹200 to Ramesh's balance (creates him if new) |
| `Sunita ne 500 de diye` · `सुनीताने 500 दिले` | Records a payment, reduces her balance |
| `Sunita ka kitna baaki hai` | Speaks her balance |
| `aaj ka hisaab batao` · `आजचा हिशेब सांगा` | Speaks today's sales, expenses and profit |
| `kiska paisa baaki hai` | Lists everyone who owes money |
| `cheeni khatam ho rahi hai` | Adds sugar to the buy list |
| `kal kya kharidna hai` | Reads the buy list |
| `nahi 300 nahi 200` | Corrects the last entry |
| `undo` | Removes the last entry |

Number words work too: `paanch sau`, `dohsey`, `dedh hazaar`, `saade teen sau`, `पाँच सौ`, `दोन हजार`.

## How it handles bad input

The app **never saves something it is unsure about**. It asks a short question by voice and on screen instead.

| Situation | What the app does |
|---|---|
| No speech heard / noisy shop | Shows "could not hear clearly, try again" with the mic ready |
| Two customers match ("Ramesh") | Asks "Ramesh Patil or Ramesh Bhau?" with tap buttons, and accepts a spoken answer |
| Name misheard or spelled differently (`Sunitha`, `सुनीता`) | Matches across spellings and scripts using a consonant skeleton |
| Amount missing | Asks "How many rupees?" |
| Amount looks too big (over 10x the usual entry) | Reads it back and saves only after "haan" |
| Mixed Hindi, Marathi and English in one sentence | Matches keywords (`becha`, `udhar`, `diye`, `baaki`...), not exact phrases |
| Speech engine returns several guesses | Uses the first one that makes sense |
| Wrong amount saved | `nahi 300 nahi 200` corrects it, or tap Undo |
| Not understood twice | Shows the list of things you can say |
| Mic blocked, no internet or unsupported browser (Firefox, Safari) | Clear message. **Typed box and tappable examples do the same job** |
| Browser storage blocked | Keeps working in memory |

## Tech and dependencies

- **Plain HTML, CSS and JavaScript.** No framework, no build step, no npm packages.
- **Speech in:** the browser's built-in Web Speech API (`SpeechRecognition`, `hi-IN` / `mr-IN` / `en-IN`). Free, no key. In Chrome the audio is processed by Google's speech service, so it needs internet.
- **Speech out:** the browser's built-in `speechSynthesis`.
- **Understanding:** a rule-based parser (`public/parser.js`, ~700 lines), not an AI model, so no key, no cost and instant answers.
- **Storage:** `localStorage` on the device. Nothing is sent to any server.
- **Serving:** nginx in Docker (`Dockerfile`, `docker-compose.yml`).

If the browser speech service ever stopped or became paid, the typed box keeps the whole app usable, and the speech layer (`app.js`) is the only part that would be swapped for an open-source model.

## Project layout

```
public/
  index.html   screens
  style.css    large-text, high-contrast design
  app.js       UI, microphone, spoken replies
  ledger.js    ledger logic, follow-up questions, undo, storage
  parser.js    Hindi/Marathi/Hinglish command parser
  i18n.js      all texts in Hindi, Marathi, English
tests/         unit tests (39) for parser, ledger, messages
Dockerfile · docker-compose.yml · nginx.conf
```

## Tests

```bash
npm test        # needs Node 20+, no installs
```

Covers number words in three languages, Devanagari and Latin spellings, name matching, ambiguous names, missing amounts, large-amount confirmation, undo and correction, storage failures and message completeness.

## Known limits (honest list)

- Voice needs Chrome or Edge and internet. Firefox and most Safari versions lack `SpeechRecognition`, so use the typed box there.
- Marathi recognition in Chrome is less accurate than Hindi. Hindi and Hinglish are the most reliable.
- Data lives on one device. There is no sync or backup yet.
- It is a prototype: no login, no payments, no WhatsApp reminders yet.
