# Project Proposal — KeyVault Local (Project 10)

## Problem Statement
People often pick short, familiar passwords like a name with a year, or trust online generators that require sending data to a server. Students and everyday computer users need a simple offline tool that creates genuinely unpredictable passwords and explains why a weak password fails before they use it.

## Target User
College students, lab users, and anyone who wants to generate strong passwords or check the habits inside their own password ideas without installing extra software or uploading text to a website.

## Feature Scope

### Must-Have
1. Random password generator (length 8–64) with lowercase, uppercase, digits, symbols, and at least one set enforced.
2. Guaranteed inclusion of one character from each enabled set, filled uniformly from the combined pool and shuffled.
3. Unbiased randomness using `crypto.getRandomValues()` with rejection sampling (`randInt`) instead of `Math.random()`.
4. Exclude-similar option (`0`, `O`, `o`, `1`, `l`, `I`, `|`) and batch output (1–20 items) with copy, copy-all, and `.txt` download.
5. Passphrase mode using a local 1,024-word list (4–6 words, chosen separator, optional 2-digit number).
6. Strength meter showing entropy bits, band label (`Weak` to `Very strong`), and average crack time at 10¹⁰ guesses/second.
7. Pattern-aware password checker detecting length, variety, repeats, sequences, keyboard rows, common passwords, and year/date patterns.
8. Actionable advice checklist showing how adding characters or fixing patterns shifts estimated crack time.

### Good-to-Have (Included)
- Dark and light theme toggle persisted in settings.
- Memorability score for generated passphrases.
- Printable recovery-card layout via `@media print`.
- Keyboard shortcuts (`G`, `C`, `1`, `2`) outside text fields.
- Department password policy guide page (`pages/policy.html`).

### Out-of-Scope
- Online breach or leaked-password lookup (requires a remote API and violates offline design).
- Storing or syncing passwords, accounts, or password history anywhere.
- Browser extension autofill or encrypted vault database.

## Screens and Pages
- `index.html` — Header, privacy note, **Generate** tab (settings, mode switch, output list, meter), **Check** tab (masked input, meter, breakdown, advice list), shortcut bar, and hidden printable recovery card.
- `pages/policy.html` — Department password policy summary, common attacker guesses, math glossary, and trade-offs.

## Data Model
Only UI settings are saved in `localStorage` under `pw:settings`:

```json
{
  "length": 16,
  "sets": { "lower": true, "upper": true, "digits": true, "symbols": true },
  "excludeSimilar": true,
  "passphraseWords": 4,
  "separator": "-",
  "includeNumber": false,
  "theme": "light"
}
```

No password input or generated password is ever persisted.

## API Used
None. The app is offline by design and relies only on built-in browser APIs (`crypto.getRandomValues`, `localStorage`, Clipboard API, `Blob` download, `window.print`).

## Ownership
Solo build by **Ashvanth P S** (`25BCS010`, `25bcs010-lang`, `25bcs010@kgcas.com`) under the guidance of **Mr. Dhileeban** (Technical Trainer, KGCAS): planning, UI/CSS, cryptographic generation, checker heuristics, testing, documentation, and deployment configs.

## Risks and How They Are Handled
- **Modulo bias or predictable output:** avoided by using `Uint32Array`, `crypto.getRandomValues()`, and rejection sampling in `randInt()`, then verified across 1,000 generated passwords.
- **Misleading strength estimates:** handled by subtracting predictable pattern spans (common list, keyboard walks, repeats, runs, dates, words) instead of relying on pool size alone.
- **Double-click compatibility (`file://`):** solved by loading ordered `<script>` files under a single `window.KeyVault` namespace instead of ES modules, so `index.html` works straight off disk as well as on GitHub Pages, Netlify, and Vercel.
- **Disabled `localStorage` or Clipboard API:** wrapped in `try/catch` with in-memory defaults and a textarea fallback for copying.
