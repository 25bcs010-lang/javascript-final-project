# KeyVault Local — Password Generator & Strength Checker

> Offline Security Utility | Solo Web Development Project (Project 10)

**Important privacy promise: passwords never leave your browser.** Every password you generate or type is processed locally in memory. The app makes zero network requests and never saves any password or password history anywhere.

## Live Demo
- **GitHub Repository:** https://github.com/25bcs010-lang/javascript-final-project
- **GitHub Pages (Live):** https://25bcs010-lang.github.io/javascript-final-project/
- *(Netlify/Vercel deployment skipped in favor of GitHub Pages; `netlify.toml` and `vercel.json` remain included in the repo if needed later.)*

## Author
| Name | Register No | GitHub / Email | Trainer | Role |
|---|---|---|---|---|
| Ashvanth P S | `25BCS010` | `25bcs010-lang` / `25bcs010@kgcas.com` | Mr. Dhileeban | Solo developer — planning, UI/CSS, crypto & checker logic, testing, docs |

## Problem Statement
People often pick short, predictable passwords (like a familiar word plus a year) or paste sensitive passwords into random websites to test them. KeyVault Local gives students and everyday users a simple offline page that builds unpredictable passwords with `crypto.getRandomValues()` and flags weak patterns honestly before a password is used.

## Features
- [x] Random password generator (length `8–64`) with lowercase, uppercase, digits, and symbols toggles
- [x] At-least-one-character-set enforcement and guaranteed inclusion of one character from each selected set
- [x] Unbiased generation via `crypto.getRandomValues()` and rejection sampling (`randInt`), shuffled with Fisher–Yates
- [x] Exclude similar characters (`0`, `O`, `o`, `1`, `l`, `I`, `|`)
- [x] Batch output (`1–20`) with per-row Copy, Copy all, and Download `.txt`
- [x] Passphrase mode using a local `1,024`-word list (`4–6` words, separator picker, optional 2-digit number)
- [x] Memorability score for passphrases
- [x] Strength meter with entropy bits, strength band (`Weak` to `Very strong`), and offline crack time at `10¹⁰ guesses/second`
- [x] Pattern-aware password checker (`550`-entry common password list, leetspeak check, repeated characters/chunks, sequential runs, keyboard walks, year/date patterns, local dictionary words)
- [x] Actionable improvement advice showing concrete crack-time impact
- [x] Dark / light theme toggle persisted in `localStorage` under `pw:settings`
- [x] Recovery-card print view (`@media print`)
- [x] Keyboard shortcuts (`G` generate, `C` copy first, `1` Generate tab, `2` Check tab)
- [x] Department password policy guide (`pages/policy.html`)
- [ ] Online breach/leak lookup (intentionally out of scope — offline by design)

## Tech Stack
- **HTML5:** semantic structure (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`), accessible labels, `aria-live` meter and toast
- **CSS3:** Flexbox, Grid, custom properties (`:root`), light/dark themes, media queries isolated in `css/responsive.css`, print stylesheet
- **Vanilla JavaScript (ES6+):** DOM APIs, Web Crypto API (`crypto.getRandomValues`), `localStorage` (settings only), Clipboard API with fallback, `Blob` downloads, loaded via ordered `<script>` tags under a shared `window.KeyVault` namespace so `index.html` works both when double-clicked (`file://`) and when hosted over HTTPS
- **External libraries:** None

## Screenshots

| Generate (Light) | Check (Pattern-Aware) | Dark Mode | Policy Page | Mobile (375px) |
|---|---|---|---|---|
| ![Generate tab light mode](assets/images/desktop-generate.png) | ![Check tab analyzing P@ssw0rd!2026](assets/images/desktop-check.png) | ![Generate tab dark mode](assets/images/desktop-dark.png) | ![Department password policy page](assets/images/desktop-policy.png) | ![Mobile view at 375px](assets/images/mobile-generate.png) |

## How the Security Math Works

### Unbiased Random Selection (`randInt`)
`Math.random()` is predictable and must not be used for passwords. KeyVault Local uses `crypto.getRandomValues(new Uint32Array(1))` with rejection sampling:

```js
const limit = Math.floor(0x100000000 / max) * max;
const buf = new Uint32Array(1);
do {
  crypto.getRandomValues(buf);
} while (buf[0] >= limit);
return buf[0] % max;
```

Discarding values at or above `limit` removes modulo bias so every index from `0` to `max - 1` has the exact same probability.

### Generator vs. Checker Entropy
- **Generated passwords** draw remaining characters uniformly from the combined flat pool (never picking a set first, then a character), then shuffle with Fisher–Yates. Entropy is `Math.round(length * Math.log2(poolSize))`.
- **Generated passphrases** use `1,024` words (`10` bits per word), so 4 words = `40` bits, 5 words = `50` bits, and 6 words = `60` bits (plus `Math.log2(100)` ≈ `6.64` bits when the optional 2-digit number is enabled).
- **Checked passwords** do **not** trust pool size alone. Pool math wrongly assumes every character was chosen independently at random. `js/checker.js` checks the input against a 550-item weak-password list (including basic leetspeak swaps like `@ -> a` and `0 -> o`), keyboard rows (`qwertyuiop`, `asdfghjkl`, etc.), sequential runs (`abc`, `123`), repeated characters/chunks, years/dates (`19xx`, `20xx`, `DDMM`/`MMDD`), and local dictionary words. Predictable spans are scored at realistic low bit values instead of full pool bits.
- **Crack time** assumes an average-case offline attack at `10¹⁰ guesses/second`: `Math.pow(2, bits - 1) / 1e10` seconds.

## Verified Test Results

### 1. Randomness & Distribution Test
- **Direct `randInt(81)` test (`16,200` draws):** expected `200` per bucket, min `162`, max `230`, chi-square = `76.7` (`df = 80`, squarely uniform).
- **1,000 generated 16-char passwords (all 4 sets, exclude similar, pool = 81):** `0` passwords missed a selected set, `0` similar characters leaked. Average count per character by set: lowercase `187.7`, uppercase `190.1`, digits `279.3`, symbols `188.0`. Digits sit higher purely because guaranteeing at least 1 digit from an 8-digit subset adds `1000 / 8 = 125` guaranteed hits on top of the `12` uniform pool draws (`125 + 148.1 = 273.1` expected), while lower (`24`), upper (`24`), and symbols (`25`) are much larger sets.

### 2. Checker Verification
| Input | Adjusted Entropy | Pool-Only Estimate | Band | Crack Time (`10¹⁰/s`) |
|---|---:|---:|---|---|
| `password123` | 10 bits | 57 bits | Weak | instant |
| `P@ssw0rd` | 11 bits | 52 bits | Weak | instant |
| `P@ssw0rd!2026` | 29 bits | 85 bits | Weak | less than a second |
| `qwertyuiop` | 10 bits | 47 bits | Weak | instant |
| `aaa1112026` | 14 bits | 52 bits | Weak | instant |
| `abc123xyz` | 17 bits | 47 bits | Weak | instant |
| `summer2024` | 15 bits | 52 bits | Weak | instant |
| `correcthorsebatterystaple` | 67 bits | 118 bits | Strong | 234 years |
| `vK9#mP2@qR4!nW8&` | 105 bits | 105 bits | Very strong | trillions of years |

### 3. Browser & Accessibility Verification
- Tested in headless Google Chrome over local HTTP at `375×812`, `768×1024`, `1024×768`, and `1440×900` on both `index.html` and `pages/policy.html`.
- `0` console errors, `0` uncaught exceptions, `0` horizontal overflow at any breakpoint.
- Verified `localStorage` saves only `pw:settings` and never stores generated passwords.
- WCAG contrast checks: Light mode (`15.21:1` body, `6.64:1` muted, `7.00:1` primary button, `6.21:1` banner); Dark mode (`16.31:1` body, `9.80:1` muted, `8.87:1` primary button, `6.90:1` banner).

## Folder Structure
```text
password-strength-toolkit/
├── index.html
├── pages/
│   └── policy.html
├── docs/
│   ├── proposal.md
│   ├── presentation.pdf
│   ├── capstone-project-report.pdf
│   └── wireframes/
│       ├── mobile-wireframe.svg
│       ├── tablet-wireframe.svg
│       └── desktop-wireframe.svg
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── ui.js
│   ├── generator.js
│   ├── entropy.js
│   ├── checker.js
│   ├── wordlist.js
│   └── common-passwords.js
├── assets/
│   ├── images/
│   │   ├── desktop-generate.png
│   │   ├── desktop-check.png
│   │   ├── desktop-dark.png
│   │   ├── desktop-policy.png
│   │   └── mobile-generate.png
│   ├── icons/
│   │   └── favicon.svg
│   └── fonts/
├── data/
│   └── seed.json
├── README.md
├── .gitignore
├── netlify.toml
└── vercel.json
```

## How to Run Locally
1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd password-strength-toolkit
   ```
2. Open `index.html` directly by double-clicking it in your browser — no server is required. You can also serve it with **VS Code Live Server** or:
   ```bash
   python -m http.server 8000
   ```
   and visit `http://localhost:8000`.

## Deployment
- **GitHub Pages:** Push to `main`, go to **Settings → Pages → Source: Deploy from a branch**, pick `main` and `/ (root)`, save.
- **Netlify:** Log in with GitHub → *Add new site* → *Import an existing project* → pick this repo (`netlify.toml` sets `publish = "."` and headers).
- **Vercel:** Log in with GitHub → *Add New Project* → import this repo → Framework Preset: *Other*, leave build/output empty (`vercel.json` is already configured).

## API Used
None. This project is offline by design and sends zero network requests.

## Known Limitations
- Compares only against a local list of 550 weak passwords and 1,024 words — it does **not** check whether a password appeared in real-world online breaches.
- A 4-word passphrase from a 1,024-word list gives `40` bits (~55 seconds against `10¹⁰` guesses/second); choose 6 words or append extra random characters for stronger protection.
- Clipboard contents are controlled by the operating system; the app reminds users to clear the clipboard after pasting instead of pretending it can wipe clipboard history automatically.
- `localStorage` preferences stay in one browser and are not synced across devices.

## AI Tool Usage Declaration
Built with assistance from Google Antigravity for drafting the project scaffold, wordlists, verification scripts, and presentation layout. Review and update this declaration honestly according to your institution's submission rules before final submission.

## Acknowledgements
- MDN Web Docs — `Crypto.getRandomValues()`, Clipboard API, ARIA live regions, and CSS Grid/Flexbox references.
- Project brief from the KGCAS Web Development Project Handbook (2025 Batch, Semester III).
