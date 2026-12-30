window.KeyVault = window.KeyVault || {};

(function (app) {
  const GUESSES_PER_SECOND = 1e10;

  function entropyBits(poolSize, length) {
    if (poolSize <= 1 || length <= 0) {
      return 0;
    }
    return Math.round(length * Math.log2(poolSize));
  }

  function passphraseEntropy(wordCount, listSize, includeNumber) {
    if (wordCount <= 0 || listSize <= 1) {
      return 0;
    }
    let bits = wordCount * Math.log2(listSize);
    if (includeNumber) {
      bits += Math.log2(100);
    }
    return Math.round(bits);
  }

  function crackTimeSeconds(bits, guessesPerSec) {
    const rate = guessesPerSec || GUESSES_PER_SECOND;
    if (bits <= 0 || rate <= 0) {
      return 0;
    }
    if (bits > 200) {
      return Number.MAX_VALUE;
    }
    return Math.pow(2, bits - 1) / rate;
  }

  function unitText(value, unit) {
    if (value === 1) {
      return "1 " + unit;
    }
    return value + " " + unit + "s";
  }

  function humaniseDuration(seconds) {
    if (!Number.isFinite(seconds) || seconds >= 31557600 * 1e12) {
      return "trillions of years";
    }
    if (seconds < 0.001) {
      return "instant";
    }
    if (seconds < 1) {
      return "less than a second";
    }
    if (seconds < 60) {
      return unitText(Math.round(seconds), "second");
    }
    const minutes = seconds / 60;
    if (minutes < 60) {
      return unitText(Math.round(minutes), "minute");
    }
    const hours = minutes / 60;
    if (hours < 24) {
      return unitText(Math.round(hours), "hour");
    }
    const days = hours / 24;
    if (days < 30.44) {
      return unitText(Math.round(days), "day");
    }
    const months = days / 30.44;
    if (months < 12) {
      return unitText(Math.round(months), "month");
    }
    const years = seconds / 31557600;
    if (years < 1000) {
      return unitText(Math.round(years), "year");
    }
    if (years < 1e6) {
      return Math.round(years / 1000) + " thousand years";
    }
    if (years < 1e9) {
      return Math.round(years / 1e6) + " million years";
    }
    return Math.round(years / 1e9) + " billion years";
  }

  function crackTime(bits, guessesPerSec) {
    return humaniseDuration(crackTimeSeconds(bits, guessesPerSec));
  }

  function strengthBand(bits) {
    if (bits < 36) {
      return { label: "Weak", level: 1, key: "weak", percent: 20 };
    }
    if (bits < 50) {
      return { label: "Fair", level: 2, key: "fair", percent: 42 };
    }
    if (bits < 65) {
      return { label: "Good", level: 3, key: "good", percent: 64 };
    }
    if (bits < 80) {
      return { label: "Strong", level: 4, key: "strong", percent: 82 };
    }
    return { label: "Very strong", level: 5, key: "very-strong", percent: 100 };
  }

  app.GUESSES_PER_SECOND = GUESSES_PER_SECOND;
  app.entropyBits = entropyBits;
  app.passphraseEntropy = passphraseEntropy;
  app.crackTimeSeconds = crackTimeSeconds;
  app.humaniseDuration = humaniseDuration;
  app.crackTime = crackTime;
  app.strengthBand = strengthBand;
})(window.KeyVault);
