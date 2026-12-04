const STORAGE_KEY = 'college-town-homes-theme';
const THEMES = new Set(['light', 'dark']);

function readPreference() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return THEMES.has(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function currentTheme() {
  return document.documentElement.dataset.theme || 'light';
}

export function setTheme(theme, { persist = true } = {}) {
  const selected = THEMES.has(theme) ? theme : 'light';
  document.documentElement.dataset.theme = selected;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = selected === 'dark' ? '#101815' : '#f4f7f5';

  const toggle = document.getElementById('theme-toggle');
  const label = document.getElementById('theme-toggle-label');
  const icon = document.getElementById('theme-icon');
  const nextLabel = selected === 'dark' ? 'Light mode' : 'Dark mode';
  if (toggle) {
    toggle.setAttribute('aria-label', `Switch to ${selected === 'dark' ? 'light' : 'dark'} mode`);
    toggle.setAttribute('aria-pressed', String(selected === 'dark'));
    toggle.title = `Switch to ${selected === 'dark' ? 'light' : 'dark'} mode`;
  }
  if (label) label.textContent = nextLabel;
  if (icon) icon.innerHTML = selected === 'dark'
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>'
    : '<path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z"/>';

  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, selected);
    } catch {
      // The active theme still changes when browser storage is unavailable.
    }
  }
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: selected } }));
  return selected;
}

export function initTheme() {
  const saved = readPreference();
  const systemPreference = window.matchMedia?.('(prefers-color-scheme: dark)');
  const initial = saved || (systemPreference?.matches ? 'dark' : 'light');
  setTheme(initial, { persist: false });

  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  });

  if (!saved && systemPreference) {
    const updateFromSystem = event => {
      if (!readPreference()) setTheme(event.matches ? 'dark' : 'light', { persist: false });
    };
    if (systemPreference.addEventListener) systemPreference.addEventListener('change', updateFromSystem);
    else systemPreference.addListener?.(updateFromSystem);
  }
  return initial;
}
