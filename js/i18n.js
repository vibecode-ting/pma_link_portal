/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Localization Engine (i18n)
 */

(function () {
  'use strict';

  var SUPPORTED_LOCALES = ['en', 'my', 'zh-TW'];
  var DEFAULT_LOCALE = 'en';
  var STORAGE_KEY = 'pouchen.lang';

  var currentLocale = DEFAULT_LOCALE;
  var localeCache = {};

  function detectLocale() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LOCALES.indexOf(saved) !== -1) {
        return saved;
      }
    } catch (e) { /* private browsing */ }

    var navLangs = navigator.languages || [navigator.language || navigator.userLanguage || ''];
    for (var i = 0; i < navLangs.length; i++) {
      var code = (navLangs[i] || '').toLowerCase();
      if (code.indexOf('my') === 0) return 'my';
      if (code === 'zh-tw' || code === 'zh-hk' || code === 'zh-mo' || (code.indexOf('zh') === 0 && code.indexOf('cn') === -1)) {
        return 'zh-TW';
      }
      if (code.indexOf('en') === 0) return 'en';
    }
    return DEFAULT_LOCALE;
  }

  function fetchLocale(locale) {
    if (localeCache[locale]) {
      return Promise.resolve(localeCache[locale]);
    }
    return fetch('locales/' + locale + '.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        localeCache[locale] = data;
        return data;
      })
      .catch(function (err) {
        console.warn('[i18n] Failed to load locale: ' + locale, err);
        return {};
      });
  }

  function t(key, vars) {
    var dict = localeCache[currentLocale] || {};
    var str = dict[key];

    if (str === undefined && currentLocale !== DEFAULT_LOCALE) {
      var enDict = localeCache[DEFAULT_LOCALE] || {};
      str = enDict[key];
    }

    if (str === undefined) {
      return key;
    }

    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach(function (v) {
        var val = vars[v];
        str = str.replace(new RegExp('\\{' + v + '\\}', 'g'), val);
      });
    }

    return str;
  }

  function applyDOMTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (key) {
        el.textContent = t(key);
      }
    });

    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      var raw = el.getAttribute('data-i18n-attr');
      if (!raw) return;
      var pairs = raw.split(',');
      pairs.forEach(function (pair) {
        var parts = pair.split(':');
        if (parts.length === 2) {
          var attr = parts[0].trim();
          var key = parts[1].trim();
          el.setAttribute(attr, t(key));
        }
      });
    });

    document.title = t('app.title') + ' · Pouchen Myanmar Adidas';
  }

  function updateButtons(locale) {
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      var match = btn.getAttribute('data-lang') === locale;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
    });
  }

  function setLocale(locale) {
    if (SUPPORTED_LOCALES.indexOf(locale) === -1) {
      locale = DEFAULT_LOCALE;
    }

    currentLocale = locale;
    document.documentElement.setAttribute('lang', locale);

    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch (e) { /* private mode */ }

    updateButtons(locale);

    function notifyAndApply() {
      applyDOMTranslations();
      window.dispatchEvent(new CustomEvent('pouchen:localechange', {
        detail: { locale: locale, t: t }
      }));
      return locale;
    }

    // Instant in-memory execution when locale is already in cache
    if (localeCache[locale]) {
      return Promise.resolve(notifyAndApply());
    }

    // Fallback: network fetch if not yet cached
    var promises = [fetchLocale(locale)];
    if (locale !== DEFAULT_LOCALE && !localeCache[DEFAULT_LOCALE]) {
      promises.push(fetchLocale(DEFAULT_LOCALE));
    }

    return Promise.all(promises).then(function () {
      return notifyAndApply();
    });
  }

  function init() {
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = this.getAttribute('data-lang');
        if (lang && lang !== currentLocale) {
          setLocale(lang);
        }
      });
    });

    var initialLocale = detectLocale();

    // Pre-load all supported locales simultaneously for instant 0ms switching
    return fetchLocale(initialLocale).then(function () {
      var res = setLocale(initialLocale);
      SUPPORTED_LOCALES.forEach(function (loc) {
        if (loc !== initialLocale && !localeCache[loc]) {
          fetchLocale(loc);
        }
      });
      return res;
    });
  }

  window.POUCHEN_I18N = {
    init: init,
    t: t,
    setLocale: setLocale,
    getLocale: function () { return currentLocale; },
    getDict: function (loc) { return localeCache[loc] || {}; },
    SUPPORTED_LOCALES: SUPPORTED_LOCALES
  };
})();
