(() => {
  const toggle = document.getElementById("healthThemeToggle");
  const meta = document.querySelector('meta[name="theme-color"]');
  let saved = null;
  try { saved = localStorage.getItem("jk-engine-theme"); } catch {}
  const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const apply = theme => {
    document.documentElement.dataset.theme = theme;
    const dark = theme === "dark";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", dark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন");
    toggle.querySelector(".theme-icon").textContent = dark ? "☀" : "☾";
    toggle.querySelector(".theme-label").textContent = dark ? "Light" : "Dark";
    meta?.setAttribute("content", dark ? "#0b1423" : "#1358c8");
  };
  apply(saved === "light" || saved === "dark" ? saved : (systemDark ? "dark" : "light"));
  toggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    try { localStorage.setItem("jk-engine-theme", next); } catch {}
  });
  document.getElementById("healthYear").textContent = new Date().getFullYear();
})();