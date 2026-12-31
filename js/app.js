(function (app) {
  const state = {
    settings: app.loadSettings(),
    mode: "password",
    quantity: 1,
    activeTab: "generate",
    items: []
  };

  function syncControls() {
    document.getElementById("pw-length").value = state.settings.length;
    document.getElementById("pw-length-value").textContent = String(state.settings.length);

    document.getElementById("set-lower").checked = state.settings.sets.lower;
    document.getElementById("set-upper").checked = state.settings.sets.upper;
    document.getElementById("set-digits").checked = state.settings.sets.digits;
    document.getElementById("set-symbols").checked = state.settings.sets.symbols;
    document.getElementById("exclude-similar").checked = state.settings.excludeSimilar;

    document.getElementById("pp-words").value = state.settings.passphraseWords;
    document.getElementById("pp-words-value").textContent = String(state.settings.passphraseWords);
    document.getElementById("pp-separator").value = state.settings.separator;
    document.getElementById("pp-number").checked = state.settings.includeNumber;

    document.getElementById("pw-quantity").value = state.quantity;
    document.getElementById("pw-quantity-value").textContent = String(state.quantity);

    app.applyTheme(state.settings.theme);
  }

  function updateModeUI() {
    const isPassphrase = state.mode === "passphrase";
    document.getElementById("password-controls").classList.toggle("is-hidden", isPassphrase);
    document.getElementById("passphrase-controls").classList.toggle("is-hidden", !isPassphrase);

    const pwBtn = document.getElementById("mode-password");
    const ppBtn = document.getElementById("mode-passphrase");
    pwBtn.classList.toggle("is-active", !isPassphrase);
    pwBtn.setAttribute("aria-pressed", String(!isPassphrase));
    ppBtn.classList.toggle("is-active", isPassphrase);
    ppBtn.setAttribute("aria-pressed", String(isPassphrase));
  }

  function switchTab(tab) {
    state.activeTab = tab;
    const isGen = tab === "generate";

    const genTab = document.getElementById("tab-generate");
    const chkTab = document.getElementById("tab-check");
    const genPanel = document.getElementById("panel-generate");
    const chkPanel = document.getElementById("panel-check");

    genTab.classList.toggle("is-active", isGen);
    genTab.setAttribute("aria-selected", String(isGen));
    genTab.tabIndex = isGen ? 0 : -1;

    chkTab.classList.toggle("is-active", !isGen);
    chkTab.setAttribute("aria-selected", String(!isGen));
    chkTab.tabIndex = isGen ? -1 : 0;

    genPanel.classList.toggle("is-hidden", !isGen);
    chkPanel.classList.toggle("is-hidden", isGen);
  }

  function regenerate() {
    state.items = app.generateBatch(state.settings, state.mode, state.quantity);
    app.renderGeneratedList(state.items, async (value, index) => {
      const ok = await app.copyText(value);
      app.showToast(ok ? "Copied item " + index + ". Clear clipboard after use." : "Copy failed in this browser.");
    });
    if (state.items.length > 0) {
      app.renderGeneratedMeter(state.items[0]);
      app.renderPrintCard(state.items, state.mode);
    }
  }

  function persist() {
    app.saveSettings(state.settings);
  }

  function handleSetToggle(key, checkbox) {
    const errorEl = document.getElementById("charset-error");
    const sets = state.settings.sets;
    const activeCount = Number(sets.lower) + Number(sets.upper) + Number(sets.digits) + Number(sets.symbols);

    if (!checkbox.checked && activeCount <= 1) {
      checkbox.checked = true;
      errorEl.textContent = "Keep at least one character set enabled.";
      return;
    }

    errorEl.textContent = "";
    sets[key] = checkbox.checked;
    persist();
    regenerate();
  }

  function runCheck() {
    const input = document.getElementById("check-input").value;
    app.renderCheckResult(app.checkPassword(input));
  }

  function isTypingTarget(target) {
    if (!target) {
      return false;
    }
    const tag = target.tagName;
    return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA";
  }

  function bindEvents() {
    const genTab = document.getElementById("tab-generate");
    const chkTab = document.getElementById("tab-check");
    genTab.addEventListener("click", () => switchTab("generate"));
    chkTab.addEventListener("click", () => switchTab("check"));

    const onTabKey = (event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const next = state.activeTab === "generate" ? "check" : "generate";
        switchTab(next);
        document.getElementById(next === "generate" ? "tab-generate" : "tab-check").focus();
      }
    };
    genTab.addEventListener("keydown", onTabKey);
    chkTab.addEventListener("keydown", onTabKey);

    document.getElementById("mode-password").addEventListener("click", () => {
      state.mode = "password";
      updateModeUI();
      regenerate();
    });

    document.getElementById("mode-passphrase").addEventListener("click", () => {
      state.mode = "passphrase";
      document.getElementById("charset-error").textContent = "";
      updateModeUI();
      regenerate();
    });

    document.getElementById("pw-length").addEventListener("input", (event) => {
      state.settings.length = Number(event.target.value);
      document.getElementById("pw-length-value").textContent = String(state.settings.length);
      persist();
      regenerate();
    });

    const setMap = [
      ["lower", "set-lower"],
      ["upper", "set-upper"],
      ["digits", "set-digits"],
      ["symbols", "set-symbols"]
    ];
    for (let i = 0; i < setMap.length; i++) {
      const pair = setMap[i];
      const el = document.getElementById(pair[1]);
      el.addEventListener("change", () => handleSetToggle(pair[0], el));
    }

    document.getElementById("exclude-similar").addEventListener("change", (event) => {
      state.settings.excludeSimilar = event.target.checked;
      persist();
      regenerate();
    });

    document.getElementById("pp-words").addEventListener("input", (event) => {
      state.settings.passphraseWords = Number(event.target.value);
      document.getElementById("pp-words-value").textContent = String(state.settings.passphraseWords);
      persist();
      regenerate();
    });

    document.getElementById("pp-separator").addEventListener("change", (event) => {
      state.settings.separator = event.target.value;
      persist();
      regenerate();
    });

    document.getElementById("pp-number").addEventListener("change", (event) => {
      state.settings.includeNumber = event.target.checked;
      persist();
      regenerate();
    });

    document.getElementById("pw-quantity").addEventListener("input", (event) => {
      state.quantity = Number(event.target.value);
      document.getElementById("pw-quantity-value").textContent = String(state.quantity);
      regenerate();
    });

    document.getElementById("generate-btn").addEventListener("click", regenerate);

    document.getElementById("copy-all-btn").addEventListener("click", async () => {
      const text = state.items.map((item) => item.value).join("\n");
      const ok = await app.copyText(text);
      app.showToast(ok ? "Copied " + state.items.length + " item(s). Clear clipboard after use." : "Copy failed.");
    });

    document.getElementById("download-btn").addEventListener("click", () => {
      const lines = state.items.map((item) => item.value);
      const filename = state.mode === "passphrase" ? "passphrases.txt" : "passwords.txt";
      app.downloadTextFile(filename, lines);
      app.showToast("Downloaded " + filename + " locally.");
    });

    document.getElementById("print-card-btn").addEventListener("click", () => {
      app.renderPrintCard(state.items, state.mode);
      window.print();
    });

    document.getElementById("theme-toggle").addEventListener("click", () => {
      state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
      app.applyTheme(state.settings.theme);
      persist();
    });

    document.getElementById("check-input").addEventListener("input", runCheck);

    document.getElementById("toggle-visibility").addEventListener("click", (event) => {
      const input = document.getElementById("check-input");
      const btn = event.currentTarget;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });

    document.getElementById("clear-check-btn").addEventListener("click", () => {
      const input = document.getElementById("check-input");
      input.value = "";
      runCheck();
      input.focus();
    });

    document.addEventListener("keydown", async (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (isTypingTarget(event.target)) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "1") {
        switchTab("generate");
      } else if (key === "2") {
        switchTab("check");
      } else if (key === "g" && state.activeTab === "generate") {
        regenerate();
      } else if (key === "c" && state.activeTab === "generate" && state.items.length > 0) {
        const ok = await app.copyText(state.items[0].value);
        app.showToast(ok ? "Copied first item. Clear clipboard after use." : "Copy failed.");
      }
    });
  }

  function init() {
    syncControls();
    updateModeUI();
    bindEvents();
    regenerate();
    runCheck();
  }

  init();
})(window.KeyVault);
