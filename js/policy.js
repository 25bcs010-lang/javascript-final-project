(function (app) {
  const settings = app.loadSettings();
  app.applyTheme(settings.theme);

  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      settings.theme = settings.theme === "dark" ? "light" : "dark";
      app.applyTheme(settings.theme);
      app.saveSettings(settings);
    });
  }
})(window.KeyVault);
