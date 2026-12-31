window.KeyVault = window.KeyVault || {};

(function (app) {
  const COMMON_SET = new Set(app.COMMON_PASSWORDS);
  const WORD_SET = new Set(app.WORD_LIST.filter((w) => w.length >= 4));

  const KEYBOARD_ROWS = [
    "qwertyuiop",
    "poiuytrewq",
    "asdfghjkl",
    "lkjhgfdsa",
    "zxcvbnm",
    "mnbvcxz",
    "1234567890",
    "0987654321",
    "qazwsxedc",
    "1qaz2wsx"
  ];

  const LEET_MAP = {
    "@": "a",
    "4": "a",
    "3": "e",
    "1": "i",
    "!": "i",
    "0": "o",
    "$": "s",
    "5": "s",
    "7": "t",
    "+": "t"
  };

  function normaliseLeet(text, useLForOne) {
    let out = "";
    const lower = text.toLowerCase();
    for (let i = 0; i < lower.length; i++) {
      const ch = lower[i];
      if (useLForOne && ch === "1") {
        out += "l";
      } else if (LEET_MAP[ch]) {
        out += LEET_MAP[ch];
      } else {
        out += ch;
      }
    }
    return out;
  }

  function getVariety(password) {
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasDigits = /[0-9]/.test(password);
    const hasSymbols = /[^a-zA-Z0-9]/.test(password);

    let poolSize = 0;
    let count = 0;

    if (hasLower) {
      poolSize += 26;
      count += 1;
    }
    if (hasUpper) {
      poolSize += 26;
      count += 1;
    }
    if (hasDigits) {
      poolSize += 10;
      count += 1;
    }
    if (hasSymbols) {
      poolSize += 32;
      count += 1;
    }

    return { hasLower, hasUpper, hasDigits, hasSymbols, poolSize, count };
  }

  function markUsed(used, start, end) {
    for (let i = start; i < end; i++) {
      used[i] = true;
    }
  }

  function isRangeFree(used, start, end) {
    for (let i = start; i < end; i++) {
      if (used[i]) {
        return false;
      }
    }
    return true;
  }

  function shortText(text) {
    if (text.length <= 24) {
      return text;
    }
    return text.slice(0, 21) + "...";
  }

  function findCommonMatch(password) {
    const lower = password.toLowerCase();
    const leetI = normaliseLeet(password, false);
    const leetL = normaliseLeet(password, true);

    if (COMMON_SET.has(lower)) {
      return { text: password, kind: "exact", prefix: "", suffix: "" };
    }
    if (COMMON_SET.has(leetI) || COMMON_SET.has(leetL)) {
      return { text: password, kind: "leet", prefix: "", suffix: "" };
    }

    const baseMatch = lower.match(/^([^a-z]*)([a-z]{4,})([^a-z]*)$/);
    if (baseMatch && COMMON_SET.has(baseMatch[2])) {
      return { text: baseMatch[2], kind: "base", prefix: baseMatch[1], suffix: baseMatch[3] };
    }

    const trailStripped = lower.replace(/[^a-z]+$/g, "");
    if (trailStripped.length >= 4 && COMMON_SET.has(trailStripped)) {
      return {
        text: trailStripped,
        kind: "base",
        prefix: "",
        suffix: lower.slice(trailStripped.length)
      };
    }

    const trailLeet = leetI.replace(/[^a-z]+$/g, "");
    if (trailLeet.length >= 4 && COMMON_SET.has(trailLeet)) {
      return {
        text: trailLeet,
        kind: "base-leet",
        prefix: "",
        suffix: lower.slice(trailLeet.length)
      };
    }

    const leadStripped = leetI.replace(/^[^a-z]+/g, "").replace(/[^a-z]+$/g, "");
    if (leadStripped.length >= 4 && COMMON_SET.has(leadStripped)) {
      const idx = leetI.indexOf(leadStripped);
      return {
        text: leadStripped,
        kind: "base-leet",
        prefix: lower.slice(0, idx),
        suffix: lower.slice(idx + leadStripped.length)
      };
    }

    return null;
  }

  function findKeyboardPatterns(password, used) {
    const lower = password.toLowerCase();
    const matches = [];
    let i = 0;

    while (i < lower.length) {
      let bestLen = 0;
      for (let r = 0; r < KEYBOARD_ROWS.length; r++) {
        const row = KEYBOARD_ROWS[r];
        let len = 4;
        while (i + len <= lower.length) {
          const piece = lower.slice(i, i + len);
          if (row.includes(piece)) {
            if (len > bestLen) {
              bestLen = len;
            }
            len += 1;
          } else {
            break;
          }
        }
      }

      if (bestLen >= 4 && isRangeFree(used, i, i + bestLen)) {
        matches.push(password.slice(i, i + bestLen));
        markUsed(used, i, i + bestLen);
        i += bestLen;
      } else {
        i += 1;
      }
    }

    return matches;
  }

  function isSeqStep(a, b, step) {
    const isLetter = /[a-z]/.test(a) && /[a-z]/.test(b);
    const isDigit = /[0-9]/.test(a) && /[0-9]/.test(b);
    if (!isLetter && !isDigit) {
      return false;
    }
    return b.charCodeAt(0) - a.charCodeAt(0) === step;
  }

  function findSequences(password, used) {
    const lower = password.toLowerCase();
    const matches = [];
    let i = 0;

    while (i < lower.length - 2) {
      const step = lower.charCodeAt(i + 1) - lower.charCodeAt(i);
      if ((step === 1 || step === -1) && isSeqStep(lower[i], lower[i + 1], step)) {
        let end = i + 2;
        while (end < lower.length && isSeqStep(lower[end - 1], lower[end], step)) {
          end += 1;
        }
        if (end - i >= 3 && isRangeFree(used, i, end)) {
          matches.push(password.slice(i, end));
          markUsed(used, i, end);
          i = end;
          continue;
        }
      }
      i += 1;
    }

    return matches;
  }

  function findRepeats(password, used) {
    const matches = [];
    let i = 0;

    while (i < password.length) {
      let end = i + 1;
      while (end < password.length && password[end] === password[i]) {
        end += 1;
      }
      if (end - i >= 3 && isRangeFree(used, i, end)) {
        matches.push(password.slice(i, end));
        markUsed(used, i, end);
        i = end;
        continue;
      }
      i += 1;
    }

    for (let size = 2; size <= 4; size++) {
      let pos = 0;
      while (pos + size * 2 <= password.length) {
        const chunk = password.slice(pos, pos + size).toLowerCase();
        let end = pos + size;
        while (
          end + size <= password.length &&
          password.slice(end, end + size).toLowerCase() === chunk
        ) {
          end += size;
        }
        if (end >= pos + size * 2 && isRangeFree(used, pos, end)) {
          matches.push(password.slice(pos, end));
          markUsed(used, pos, end);
          pos = end;
          continue;
        }
        pos += 1;
      }
    }

    return matches;
  }

  function findYearOrDate(password, used) {
    const matches = [];
    const yearRegex = /(19[0-9]{2}|20[0-9]{2})/g;
    let found = yearRegex.exec(password);

    while (found !== null) {
      const start = found.index;
      const end = start + found[0].length;
      if (isRangeFree(used, start, end)) {
        matches.push(found[0]);
        markUsed(used, start, end);
      }
      found = yearRegex.exec(password);
    }

    const dateRegex = /((0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])|(0[1-9]|[12][0-9]|3[01])(0[1-9]|1[0-2]))/g;
    found = dateRegex.exec(password);

    while (found !== null) {
      const start = found.index;
      const end = start + found[0].length;
      if (isRangeFree(used, start, end)) {
        matches.push(found[0]);
        markUsed(used, start, end);
      }
      found = dateRegex.exec(password);
    }

    return matches;
  }

  function findDictionaryWords(password, used) {
    const matches = [];
    const lower = password.toLowerCase();
    const maxLen = Math.min(8, lower.length);

    for (let i = 0; i < lower.length; i++) {
      if (used[i]) {
        continue;
      }
      for (let len = maxLen; len >= 4; len--) {
        if (i + len > lower.length) {
          continue;
        }
        if (!isRangeFree(used, i, i + len)) {
          continue;
        }
        const slice = lower.slice(i, i + len);
        const leet = normaliseLeet(slice, false);
        if (WORD_SET.has(slice) || WORD_SET.has(leet)) {
          matches.push(password.slice(i, i + len));
          markUsed(used, i, i + len);
          break;
        }
      }
    }

    return matches;
  }

  function estimateTailBits(text) {
    if (!text) {
      return 0;
    }
    const hasLetters = /[a-zA-Z]/.test(text);
    const hasDigits = /[0-9]/.test(text);
    const hasSymbols = /[^a-zA-Z0-9]/.test(text);

    if (!hasLetters && !hasSymbols && hasDigits) {
      if (text.length <= 2) {
        return 4;
      }
      if (/^(19|20)[0-9]{2}$/.test(text) || text === "123" || text === "1234") {
        return 5;
      }
      return Math.round(text.length * 2.5);
    }

    if (text.length === 1) {
      return 2;
    }

    const info = getVariety(text);
    return Math.round(text.length * Math.log2(Math.max(2, info.poolSize)) * 0.65);
  }

  function buildAdvice(password, analysis) {
    const tips = [];
    const variety = analysis.variety;
    const bits = analysis.bits;
    const commonMatch = analysis.commonMatch;
    const keyboard = analysis.keyboard;
    const sequences = analysis.sequences;
    const repeats = analysis.repeats;
    const dates = analysis.dates;
    const words = analysis.words;
    const currentTime = app.crackTime(bits);

    if (commonMatch) {
      tips.push("This matches or builds on a very common password. Replace it with 16+ random characters or a 5- to 6-word passphrase.");
    }
    if (keyboard.length > 0) {
      tips.push("Remove the keyboard run \"" + keyboard.join("\", \"") + "\". Cracking tools check rows like qwerty and asdf first.");
    }
    if (sequences.length > 0) {
      tips.push("Replace the sequence \"" + sequences.join("\", \"") + "\" with unpredictable characters.");
    }
    if (repeats.length > 0) {
      tips.push("Avoid repeating \"" + repeats.map(shortText).join("\", \"") + "\". Repeated characters add very little guessing effort.");
    }
    if (dates.length > 0) {
      tips.push("Remove the year or date \"" + dates.join("\", \"") + "\". Attackers try recent years and birthdays right away.");
    }
    if (words.length > 0 && !commonMatch && password.length < 18) {
      tips.push("Common words like \"" + words.join("\", \"") + "\" are easy to guess. Use 5 or 6 random words together, or mix in random characters.");
    }

    if (password.length < 16 && !commonMatch) {
      const addCount = 4;
      const targetPool = Math.max(26, variety.poolSize);
      const extraBits = Math.round(addCount * Math.log2(targetPool));
      const newBits = bits + extraBits;
      const newTime = app.crackTime(newBits);
      if (newTime !== currentTime) {
        tips.push(
          "Add " + addCount + " more random characters — that alone shifts crack time from " +
          currentTime + " to " + newTime + "."
        );
      } else {
        tips.push("Increase the length to at least 16 characters for stronger protection against offline attacks.");
      }
    }

    const missing = [];
    if (!variety.hasUpper) {
      missing.push("uppercase letters");
    }
    if (!variety.hasDigits) {
      missing.push("digits");
    }
    if (!variety.hasSymbols) {
      missing.push("symbols");
    }
    if (missing.length > 0 && password.length < 20 && !commonMatch) {
      let nextPool = variety.poolSize;
      if (!variety.hasUpper) {
        nextPool += 26;
      }
      if (!variety.hasDigits) {
        nextPool += 10;
      }
      if (!variety.hasSymbols) {
        nextPool += 32;
      }
      const gained = app.entropyBits(nextPool, password.length) - app.entropyBits(variety.poolSize, password.length);
      const jumpBits = bits + Math.max(1, gained);
      const jumpText = app.crackTime(jumpBits);
      let msg = "Mix in " + missing.join(", ");
      if (jumpText !== currentTime) {
        msg += " — expanding your pool raises the estimate from " + currentTime + " to " + jumpText + ".";
      } else {
        msg += " to widen the character pool.";
      }
      tips.push(msg);
    }

    if (tips.length === 0) {
      tips.push("No weak patterns found. Use a unique password like this for each account.");
      tips.push("Save it in a trusted password manager and enable two-factor authentication where available.");
    }

    return tips;
  }

  function checkPassword(password) {
    if (!password) {
      return null;
    }

    const variety = getVariety(password);
    const naiveBits = app.entropyBits(variety.poolSize, password.length);
    const used = new Array(password.length).fill(false);

    const commonMatch = findCommonMatch(password);
    const keyboard = findKeyboardPatterns(password, used);
    const sequences = findSequences(password, used);
    const repeats = findRepeats(password, used);
    const dates = findYearOrDate(password, used);
    const words = findDictionaryWords(password, used);

    let effectiveBits = 0;

    if (commonMatch) {
      effectiveBits = 10;
      if (commonMatch.kind === "leet" || commonMatch.kind === "base-leet") {
        effectiveBits += 2;
      }
      if (variety.hasUpper && variety.hasLower) {
        effectiveBits += 1;
      }
      if (commonMatch.kind === "base" || commonMatch.kind === "base-leet") {
        effectiveBits += estimateTailBits(commonMatch.prefix);
        effectiveBits += estimateTailBits(commonMatch.suffix);
      }
    } else {
      for (let i = 0; i < keyboard.length; i++) {
        effectiveBits += 4 + Math.log2(keyboard[i].length);
      }
      for (let i = 0; i < sequences.length; i++) {
        effectiveBits += 4 + Math.log2(sequences[i].length);
      }
      for (let i = 0; i < repeats.length; i++) {
        effectiveBits += 2 + Math.log2(repeats[i].length);
      }
      for (let i = 0; i < dates.length; i++) {
        effectiveBits += 7;
      }
      for (let i = 0; i < words.length; i++) {
        effectiveBits += 10;
        if (/[A-Z]/.test(words[i])) {
          effectiveBits += 1;
        }
      }

      let freeCount = 0;
      for (let i = 0; i < used.length; i++) {
        if (!used[i]) {
          freeCount += 1;
        }
      }

      if (freeCount > 0) {
        const perChar = Math.log2(Math.max(2, variety.poolSize));
        const allLettersOnly = /^[a-z]+$/.test(password);
        if (allLettersOnly && freeCount >= 6) {
          effectiveBits += freeCount * 3.0;
        } else {
          effectiveBits += freeCount * perChar;
        }
      }
    }

    const bits = Math.max(1, Math.min(naiveBits, Math.round(effectiveBits)));
    const band = app.strengthBand(bits);
    const timeText = app.crackTime(bits);
    const naiveTimeText = app.crackTime(naiveBits);

    const uniqueChars = new Set(password).size;
    const uniqueRatio = Math.round((uniqueChars / password.length) * 100);

    const breakdown = [
      {
        label: "Length",
        value: password.length + " characters",
        status: password.length >= 16 ? "good" : password.length >= 12 ? "warn" : "bad"
      },
      {
        label: "Character variety",
        value: variety.count + " of 4 sets",
        status: variety.count >= 3 ? "good" : variety.count === 2 ? "warn" : "bad"
      },
      {
        label: "Common password list",
        value: commonMatch ? "Match found (" + commonMatch.text + ")" : "Not in top 550 list",
        status: commonMatch ? "bad" : "good"
      },
      {
        label: "Repeated characters",
        value: repeats.length > 0 ? "Found: " + repeats.map(shortText).join(", ") : "None detected",
        status: repeats.length > 0 ? "warn" : "good"
      },
      {
        label: "Sequential runs",
        value: sequences.length > 0 ? "Found: " + sequences.join(", ") : "None detected",
        status: sequences.length > 0 ? "warn" : "good"
      },
      {
        label: "Keyboard patterns",
        value: keyboard.length > 0 ? "Found: " + keyboard.join(", ") : "None detected",
        status: keyboard.length > 0 ? "bad" : "good"
      },
      {
        label: "Year or date patterns",
        value: dates.length > 0 ? "Found: " + dates.join(", ") : "None detected",
        status: dates.length > 0 ? "warn" : "good"
      },
      {
        label: "Dictionary words",
        value: words.length > 0 ? "Found: " + words.join(", ") : "None from local list",
        status: words.length > 0 ? "warn" : "good"
      }
    ];

    const analysis = {
      bits,
      naiveBits,
      band,
      timeText,
      naiveTimeText,
      variety,
      uniqueRatio,
      commonMatch,
      keyboard,
      sequences,
      repeats,
      dates,
      words,
      breakdown
    };

    analysis.advice = buildAdvice(password, analysis);
    return analysis;
  }

  app.checkPassword = checkPassword;
})(window.KeyVault);
