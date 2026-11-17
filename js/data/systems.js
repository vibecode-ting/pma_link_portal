/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Dynamic Data Loader & Persistence Manager
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'pouchen.catalog_data';
  var WEBHOOK_STORAGE_KEY = 'pouchen.admin_webhook';

  // In-memory fallback default catalog
  var DEFAULT_DATA = {
    version: '1.1.0',
    webhookUrl: 'https://default9417e3e0b05943b8938901df136425.6e.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/11/workflows/619045db728b4571bd5f01843af356f7/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=SbOATT_cfAplMfuWaZbGBKJskFEzuXz56XQqIuX_5d8',
    contactEmail: 'mpc.erp@pouchen.com.mm',
    categories: [
      { id: 'all', key: 'category.all' },
      { id: 'erp', key: 'category.erp' },
      { id: 'mes', key: 'category.mes' },
      { id: 'quality', key: 'category.quality' },
      { id: 'warehouse', key: 'category.warehouse' },
      { id: 'hr', key: 'category.hr' },
      { id: 'reporting', key: 'category.reporting' },
      { id: 'collaboration', key: 'category.collaboration' },
      { id: 'infrastructure', key: 'category.infrastructure' }
    ],
    tags: [
      { id: 'all-factories', key: 'tag.all-factories' },
      { id: 'b150', key: 'tag.b150' },
      { id: 'b160', key: 'tag.b160' },
      { id: 'prd', key: 'tag.prd' },
      { id: 'qas', key: 'tag.qas' },
      { id: 'dev', key: 'tag.dev' },
      { id: 'mobile', key: 'tag.mobile' },
      { id: 'restricted', key: 'tag.restricted' }
    ],
    systems: []
  };

  var catalogData = JSON.parse(JSON.stringify(DEFAULT_DATA));

  function syncGlobals() {
    window.POUCHEN_CATEGORIES = catalogData.categories;
    window.POUCHEN_TAGS = catalogData.tags;
    window.POUCHEN_SYSTEMS = catalogData.systems;
    window.POUCHEN_TEAM = catalogData.team || [];
    window.POUCHEN_WEBHOOK_URL = localStorage.getItem(WEBHOOK_STORAGE_KEY) || catalogData.webhookUrl;

    if (window.POUCHEN_CONFIG) {
      window.POUCHEN_CONFIG.teamsWebhookUrl = window.POUCHEN_WEBHOOK_URL;
    }
  }

  function loadData() {
    // 1. Check local admin overrides
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        catalogData = JSON.parse(saved);
        syncGlobals();
        return Promise.resolve(catalogData);
      }
    } catch (e) {
      console.warn('[Data] Failed reading localStorage:', e);
    }

    // 2. Fetch data/systems.json
    return fetch('data/systems.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (json) {
        catalogData = json;
        syncGlobals();
        return catalogData;
      })
      .catch(function (err) {
        console.warn('[Data] Fetch data/systems.json failed, using defaults', err);
        syncGlobals();
        return catalogData;
      });
  }

  function persistData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(catalogData, null, 2));
    } catch (e) {
      console.error('[Data] Error saving to localStorage', e);
    }
    syncGlobals();
    window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
  }

  function resetToDefaults() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(WEBHOOK_STORAGE_KEY);
    } catch (e) {}

    return fetch('data/systems.json')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        catalogData = d;
        syncGlobals();
        window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
        return catalogData;
      });
  }

  // Admin mutation helpers
  function addSystem(sys) {
    if (!sys.id) sys.id = 'sys-' + Date.now();
    catalogData.systems.push(sys);
    persistData();
  }

  function updateSystem(id, newSys) {
    var idx = catalogData.systems.findIndex(function (s) { return s.id === id; });
    if (idx !== -1) {
      catalogData.systems[idx] = Object.assign({}, catalogData.systems[idx], newSys);
      persistData();
      return true;
    }
    return false;
  }

  function deleteSystem(id) {
    catalogData.systems = catalogData.systems.filter(function (s) { return s.id !== id; });
    persistData();
  }

  function addCategory(cat) {
    if (!cat.id) cat.id = 'cat-' + Date.now();
    if (!cat.key) cat.key = 'category.' + cat.id;
    catalogData.categories.push(cat);
    persistData();
  }

  function updateCategory(id, cat) {
    var idx = catalogData.categories.findIndex(function (c) { return c.id === id; });
    if (idx !== -1) {
      catalogData.categories[idx] = Object.assign({}, catalogData.categories[idx], cat);
      persistData();
      return true;
    }
    return false;
  }

  function deleteCategory(id) {
    if (id === 'all') return false;
    catalogData.categories = catalogData.categories.filter(function (c) { return c.id !== id; });
    persistData();
    return true;
  }

  function addTag(tag) {
    if (!tag.id) tag.id = 'tag-' + Date.now();
    if (!tag.key) tag.key = 'tag.' + tag.id;
    catalogData.tags.push(tag);
    persistData();
  }

  function updateTag(id, tag) {
    var idx = catalogData.tags.findIndex(function (t) { return t.id === id; });
    if (idx !== -1) {
      catalogData.tags[idx] = Object.assign({}, catalogData.tags[idx], tag);
      persistData();
      return true;
    }
    return false;
  }

  function deleteTag(id) {
    catalogData.tags = catalogData.tags.filter(function (t) { return t.id !== id; });
    persistData();
  }

  function setWebhookUrl(url) {
    catalogData.webhookUrl = url;
    try {
      localStorage.setItem(WEBHOOK_STORAGE_KEY, url);
    } catch (e) {}
    persistData();
  }

  function getRawData() {
    return catalogData;
  }

  function exportJson() {
    return JSON.stringify(catalogData, null, 2);
  }

  window.POUCHEN_DATA_MANAGER = {
    loadData: loadData,
    persistData: persistData,
    resetToDefaults: resetToDefaults,
    addSystem: addSystem,
    updateSystem: updateSystem,
    deleteSystem: deleteSystem,
    addCategory: addCategory,
    updateCategory: updateCategory,
    deleteCategory: deleteCategory,
    addTag: addTag,
    updateTag: updateTag,
    deleteTag: deleteTag,
    setWebhookUrl: setWebhookUrl,
    getRawData: getRawData,
    exportJson: exportJson
  };

  // Initial sync
  syncGlobals();
})();
