/**
 * Pouchen Link Portal — Client IndexedDB Persistence, Analytics & Optional Backend Sync
 * 100% safe when offline or when no backend server is running.
 */
(function () {
  'use strict';

  var DB_NAME = 'pouchen_link_portal_db';
  var DB_VERSION = 1;
  var STORE_LOGS = 'activity_logs';
  var STORE_FEEDBACK = 'feedback_outbox';
  var STORE_CATALOG = 'pending_catalog';

  var BACKEND_URL_KEY = 'pouchen.backend_url';
  var BACKEND_KEY_STORAGE = 'pouchen.backend_api_key';
  var FALLBACK_LS_KEY = 'pouchen.sync_mem_fallback';
  var HEALTH_THROTTLE_MS = 30000;
  var POLL_INTERVAL_MS = 60000;

  var dbPromise = null;
  var memFallback = { logs: [], feedbacks: [], catalogs: {} };
  var flushInFlight = null;
  var lastHealthCheckAt = 0;
  var initialized = false;
  var visitLoggedForIp = null;

  var backendStatus = {
    configured: false,
    online: false,
    dbConnected: false,
    autoPushGitLab: false,
    webhookConfigured: { teams: false, telegram: false },
    lastCheckedAt: '',
    lastSyncAt: '',
    lastError: ''
  };

  try {
    var savedFb = localStorage.getItem(FALLBACK_LS_KEY);
    if (savedFb) {
      var parsedFb = JSON.parse(savedFb);
      if (parsedFb && typeof parsedFb === 'object') {
        memFallback.logs = Array.isArray(parsedFb.logs) ? parsedFb.logs : [];
        memFallback.feedbacks = Array.isArray(parsedFb.feedbacks) ? parsedFb.feedbacks : [];
        memFallback.catalogs = (parsedFb.catalogs && typeof parsedFb.catalogs === 'object') ? parsedFb.catalogs : {};
      }
    }
  } catch (e) {}

  function saveMemFallback() {
    try {
      localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(memFallback));
    } catch (e) {}
  }

  function makeId(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function getClientIp() {
    if (window.POUCHEN_DETECTED_IP) return String(window.POUCHEN_DETECTED_IP).trim();
    try {
      var saved = localStorage.getItem('pouchen_client_ip');
      return saved ? saved.trim() : null;
    } catch (e) {
      return null;
    }
  }

  function getCurrentArea() {
    try {
      if (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.getCurrentArea) {
        return window.POUCHEN_DATA_MANAGER.getCurrentArea();
      }
      return (localStorage.getItem('pouchen.current_area') || 'MM').toUpperCase();
    } catch (e) {
      return 'MM';
    }
  }

  function getCurrentAdminActor() {
    try {
      var raw = sessionStorage.getItem('pouchen.admin_user');
      if (raw) {
        var u = JSON.parse(raw);
        if (u && (u.username || u.displayName)) return u.username || u.displayName;
      }
    } catch (e) {}
    return '';
  }

  function getBackendUrl() {
    var raw = '';
    try {
      raw = localStorage.getItem(BACKEND_URL_KEY) || '';
    } catch (e) {}
    if (!raw && window.POUCHEN_CONFIG && window.POUCHEN_CONFIG.backendUrl) {
      raw = window.POUCHEN_CONFIG.backendUrl;
    }
    return String(raw || '').trim().replace(/\/+$/, '');
  }

  function setBackendUrl(url) {
    var clean = String(url || '').trim().replace(/\/+$/, '');
    try {
      if (clean) localStorage.setItem(BACKEND_URL_KEY, clean);
      else localStorage.removeItem(BACKEND_URL_KEY);
    } catch (e) {}
    lastHealthCheckAt = 0;
    return checkBackendHealth({ force: true }).then(function (st) {
      if (st.online) return flushAll();
      return st;
    });
  }

  function getApiKey() {
    try {
      var saved = localStorage.getItem(BACKEND_KEY_STORAGE);
      if (saved) return saved.trim();
    } catch (e) {}
    return (window.POUCHEN_CONFIG && window.POUCHEN_CONFIG.backendApiKey) ? String(window.POUCHEN_CONFIG.backendApiKey).trim() : '';
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      if (!window.indexedDB) {
        resolve(null);
        return;
      }
      try {
        var req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (evt) {
          var db = evt.target.result;
          if (!db.objectStoreNames.contains(STORE_LOGS)) {
            var logStore = db.createObjectStore(STORE_LOGS, { keyPath: 'id' });
            logStore.createIndex('synced', 'synced', { unique: false });
            logStore.createIndex('timestamp', 'timestamp', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_FEEDBACK)) {
            var fbStore = db.createObjectStore(STORE_FEEDBACK, { keyPath: 'id' });
            fbStore.createIndex('synced', 'synced', { unique: false });
            fbStore.createIndex('timestamp', 'timestamp', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_CATALOG)) {
            db.createObjectStore(STORE_CATALOG, { keyPath: 'area' });
          }
        };
        req.onsuccess = function (evt) {
          resolve(evt.target.result);
        };
        req.onerror = function () {
          resolve(null);
        };
      } catch (e) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function idbPut(storeName, record) {
    return openDb().then(function (db) {
      if (!db) {
        if (storeName === STORE_LOGS) {
          var lIdx = memFallback.logs.findIndex(function (x) { return x.id === record.id; });
          if (lIdx >= 0) memFallback.logs[lIdx] = record; else memFallback.logs.push(record);
        } else if (storeName === STORE_FEEDBACK) {
          var fIdx = memFallback.feedbacks.findIndex(function (x) { return x.id === record.id; });
          if (fIdx >= 0) memFallback.feedbacks[fIdx] = record; else memFallback.feedbacks.push(record);
        } else if (storeName === STORE_CATALOG) {
          memFallback.catalogs[record.area] = record;
        }
        saveMemFallback();
        return record;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).put(record);
          tx.oncomplete = function () { resolve(record); };
          tx.onerror = function () { resolve(record); };
        } catch (e) {
          resolve(record);
        }
      });
    });
  }

  function idbDelete(storeName, key) {
    return openDb().then(function (db) {
      if (!db) {
        if (storeName === STORE_LOGS) memFallback.logs = memFallback.logs.filter(function (x) { return x.id !== key; });
        else if (storeName === STORE_FEEDBACK) memFallback.feedbacks = memFallback.feedbacks.filter(function (x) { return x.id !== key; });
        else if (storeName === STORE_CATALOG) delete memFallback.catalogs[key];
        saveMemFallback();
        return;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).delete(key);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (e) {
          resolve();
        }
      });
    });
  }

  function idbGetAll(storeName) {
    return openDb().then(function (db) {
      if (!db) {
        if (storeName === STORE_LOGS) return memFallback.logs.slice();
        if (storeName === STORE_FEEDBACK) return memFallback.feedbacks.slice();
        if (storeName === STORE_CATALOG) return Object.keys(memFallback.catalogs).map(function (k) { return memFallback.catalogs[k]; });
        return [];
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(storeName, 'readonly');
          var req = tx.objectStore(storeName).getAll();
          req.onsuccess = function () { resolve(req.result || []); };
          req.onerror = function () { resolve([]); };
        } catch (e) {
          resolve([]);
        }
      });
    });
  }

  function idbGet(storeName, key) {
    return openDb().then(function (db) {
      if (!db) {
        if (storeName === STORE_FEEDBACK) return memFallback.feedbacks.find(function (x) { return x.id === key; }) || null;
        if (storeName === STORE_CATALOG) return memFallback.catalogs[key] || null;
        return null;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(storeName, 'readonly');
          var req = tx.objectStore(storeName).get(key);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        } catch (e) {
          resolve(null);
        }
      });
    });
  }

  function emitStatus() {
    try {
      window.dispatchEvent(new CustomEvent('pouchen:backendstatus', { detail: Object.assign({}, backendStatus) }));
    } catch (e) {}
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var controller = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error('Timeout'));
      }, timeoutMs || 3500);

      var opts = Object.assign({}, options || {});
      if (controller) opts.signal = controller.signal;
      var apiKey = getApiKey();
      if (apiKey) {
        opts.headers = Object.assign({}, opts.headers || {}, { 'X-Api-Key': apiKey });
      }

      fetch(url, opts)
        .then(function (res) {
          clearTimeout(timer);
          resolve(res);
        })
        .catch(function (err) {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  function checkBackendHealth(options) {
    options = options || {};
    var url = getBackendUrl();
    backendStatus.configured = Boolean(url);
    if (!url) {
      backendStatus.online = false;
      backendStatus.dbConnected = false;
      backendStatus.lastError = '';
      emitStatus();
      return Promise.resolve(Object.assign({}, backendStatus));
    }

    var now = Date.now();
    if (!options.force && (now - lastHealthCheckAt) < HEALTH_THROTTLE_MS) {
      return Promise.resolve(Object.assign({}, backendStatus));
    }
    lastHealthCheckAt = now;

    return fetchWithTimeout(url + '/api/health?_ts=' + now, { method: 'GET', cache: 'no-store' }, 2500)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        backendStatus.online = true;
        backendStatus.dbConnected = Boolean(data && data.dbConnected);
        backendStatus.autoPushGitLab = Boolean(data && data.autoPushGitLab);
        backendStatus.webhookConfigured = (data && data.webhookConfigured) || { teams: false, telegram: false };
        backendStatus.lastCheckedAt = new Date().toISOString();
        backendStatus.lastError = '';
        emitStatus();
        return Object.assign({}, backendStatus);
      })
      .catch(function (err) {
        backendStatus.online = false;
        backendStatus.dbConnected = false;
        backendStatus.lastCheckedAt = new Date().toISOString();
        backendStatus.lastError = (err && err.message) || 'Offline';
        emitStatus();
        return Object.assign({}, backendStatus);
      });
  }

  function buildBaseEvent(eventType, extra) {
    return Object.assign({
      id: makeId('log'),
      eventType: eventType,
      area: getCurrentArea(),
      clientIp: getClientIp(),
      timestamp: new Date().toISOString(),
      pageUrl: window.location.href,
      userAgent: navigator.userAgent || '',
      actor: '',
      synced: 0
    }, extra || {});
  }

  function queueAndFlushLog(rec) {
    return idbPut(STORE_LOGS, rec).then(function () {
      if (getBackendUrl()) {
        flushAll();
      }
      return rec;
    });
  }

  function logSystemClick(sys, viewMode) {
    sys = sys || {};
    var sysName = (sys.name && sys.name.en) || (typeof sys.name === 'string' ? sys.name : '') || sys.id || '';
    var rec = buildBaseEvent('system_click', {
      systemId: sys.id || sysName || 'unknown',
      systemName: sysName,
      action: 'click',
      entityType: 'system',
      entityId: sys.id || '',
      payload: {
        systemId: sys.id || '',
        systemName: sysName,
        systemUrl: sys.url || '',
        category: sys.category || '',
        viewMode: viewMode || 'grid'
      }
    });
    return queueAndFlushLog(rec);
  }

  function logAdminLogin(username, ok, reason, userObj) {
    var rec = buildBaseEvent('admin_login', {
      actor: String(username || '').trim() || 'unknown',
      action: ok ? 'login_success' : 'login_failed',
      entityType: 'auth',
      entityId: String(username || '').trim(),
      payload: {
        username: String(username || '').trim(),
        ok: Boolean(ok),
        reason: reason || (ok ? 'ok' : 'failed'),
        displayName: userObj && userObj.displayName ? userObj.displayName : '',
        role: userObj && userObj.role ? userObj.role : ''
      }
    });
    return queueAndFlushLog(rec);
  }

  function logAdminAction(action, entityType, entityId, details, actorOverride) {
    var rec = buildBaseEvent('admin_action', {
      actor: actorOverride || getCurrentAdminActor() || 'admin',
      action: String(action || 'unknown'),
      entityType: String(entityType || 'catalog'),
      entityId: entityId ? String(entityId) : '',
      payload: details || {}
    });
    return queueAndFlushLog(rec);
  }

  function logClientVisit(ip) {
    var detected = ip || getClientIp();
    var visitKey = (detected || 'unknown') + '@' + getCurrentArea();
    if (visitLoggedForIp === visitKey) return Promise.resolve();
    visitLoggedForIp = visitKey;
    var rec = buildBaseEvent('client_visit', {
      clientIp: detected,
      action: 'visit',
      entityType: 'portal',
      entityId: getCurrentArea(),
      payload: {
        area: getCurrentArea(),
        detectedIp: detected
      }
    });
    return queueAndFlushLog(rec);
  }

  function saveFeedback(submission) {
    var rec = Object.assign({
      id: makeId('fb'),
      kind: 'feedback',
      area: getCurrentArea(),
      clientIp: getClientIp(),
      timestamp: new Date().toISOString(),
      pageUrl: window.location.href,
      userAgent: navigator.userAgent || '',
      needsWebhookDelivery: true,
      deliveryStatus: 'pending',
      deliveryChannels: [],
      synced: 0
    }, submission || {});

    var logRec = buildBaseEvent(rec.kind === 'proposal' ? 'proposal_submit' : 'feedback_submit', {
      id: 'fblog-' + rec.id,
      actor: (rec.payload && rec.payload.contact) || 'anonymous',
      systemId: (rec.payload && rec.payload.system) || null,
      systemName: (rec.payload && (rec.payload.system || rec.payload.name)) || null,
      action: 'submitted',
      entityType: rec.kind,
      entityId: rec.id,
      payload: rec.payload || {}
    });

    return Promise.all([
      idbPut(STORE_FEEDBACK, rec),
      idbPut(STORE_LOGS, logRec)
    ]).then(function () {
      return rec;
    });
  }

  function deliverFeedbackViaBackend(submission) {
    return saveFeedback(submission).then(function (rec) {
      var url = getBackendUrl();
      if (!url) {
        return { handledByBackend: false, record: rec };
      }

      return fetchWithTimeout(url + '/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rec)
      }, 4500)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          rec.synced = 1;
          rec.needsWebhookDelivery = false;
          rec.deliveryStatus = data.deliveryStatus || (data.ok ? 'delivered_backend' : 'stored_backend');
          rec.deliveryChannels = Array.isArray(data.channels) ? data.channels : [];
          backendStatus.online = true;
          backendStatus.dbConnected = Boolean(data.storedInDb);
          backendStatus.lastSyncAt = new Date().toISOString();
          emitStatus();

          return idbPut(STORE_FEEDBACK, rec).then(function () {
            return {
              handledByBackend: true,
              ok: Boolean(data.ok),
              channels: rec.deliveryChannels,
              storedInDb: Boolean(data.storedInDb),
              record: rec
            };
          });
        })
        .catch(function () {
          backendStatus.online = false;
          emitStatus();
          return { handledByBackend: false, record: rec };
        });
    });
  }

  function markFeedbackDeliveryState(id, channels, status, stillNeedsWebhook) {
    return idbGet(STORE_FEEDBACK, id).then(function (rec) {
      if (!rec) return null;
      rec.deliveryChannels = Array.isArray(channels) ? channels : (rec.deliveryChannels || []);
      rec.deliveryStatus = status || rec.deliveryStatus;
      if (stillNeedsWebhook !== undefined) {
        rec.needsWebhookDelivery = Boolean(stillNeedsWebhook);
      }
      return idbPut(STORE_FEEDBACK, rec);
    });
  }

  function savePendingCatalog(area, snapshotData) {
    var a = String(area || getCurrentArea()).toUpperCase();
    var rec = Object.assign({
      id: a + '-' + Date.now().toString(36),
      area: a,
      clientIp: getClientIp(),
      actor: getCurrentAdminActor() || 'admin',
      updatedAt: new Date().toISOString(),
      synced: 0
    }, snapshotData || {});
    return idbPut(STORE_CATALOG, rec).then(function () {
      if (getBackendUrl()) flushAll();
      return rec;
    });
  }

  function clearPendingCatalog(area) {
    var a = String(area || getCurrentArea()).toUpperCase();
    return idbDelete(STORE_CATALOG, a);
  }

  function trimSyncedLogs() {
    return idbGetAll(STORE_LOGS).then(function (all) {
      var syncedList = all.filter(function (x) { return x.synced === 1; });
      if (syncedList.length <= 200) return;
      syncedList.sort(function (a, b) {
        return String(a.timestamp || '').localeCompare(String(b.timestamp || ''));
      });
      var toDelete = syncedList.slice(0, syncedList.length - 200);
      return Promise.all(toDelete.map(function (item) { return idbDelete(STORE_LOGS, item.id); }));
    });
  }

  function flushAll(options) {
    options = options || {};
    var url = getBackendUrl();
    if (!url) return Promise.resolve({ skipped: true, reason: 'no_backend_url' });
    if (flushInFlight) return flushInFlight;

    flushInFlight = Promise.all([
      idbGetAll(STORE_LOGS),
      idbGetAll(STORE_FEEDBACK),
      idbGetAll(STORE_CATALOG)
    ]).then(function (res) {
      var logs = res[0].filter(function (x) { return x.synced !== 1; });
      var feedbacks = res[1].filter(function (x) { return x.synced !== 1; });
      var pendingCatalogs = res[2].filter(function (x) { return x.synced !== 1 && Array.isArray(x.files) && x.files.length > 0; });

      if (logs.length === 0 && feedbacks.length === 0 && pendingCatalogs.length === 0) {
        if (options.forceHealth) return checkBackendHealth({ force: true });
        return { ok: true, empty: true };
      }

      return fetchWithTimeout(url + '/api/sync/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logs: logs,
          feedbacks: feedbacks,
          pendingCatalogs: pendingCatalogs
        })
      }, 8000)
        .then(function (resp) {
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          return resp.json();
        })
        .then(function (data) {
          backendStatus.online = true;
          backendStatus.dbConnected = Boolean(data && data.dbConnected);
          backendStatus.lastSyncAt = new Date().toISOString();
          backendStatus.lastError = '';

          var updates = [];
          logs.forEach(function (l) {
            l.synced = 1;
            updates.push(idbPut(STORE_LOGS, l));
          });
          feedbacks.forEach(function (fb) {
            fb.synced = 1;
            fb.needsWebhookDelivery = false;
            updates.push(idbPut(STORE_FEEDBACK, fb));
          });

          var syncedCatResults = Array.isArray(data.syncedCatalogs) ? data.syncedCatalogs : [];
          pendingCatalogs.forEach(function (cat) {
            var match = syncedCatResults.find(function (r) { return r.id === cat.id || r.area === cat.area; });
            if (match && match.pushedToGitLab) {
              updates.push(idbDelete(STORE_CATALOG, cat.area));
              try {
                window.dispatchEvent(new CustomEvent('pouchen:backendpushed', {
                  detail: { area: cat.area, commitId: match.commitId }
                }));
              } catch (e) {}
            } else {
              cat.synced = 1;
              updates.push(idbPut(STORE_CATALOG, cat));
            }
          });

          return Promise.all(updates).then(function () {
            return trimSyncedLogs();
          }).then(function () {
            emitStatus();
            return data;
          });
        })
        .catch(function (err) {
          backendStatus.online = false;
          backendStatus.lastError = (err && err.message) || 'Offline';
          emitStatus();
          return { ok: false, error: backendStatus.lastError };
        });
    }).finally(function () {
      flushInFlight = null;
    });

    return flushInFlight;
  }

  function getStats() {
    return Promise.all([
      idbGetAll(STORE_LOGS),
      idbGetAll(STORE_FEEDBACK),
      idbGetAll(STORE_CATALOG)
    ]).then(function (res) {
      return {
        backendUrl: getBackendUrl(),
        status: Object.assign({}, backendStatus),
        pendingLogs: res[0].filter(function (x) { return x.synced !== 1; }).length,
        totalLogsCached: res[0].length,
        pendingFeedbacks: res[1].filter(function (x) { return x.synced !== 1; }).length,
        pendingCatalogs: res[2].filter(function (x) { return x.synced !== 1; }).length
      };
    });
  }

  function init() {
    if (initialized) return;
    initialized = true;
    openDb();

    setTimeout(function () {
      logClientVisit();
      if (getBackendUrl()) {
        checkBackendHealth({ force: true }).then(function (st) {
          if (st.online) flushAll();
        });
      }
    }, 800);

    window.addEventListener('pouchen:ipdetected', function (e) {
      var ip = e && e.detail ? e.detail.ip : null;
      if (ip) logClientVisit(ip);
    });

    window.addEventListener('online', function () {
      if (getBackendUrl()) {
        checkBackendHealth({ force: true }).then(function (st) {
          if (st.online) flushAll();
        });
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && getBackendUrl()) {
        checkBackendHealth().then(function (st) {
          if (st.online) flushAll();
        });
      }
    });

    setInterval(function () {
      if (document.visibilityState === 'visible' && getBackendUrl()) {
        checkBackendHealth().then(function (st) {
          if (st.online) flushAll();
        });
      }
    }, POLL_INTERVAL_MS);
  }

  window.POUCHEN_SYNC = {
    init: init,
    getBackendUrl: getBackendUrl,
    setBackendUrl: setBackendUrl,
    checkBackendHealth: checkBackendHealth,
    getStatus: function () { return Object.assign({}, backendStatus); },
    getStats: getStats,
    flushAll: flushAll,
    logSystemClick: logSystemClick,
    logAdminLogin: logAdminLogin,
    logAdminAction: logAdminAction,
    logClientVisit: logClientVisit,
    saveFeedback: saveFeedback,
    deliverFeedbackViaBackend: deliverFeedbackViaBackend,
    markFeedbackDeliveryState: markFeedbackDeliveryState,
    savePendingCatalog: savePendingCatalog,
    clearPendingCatalog: clearPendingCatalog
  };
})();
