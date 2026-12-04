(() => {
  const root = document.documentElement;
  let theme = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  try {
    const saved = JSON.parse(localStorage.getItem("su.console.appearance"))?.state?.theme;
    if (saved === "light" || saved === "dark") theme = saved;
  } catch {
    // 隐私模式或损坏的偏好记录仍沿用系统配色。
  }
  root.dataset.theme = theme;

  const colors = document.querySelectorAll('meta[name="theme-color"]');
  function syncThemeColor() {
    for (const color of colors) {
      color.media = color.dataset.scheme === root.dataset.theme ? "all" : "not all";
    }
  }
  syncThemeColor();
  new MutationObserver(syncThemeColor).observe(root, { attributeFilter: ["data-theme"] });
})();
