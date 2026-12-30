window.KeyVault = window.KeyVault || {};

(function (app) {
  let toastTimer = null;

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) {
      return;
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  function fallbackCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  async function copyText(text) {
    if (!text) {
      return false;
    }
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        return fallbackCopy(text);
      }
    }
    return fallbackCopy(text);
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.textContent = isDark ? "Light mode" : "Dark mode";
      btn.setAttribute("aria-pressed", String(isDark));
    }
  }

  function renderGeneratedList(items, onCopyOne) {
    const list = document.getElementById("output-list");
    list.replaceChildren();

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const li = document.createElement("li");
      li.className = "output-item";

      const span = document.createElement("span");
      span.className = i === 0 && items.length === 1 ? "output-value is-primary" : "output-value";
      span.textContent = item.value;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-secondary btn-sm";
      btn.textContent = "Copy";
      btn.setAttribute("aria-label", "Copy password " + (i + 1));
      btn.addEventListener("click", () => onCopyOne(item.value, i + 1));

      li.appendChild(span);
      li.appendChild(btn);
      list.appendChild(li);
    }
  }

  function renderGeneratedMeter(item) {
    const bandEl = document.getElementById("gen-band");
    const fillEl = document.getElementById("gen-fill");
    const progressEl = document.getElementById("gen-progress");
    const entropyEl = document.getElementById("gen-entropy");
    const poolEl = document.getElementById("gen-pool");
    const crackEl = document.getElementById("gen-crack-time");
    const memBox = document.getElementById("memorability-box");
    const memScore = document.getElementById("mem-score");
    const memLabel = document.getElementById("mem-label");

    const band = app.strengthBand(item.bits);

    bandEl.textContent = band.label;
    bandEl.className = "band-badge band-" + band.key;

    fillEl.style.width = band.percent + "%";
    fillEl.className = "meter-fill fill-" + band.key;
    progressEl.setAttribute("aria-valuenow", String(band.percent));

    entropyEl.textContent = item.bits + " bits";
    poolEl.textContent = item.mode === "passphrase" ? item.poolSize + " words" : item.poolSize + " chars";
    crackEl.textContent = app.crackTime(item.bits);

    if (item.mode === "passphrase" && item.memorability) {
      memBox.classList.remove("is-hidden");
      memScore.textContent = item.memorability.score + "/100";
      memLabel.textContent = item.memorability.label;
    } else {
      memBox.classList.add("is-hidden");
    }
  }

  function renderPrintCard(items, mode) {
    const meta = document.getElementById("print-meta-line");
    const list = document.getElementById("print-list");
    list.replaceChildren();

    const label = mode === "passphrase" ? "Passphrase" : "Random password";
    const stamp = new Date().toLocaleString();
    meta.textContent = label + " batch (" + items.length + ") — created " + stamp + " offline.";

    for (let i = 0; i < items.length; i++) {
      const li = document.createElement("li");
      li.textContent = items[i].value;
      list.appendChild(li);
    }
  }

  function renderCheckResult(analysis) {
    const emptyEl = document.getElementById("check-empty");
    const resultsEl = document.getElementById("check-results");
    const bandEl = document.getElementById("check-band");
    const fillEl = document.getElementById("check-fill");
    const progressEl = document.getElementById("check-progress");
    const entropyEl = document.getElementById("check-entropy");
    const crackEl = document.getElementById("check-crack-time");
    const uniqueEl = document.getElementById("check-unique");
    const compareEl = document.getElementById("compare-note");
    const breakdownEl = document.getElementById("breakdown-list");
    const adviceEl = document.getElementById("advice-list");

    if (!analysis) {
      emptyEl.classList.remove("is-hidden");
      resultsEl.classList.add("is-hidden");
      bandEl.textContent = "Waiting";
      bandEl.className = "band-badge band-weak";
      fillEl.style.width = "0%";
      fillEl.className = "meter-fill fill-weak";
      progressEl.setAttribute("aria-valuenow", "0");
      entropyEl.textContent = "—";
      crackEl.textContent = "—";
      uniqueEl.textContent = "—";
      compareEl.textContent = "Strength is estimated from detected patterns, not just character-set size.";
      breakdownEl.replaceChildren();
      adviceEl.replaceChildren();
      return;
    }

    emptyEl.classList.add("is-hidden");
    resultsEl.classList.remove("is-hidden");

    bandEl.textContent = analysis.band.label;
    bandEl.className = "band-badge band-" + analysis.band.key;

    fillEl.style.width = analysis.band.percent + "%";
    fillEl.className = "meter-fill fill-" + analysis.band.key;
    progressEl.setAttribute("aria-valuenow", String(analysis.band.percent));

    entropyEl.textContent = analysis.bits + " bits";
    crackEl.textContent = analysis.timeText;
    uniqueEl.textContent = analysis.uniqueRatio + "%";

    if (analysis.naiveBits > analysis.bits) {
      compareEl.textContent =
        "Pool-only math would overestimate this at " + analysis.naiveBits +
        " bits (" + analysis.naiveTimeText + "). Pattern checks reduce it to " +
        analysis.bits + " bits.";
    } else {
      compareEl.textContent = "No predictable patterns reduced the pool estimate of " + analysis.naiveBits + " bits.";
    }

    breakdownEl.replaceChildren();
    for (let i = 0; i < analysis.breakdown.length; i++) {
      const row = analysis.breakdown[i];
      const li = document.createElement("li");
      li.className = "breakdown-item";

      const key = document.createElement("span");
      key.className = "breakdown-key";
      key.textContent = row.label;

      const val = document.createElement("span");
      val.className = "breakdown-val status-" + row.status;
      val.textContent = row.value;

      li.appendChild(key);
      li.appendChild(val);
      breakdownEl.appendChild(li);
    }

    adviceEl.replaceChildren();
    for (let i = 0; i < analysis.advice.length; i++) {
      const li = document.createElement("li");
      li.textContent = analysis.advice[i];
      adviceEl.appendChild(li);
    }
  }

  function downloadTextFile(filename, lines) {
    const blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  app.showToast = showToast;
  app.copyText = copyText;
  app.applyTheme = applyTheme;
  app.renderGeneratedList = renderGeneratedList;
  app.renderGeneratedMeter = renderGeneratedMeter;
  app.renderPrintCard = renderPrintCard;
  app.renderCheckResult = renderCheckResult;
  app.downloadTextFile = downloadTextFile;
})(window.KeyVault);
