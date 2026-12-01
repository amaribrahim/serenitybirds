/*
  A night mode switch for any button. Styles come from CSS light-dark(), so this only sets color-scheme.
  Follows the system until someone clicks, then remembers the choice under `key`.
*/
export function nightToggle(button, {
  key = "night-mode",
  root = document.documentElement,
  storage = localStorage,
  systemDark = matchMedia("(prefers-color-scheme: dark)").matches
} = {}) {
  let chosen = null;
  try { chosen = storage.getItem(key); } catch {}      // storage can throw in private modes
  let night = chosen ? chosen === "on" : systemDark;

  const apply = () => {
    root.style.colorScheme = night ? "dark" : "light";
    button.setAttribute("aria-pressed", String(night));
  };
  button.addEventListener("click", () => {
    night = !night;
    apply();
    try { storage.setItem(key, night ? "on" : "off"); } catch {}
  });
  apply();
}
