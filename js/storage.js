window.KeyVault = window.KeyVault || {};

(function (app) {
  const STORAGE_KEY = "pw:settings";

  const DEFAULT_SETTINGS = {
    length: 16,
    sets: {
      lower: true,
      upper: true,
      digits: true,
      symbols: true
    },
    excludeSimilar: true,
    passphraseWords: 4,
    separator: "-",
    includeNumber: false,
    theme: "light"
  };

  const ALLOWED_SEPARATORS = ["-", "_", ".", " ", "/"];

  function mergeSettings(raw) {
    if (!raw || typeof raw !== "object") {
      return {
        ...DEFAULT_SETTINGS,
        sets: { ...DEFAULT_SETTINGS.sets }
      };
    }

    const sets = {
      lower: typeof raw.sets?.lower === "boolean" ? raw.sets.lower : true,
      upper: typeof raw.sets?.upper === "boolean" ? raw.sets.upper : true,
      digits: typeof raw.sets?.digits === "boolean" ? raw.sets.digits : true,
      symbols: typeof raw.sets?.symbols === "boolean" ? raw.sets.symbols : true
    };

    if (!sets.lower && !sets.upper && !sets.digits && !sets.symbols) {
      sets.lower = true;
    }

    const length = Number(raw.length);
    const words = Number(raw.passphraseWords);
    const separator = ALLOWED_SEPARATORS.includes(raw.separator) ? raw.separator : "-";

    return {
      length: Number.isInteger(length) && length >= 8 && length <= 64 ? length : 16,
      sets,
      excludeSimilar: typeof raw.excludeSimilar === "boolean" ? raw.excludeSimilar : true,
      passphraseWords: Number.isInteger(words) && words >= 4 && words <= 6 ? words : 4,
      separator,
      includeNumber: typeof raw.includeNumber === "boolean" ? raw.includeNumber : false,
      theme: raw.theme === "dark" ? "dark" : "light"
    };
  }

  function loadSettings() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        return mergeSettings(null);
      }
      return mergeSettings(JSON.parse(saved));
    } catch (error) {
      return mergeSettings(null);
    }
  }

  function saveSettings(settings) {
    try {
      const clean = mergeSettings(settings);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return true;
    } catch (error) {
      return false;
    }
  }

  app.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  app.loadSettings = loadSettings;
  app.saveSettings = saveSettings;
})(window.KeyVault);
