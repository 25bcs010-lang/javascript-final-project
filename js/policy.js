import { loadSettings, saveSettings } from "./storage.js";
import { applyTheme } from "./ui.js";

const settings = loadSettings();
applyTheme(settings.theme);

const toggleBtn = document.getElementById("theme-toggle");
if (toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    settings.theme = settings.theme === "dark" ? "light" : "dark";
    applyTheme(settings.theme);
    saveSettings(settings);
  });
}
