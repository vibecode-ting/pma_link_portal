/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Dark / Light Theme Controller
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'pouchen.theme';
  var toggleBtn = document.getElementById('themeToggle');

  function getSavedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function getSystemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') || getSavedTheme() || getSystemTheme();
  }

  function applyTheme(theme, save) {
    document.documentElement.setAttribute('data-theme', theme);

    if (toggleBtn) {
      var isDark = theme === 'dark';
      toggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      toggleBtn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }

    if (save) {
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch (e) { /* private mode */ }
    }

    window.dispatchEvent(new CustomEvent('pouchen:themechange', {
      detail: { theme: theme }
    }));
  }

  function toggle() {
    var next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
  }

  function init() {
    var initial = getCurrentTheme();
    applyTheme(initial, false);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', toggle);
    }

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
        if (!getSavedTheme()) {
          applyTheme(e.matches ? 'dark' : 'light', false);
        }
      });
    }
  }

  window.POUCHEN_THEME = {
    init: init,
    toggle: toggle,
    getTheme: getCurrentTheme,
    setTheme: applyTheme
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
