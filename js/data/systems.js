/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Dynamic Data Loader & Persistence Manager
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'pouchen.catalog_data';
  var WEBHOOK_STORAGE_KEY = 'pouchen.admin_webhook';
  var GITLAB_CONFIG_KEY = 'pouchen.gitlab_config';

  var DEFAULT_GITLAB = {
    url: 'https://pcggit.pouchen.com',
    projectId: 'pmait/link_portal',
    token: '',
    branch: 'main'
  };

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
        if (!catalogData.team || catalogData.team.length === 0) {
          return fetch('data/members.json')
            .then(function (r) { return r.json(); })
            .then(function (m) {
              catalogData.team = m.members || [];
              syncGlobals();
              return catalogData;
            })
            .catch(function () {
              syncGlobals();
              return catalogData;
            });
        }
        syncGlobals();
        return Promise.resolve(catalogData);
      }
    } catch (e) {
      console.warn('[Data] Failed reading localStorage:', e);
    }

    // 2. Fetch all split JSON files in parallel
    return Promise.all([
      fetch('data/systems.json'),
      fetch('data/categories.json'),
      fetch('data/tags.json'),
      fetch('data/meta.json')
    ])
      .then(function (responses) {
        return Promise.all(responses.map(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + r.url);
          return r.json();
        }));
      })
      .then(function (jsons) {
        var sysData = jsons[0];
        var catData = jsons[1];
        var tagData = jsons[2];
        var metaData = jsons[3];
        catalogData = {
          version: metaData.version,
          updatedAt: metaData.updatedAt,
          webhookUrl: metaData.webhookUrl,
          contactEmail: metaData.contactEmail,
          categories: catData.categories,
          tags: tagData.tags,
          systems: sysData.systems,
          team: []
        };
        return fetch('data/members.json')
          .then(function (r) { return r.json(); })
          .then(function (m) {
            catalogData.team = m.members || [];
            syncGlobals();
            return catalogData;
          })
          .catch(function () {
            syncGlobals();
            return catalogData;
          });
      })
      .catch(function (err) {
        console.warn('[Data] Fetch split JSON files failed, using defaults', err);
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

    return Promise.all([
      fetch('data/systems.json'),
      fetch('data/categories.json'),
      fetch('data/tags.json'),
      fetch('data/meta.json')
    ])
      .then(function (responses) {
        return Promise.all(responses.map(function (r) { return r.json(); }));
      })
      .then(function (jsons) {
        var sysData = jsons[0];
        var catData = jsons[1];
        var tagData = jsons[2];
        var metaData = jsons[3];
        catalogData = {
          version: metaData.version,
          updatedAt: metaData.updatedAt,
          webhookUrl: metaData.webhookUrl,
          contactEmail: metaData.contactEmail,
          categories: catData.categories,
          tags: tagData.tags,
          systems: sysData.systems,
          team: []
        };
        return fetch('data/members.json')
          .then(function (r) { return r.json(); })
          .then(function (m) { catalogData.team = m.members || []; })
          .catch(function () {});
      })
      .then(function () {
        syncGlobals();
        window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
        return catalogData;
      });
  }

  // Bidirectional Synchronization Helpers
  function syncSystemsForMember(memberId, mainSystemsList) {
    if (!catalogData.systems || !memberId) return;
    var targets = (mainSystemsList || []).map(function (s) { return String(s || '').toLowerCase().trim(); });
    catalogData.systems.forEach(function (sys) {
      var nEn = ((sys.name && sys.name.en) || (typeof sys.name === 'string' ? sys.name : '') || sys.id || '').toLowerCase().trim();
      var sId = (sys.id || '').toLowerCase().trim();
      var isTarget = targets.some(function (t) { return t && (t === nEn || t === sId); });
      if (isTarget) {
        sys.handledBy = memberId;
      } else if (sys.handledBy === memberId) {
        // Was unassigned or removed from this member's main systems
        sys.handledBy = '';
      }
    });
  }

  function syncMemberForSystem(sysId, newHandlerId, sysName) {
    if (!catalogData.team) return;
    var nameToMatch = (sysName || sysId || '').trim();
    if (!nameToMatch) return;
    catalogData.team.forEach(function (m) {
      if (!m.mainSystems) m.mainSystems = [];
      if (newHandlerId && m.id === newHandlerId) {
        var exists = m.mainSystems.some(function (n) { return n.toLowerCase() === nameToMatch.toLowerCase(); });
        if (!exists) m.mainSystems.push(nameToMatch);
      } else {
        // Remove from previous handlers
        m.mainSystems = m.mainSystems.filter(function (n) {
          var nl = n.toLowerCase();
          return nl !== nameToMatch.toLowerCase() && nl !== sysId.toLowerCase();
        });
      }
    });
  }

  // Admin mutation helpers
  function addSystem(sys) {
    if (!sys.id) sys.id = 'sys-' + Date.now();
    catalogData.systems.push(sys);
    if (sys.handledBy) {
      syncMemberForSystem(sys.id, sys.handledBy, sys.name && (sys.name.en || sys.name));
    }
    persistData();
  }

  function updateSystem(id, newSys) {
    var idx = catalogData.systems.findIndex(function (s) { return s.id === id; });
    if (idx !== -1) {
      catalogData.systems[idx] = Object.assign({}, catalogData.systems[idx], newSys);
      if (newSys.handledBy !== undefined) {
        var sObj = catalogData.systems[idx];
        var sName = sObj.name && (sObj.name.en || sObj.name);
        syncMemberForSystem(id, newSys.handledBy, sName);
      }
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

  // Team Member Management
  function addTeamMember(member) {
    if (!catalogData.team) catalogData.team = [];
    if (!member.id) member.id = (member.nickname || 'member').toLowerCase().replace(/[^a-z0-9]/g, '') || ('m-' + Date.now());
    if (!member.avatar) member.avatar = 'assets/icons/avatar.svg';
    catalogData.team.push(member);
    syncSystemsForMember(member.id, member.mainSystems);
    persistData();
  }

  function updateTeamMember(id, member) {
    if (!catalogData.team) catalogData.team = [];
    var idx = catalogData.team.findIndex(function (m) { return m.id === id; });
    if (idx !== -1) {
      catalogData.team[idx] = Object.assign({}, catalogData.team[idx], member);
      syncSystemsForMember(id, member.mainSystems);
      persistData();
      return true;
    }
    return false;
  }

  function deleteTeamMember(id) {
    if (!catalogData.team) return;
    catalogData.team = catalogData.team.filter(function (m) { return m.id !== id; });
    persistData();
  }

  function getGitLabConfig() {
    try {
      var saved = localStorage.getItem(GITLAB_CONFIG_KEY);
      if (saved) return Object.assign({}, DEFAULT_GITLAB, JSON.parse(saved));
    } catch (e) {}
    return Object.assign({}, DEFAULT_GITLAB);
  }

  function setGitLabConfig(cfg) {
    try {
      localStorage.setItem(GITLAB_CONFIG_KEY, JSON.stringify(cfg));
    } catch (e) {}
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

  function exportSystemsOnlyJson() {
    return JSON.stringify({ systems: catalogData.systems }, null, 2);
  }

  function exportCategoriesJson() {
    return JSON.stringify({ categories: catalogData.categories }, null, 2);
  }

  function exportTagsJson() {
    return JSON.stringify({ tags: catalogData.tags }, null, 2);
  }

  function exportMetaJson() {
    return JSON.stringify({
      version: catalogData.version,
      updatedAt: new Date().toISOString().split('T')[0],
      webhookUrl: catalogData.webhookUrl,
      contactEmail: catalogData.contactEmail
    }, null, 2);
  }

  function exportMembersJson() {
    var out = {
      version: catalogData.version || '1.1.0',
      updatedAt: new Date().toISOString().split('T')[0],
      organization: 'B150 ( PMA ) | PCB IT Team',
      members: catalogData.team || []
    };
    return JSON.stringify(out, null, 2);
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
    addTeamMember: addTeamMember,
    updateTeamMember: updateTeamMember,
    deleteTeamMember: deleteTeamMember,
    getGitLabConfig: getGitLabConfig,
    setGitLabConfig: setGitLabConfig,
    setWebhookUrl: setWebhookUrl,
    getRawData: getRawData,
    exportJson: exportJson,
    exportSystemsOnlyJson: exportSystemsOnlyJson,
    exportCategoriesJson: exportCategoriesJson,
    exportTagsJson: exportTagsJson,
    exportMetaJson: exportMetaJson,
    exportMembersJson: exportMembersJson
  };

  // Initial sync
  syncGlobals();
})();
