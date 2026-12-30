window.KeyVault = window.KeyVault || {};

(function (app) {
  const CHAR_SETS = {
    lower: "abcdefghijklmnopqrstuvwxyz",
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    digits: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{}|;:,.<>?"
  };

  const SIMILAR_CHARS = "0Oo1lI|";

  function randInt(max) {
    if (!Number.isInteger(max) || max <= 0 || max > 0x100000000) {
      throw new RangeError("max must be between 1 and 4294967296");
    }
    const limit = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    do {
      crypto.getRandomValues(buf);
    } while (buf[0] >= limit);
    return buf[0] % max;
  }

  function removeSimilar(text) {
    let clean = "";
    for (let i = 0; i < text.length; i++) {
      if (!SIMILAR_CHARS.includes(text[i])) {
        clean += text[i];
      }
    }
    return clean;
  }

  function buildCharacterPools(sets, excludeSimilar) {
    const keys = ["lower", "upper", "digits", "symbols"];
    const activeSets = [];
    let combined = "";

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (!sets[key]) {
        continue;
      }
      const chars = excludeSimilar ? removeSimilar(CHAR_SETS[key]) : CHAR_SETS[key];
      if (chars.length > 0) {
        activeSets.push(chars);
        combined += chars;
      }
    }

    return { activeSets, combined };
  }

  function shuffleArray(items) {
    const list = items.slice();
    for (let i = list.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      const temp = list[i];
      list[i] = list[j];
      list[j] = temp;
    }
    return list;
  }

  function generatePassword(settings) {
    const length = Math.max(8, Math.min(64, Number(settings.length) || 16));
    const pools = buildCharacterPools(settings.sets, Boolean(settings.excludeSimilar));
    const activeSets = pools.activeSets;
    const combined = pools.combined;

    if (activeSets.length === 0) {
      throw new Error("Select at least one character set.");
    }

    const chars = [];
    for (let i = 0; i < activeSets.length; i++) {
      const group = activeSets[i];
      chars.push(group[randInt(group.length)]);
    }

    while (chars.length < length) {
      chars.push(combined[randInt(combined.length)]);
    }

    const value = shuffleArray(chars).join("");
    const poolSize = combined.length;
    const bits = app.entropyBits(poolSize, length);

    return { value, poolSize, bits, mode: "password" };
  }

  function memorabilityScore(words, separator, includeNumber) {
    let totalLetters = 0;
    let longWords = 0;

    for (let i = 0; i < words.length; i++) {
      totalLetters += words[i].length;
      if (words[i].length > 6) {
        longWords += 1;
      }
    }

    const avgLength = totalLetters / Math.max(1, words.length);
    let score = 96;

    if (words.length > 4) {
      score -= (words.length - 4) * 9;
    }
    if (avgLength > 5) {
      score -= Math.round((avgLength - 5) * 6);
    }
    score -= longWords * 4;

    if (includeNumber) {
      score -= 6;
    }
    if (separator === " " || separator === "-") {
      score += 4;
    }

    if (score < 20) {
      score = 20;
    }
    if (score > 100) {
      score = 100;
    }

    let label = "Easy to remember";
    if (score < 55) {
      label = "Takes practice";
    } else if (score < 78) {
      label = "Moderate recall";
    }

    return { score, label };
  }

  function generatePassphrase(settings) {
    const wordList = app.WORD_LIST;
    const count = Math.max(4, Math.min(6, Number(settings.passphraseWords) || 4));
    const separator = typeof settings.separator === "string" ? settings.separator : "-";
    const includeNumber = Boolean(settings.includeNumber);

    const words = [];
    for (let i = 0; i < count; i++) {
      words.push(wordList[randInt(wordList.length)]);
    }

    let value = words.join(separator);
    if (includeNumber) {
      const num = String(randInt(100)).padStart(2, "0");
      value = value + separator + num;
    }

    const bits = app.passphraseEntropy(count, wordList.length, includeNumber);
    const memorability = memorabilityScore(words, separator, includeNumber);

    return {
      value,
      words,
      poolSize: wordList.length,
      bits,
      memorability,
      mode: "passphrase"
    };
  }

  function generateBatch(settings, mode, quantity) {
    const count = Math.max(1, Math.min(20, Number(quantity) || 1));
    const output = [];

    for (let i = 0; i < count; i++) {
      if (mode === "passphrase") {
        output.push(generatePassphrase(settings));
      } else {
        output.push(generatePassword(settings));
      }
    }

    return output;
  }

  app.randInt = randInt;
  app.buildCharacterPools = buildCharacterPools;
  app.shuffleArray = shuffleArray;
  app.generatePassword = generatePassword;
  app.memorabilityScore = memorabilityScore;
  app.generatePassphrase = generatePassphrase;
  app.generateBatch = generateBatch;
})(window.KeyVault);
