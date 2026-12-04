import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { currentTheme, initTheme } from '../assets/js/theme.js';

function browserFixture({ saved = null, systemDark = false } = {}) {
  const data = new Map(saved === null ? [] : [['college-town-homes-theme', saved]]);
  const listeners = [];
  const events = [];
  const toggleListeners = {};
  const toggle = {
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, handler) { toggleListeners[name] = handler; }
  };
  const label = { textContent: '' };
  const meta = { content: '' };
  const root = { dataset: {} };
  globalThis.document = {
    documentElement: root,
    getElementById(id) { return id === 'theme-toggle' ? toggle : id === 'theme-toggle-label' ? label : null; },
    querySelector() { return meta; },
    dispatchEvent(event) { events.push(event); return true; }
  };
  globalThis.window = {
    localStorage: {
      getItem(key) { return data.get(key) || null; },
      setItem(key, value) { data.set(key, value); }
    },
    matchMedia() {
      return { matches: systemDark, addEventListener(type, handler) { listeners.push(handler); } };
    }
  };
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, options) { this.type = type; this.detail = options.detail; }
  };
  return { root, toggle, toggleListeners, label, meta, data, listeners, events };
}

test('first visit follows the system theme, toggles without reload, and saves the choice', () => {
  const fixture = browserFixture({ systemDark: true });
  assert.equal(initTheme(), 'dark');
  assert.equal(currentTheme(), 'dark');
  assert.equal(fixture.label.textContent, 'Light mode');
  assert.equal(fixture.toggle.attributes['aria-pressed'], 'true');
  assert.equal(fixture.meta.content, '#101815');

  fixture.toggleListeners.click();
  assert.equal(currentTheme(), 'light');
  assert.equal(fixture.label.textContent, 'Dark mode');
  assert.equal(fixture.toggle.attributes['aria-label'], 'Switch to dark mode');
  assert.equal(fixture.data.get('college-town-homes-theme'), 'light');
  assert.deepEqual(fixture.events.at(-1).detail, { theme: 'light' });

  fixture.listeners[0]({ matches: true });
  assert.equal(currentTheme(), 'light', 'a later system preference must not override the visitor choice');
});

test('a saved theme wins over the system preference and can be changed persistently', () => {
  const fixture = browserFixture({ saved: 'light', systemDark: true });
  assert.equal(initTheme(), 'light');
  fixture.toggleListeners.click();
  assert.equal(currentTheme(), 'dark');
  assert.equal(fixture.data.get('college-town-homes-theme'), 'dark');
  assert.equal(fixture.meta.content, '#101815');
});

test('dark map styling affects only the local OSM base tile pane', async () => {
  const css = await readFile(new URL('../assets/css/styles.css', import.meta.url), 'utf8');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(css, /\.city-map\[data-theme="dark"\] \.leaflet-tile-pane\s*\{[^}]*filter:/);
  assert.doesNotMatch(css, /\.leaflet-(?:marker|popup|control)[^{]*\{[^}]*filter:/);
  assert.match(html, /assets\/vendor\/leaflet\/leaflet\.css/);
  assert.match(html, /assets\/vendor\/leaflet\/leaflet\.js/);
  assert.doesNotMatch(html, /unpkg\.com\/leaflet/);
});
