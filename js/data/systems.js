/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Dynamic Multi-Area Data Loader & Persistence Manager
 */

(function () {
  'use strict';

  var WEBHOOK_STORAGE_KEY = 'pouchen.admin_webhook';
  var AREA_STORAGE_KEY = 'pouchen.current_area';
  var CUSTOM_AREAS_STORAGE_KEY = 'pouchen.custom_areas';
  var FLAGS_STATE_KEY = 'pouchen.flags_state';
  var META_STATE_KEY = 'pouchen.meta_state';

  // Immediately clear any legacy client-side secret/auth keys from browser storage
  (function purgeLegacyClientSecrets() {
    var legacyKeys = [
      'pouchen.gitlab_config',
      'pouchen.gitlab_profiles',
      'pouchen.admin_users',
      'pouchen.admin_auth',
      'pouchen.admin_user'
    ];
    for (var i = 0; i < legacyKeys.length; i++) {
      try { localStorage.removeItem(legacyKeys[i]); } catch (e) {}
      try { sessionStorage.removeItem(legacyKeys[i]); } catch (e) {}
    }
  })();

  // Admin push target is locked to this GitHub repository (see js/github.js).
  var DEFAULT_GITLAB = {
    url: 'https://github.com',
    projectId: 'vibecode-ting/pma_link_portal',
    branch: 'main'
  };

  var DEFAULT_AREAS = {
    MM: {
      id: 'MM',
      name: 'Myanmar',
      title: 'Pouchen Myanmar Adidas',
      org: 'Pouchen Myanmar Adidas · MM-IT PCB Team',
      flag: 'assets/flags/mm.svg',
      filePrefix: 'mm',
      ipPrefix: '172.23.',
      subtitle: '172.23.x.x · PMA',
      ipPattern: /^172\.23\./,
      isDefault: true
    },
    TW: {
      id: 'TW',
      name: 'Taiwan',
      title: 'Pouchen Taiwan',
      org: 'Pouchen Taiwan · TW-IT Team',
      flag: 'assets/flags/tw.svg',
      filePrefix: 'tw',
      ipPrefix: '172.17.',
      subtitle: '172.17.x.x · Pouchen Taiwan',
      ipPattern: /^172\.17\./,
      isDefault: true
    },
    VN: {
      id: 'VN',
      name: 'Vietnam',
      title: 'Pouchen Vietnam',
      org: 'Pouchen Vietnam · VN-IT Team',
      flag: 'assets/flags/vn.svg',
      filePrefix: 'vn',
      ipPrefix: '172.22.',
      subtitle: '172.22.x.x · Pouchen Vietnam',
      ipPattern: /^172\.22\./,
      isDefault: true
    }
  };

  var AREAS = {};
  var customAreasState = {
    serverAreas: [],
    areas: [],
    deletedFiles: [],
    dirty: false
  };
  var flagsState = {
    uploads: {}
  };
  var metaState = {
    serverVersion: 'Beta - 0.1.0',
    serverUpdatedAt: '',
    serverUpdatedIp: '',
    serverLogs: [],
    version: 'Beta - 0.1.0',
    updatedAt: '',
    updatedIp: '',
    logs: [],
    manualVersionOverride: false,
    dirty: false,
    _pushedAt: ''
  };

  function normalizeMetaLogs(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (entry) {
      return entry && typeof entry === 'object';
    }).map(function (entry) {
      return {
        date: String(entry.date || '').trim(),
        version: String(entry.version || '').trim(),
        adjusted: String(entry.adjusted || '').trim(),
        ip: String(entry.ip || '').trim() || 'Not detected'
      };
    });
  }

  function saveMetaLocalState() {
    try {
      localStorage.setItem(META_STATE_KEY, JSON.stringify({
        serverVersion: metaState.serverVersion || 'Beta - 0.1.0',
        serverUpdatedAt: metaState.serverUpdatedAt || '',
        serverUpdatedIp: metaState.serverUpdatedIp || '',
        serverLogs: metaState.serverLogs || [],
        version: metaState.version || 'Beta - 0.1.0',
        updatedAt: metaState.updatedAt || '',
        updatedIp: metaState.updatedIp || '',
        logs: metaState.logs || [],
        manualVersionOverride: Boolean(metaState.manualVersionOverride),
        dirty: Boolean(metaState.dirty),
        _pushedAt: metaState._pushedAt || ''
      }));
    } catch (e) {}
  }

  function loadMetaLocalState() {
    try {
      var raw = localStorage.getItem(META_STATE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      metaState.serverVersion = String(parsed.serverVersion || 'Beta - 0.1.0').trim() || 'Beta - 0.1.0';
      metaState.serverUpdatedAt = String(parsed.serverUpdatedAt || '').trim();
      metaState.serverUpdatedIp = String(parsed.serverUpdatedIp || '').trim();
      metaState.serverLogs = normalizeMetaLogs(parsed.serverLogs);
      metaState.version = String(parsed.version || metaState.serverVersion || 'Beta - 0.1.0').trim() || 'Beta - 0.1.0';
      metaState.updatedAt = String(parsed.updatedAt || '').trim();
      metaState.updatedIp = String(parsed.updatedIp || '').trim();
      metaState.logs = normalizeMetaLogs(parsed.logs);
      metaState.manualVersionOverride = Boolean(parsed.manualVersionOverride);
      metaState.dirty = Boolean(parsed.dirty);
      metaState._pushedAt = String(parsed._pushedAt || '').trim();
    } catch (e) {}
  }

  function syncMetaFromServer(metaData) {
    if (!metaData || typeof metaData !== 'object') return;
    var sVer = String(metaData.version || 'Beta - 0.1.0').trim() || 'Beta - 0.1.0';
    var sTs = String(metaData.updatedAt || '').trim();
    var sIp = String(metaData.updatedIp || '').trim();
    var sLogs = normalizeMetaLogs(metaData.logs);

    metaState.serverVersion = sVer;
    metaState.serverUpdatedAt = sTs;
    metaState.serverUpdatedIp = sIp;
    metaState.serverLogs = cloneJson(sLogs);

    if (!metaState.dirty || (metaState._pushedAt && sTs && sTs >= metaState._pushedAt)) {
      metaState.version = sVer;
      metaState.updatedAt = sTs;
      metaState.updatedIp = sIp;
      metaState.logs = cloneJson(sLogs);
      metaState.manualVersionOverride = false;
      metaState.dirty = false;
    }
    saveMetaLocalState();
  }

  loadMetaLocalState();

  function escapeRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalizeIpPrefix(raw) {
    var s = String(raw || '').trim().replace(/x/gi, '').replace(/\*/g, '').replace(/\.+$/, '');
    if (!s) return '';
    if (!/^\d{1,3}(?:\.\d{1,3}){0,2}$/.test(s)) return '';
    return s + '.';
  }

  function buildIpPattern(ipPrefix) {
    var clean = normalizeIpPrefix(ipPrefix);
    if (!clean) return null;
    try {
      return new RegExp('^' + escapeRegExp(clean));
    } catch (e) {
      return null;
    }
  }

  function encodeSvgToBase64(svgText) {
    var bytes = new TextEncoder().encode(String(svgText || ''));
    var bin = '';
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function generateRegionFlagSvg(code, accentColor) {
    var c = String(code || 'XX').toUpperCase().slice(0, 6);
    var bg = /^#[0-9a-f]{3,6}$/i.test(String(accentColor || '').trim()) ? String(accentColor).trim() : '#0b6bcb';
    var fontSize = c.length <= 2 ? 15 : (c.length === 3 ? 12 : 9.5);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 28" width="42" height="28">\n' +
      '  <rect width="42" height="28" rx="4" fill="' + bg + '"/>\n' +
      '  <rect x="0.75" y="0.75" width="40.5" height="26.5" rx="3.25" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="1.5"/>\n' +
      '  <text x="21" y="14.5" fill="#ffffff" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="' + fontSize + '" font-weight="800" text-anchor="middle" dominant-baseline="central" letter-spacing="0.5">' + c + '</text>\n' +
      '</svg>\n';
  }

  function resolveFlagSrc(flagPath) {
    if (!flagPath || typeof flagPath !== 'string') return '';
    var clean = flagPath.trim();
    if (clean.indexOf('assets/flags/') === 0) {
      var fname = clean.slice('assets/flags/'.length);
      if (flagsState.uploads && flagsState.uploads[fname] && flagsState.uploads[fname].dataUrl) {
        return flagsState.uploads[fname].dataUrl;
      }
    }
    return clean;
  }

  function normalizeCustomAreaRecord(rec) {
    if (!rec || typeof rec !== 'object') return null;
    var code = String(rec.id || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!code || DEFAULT_AREAS[code]) return null;
    var prefix = String(rec.filePrefix || code).toLowerCase().replace(/[^a-z0-9]/g, '') || code.toLowerCase();
    var name = String(rec.name || code).trim() || code;
    var title = String(rec.title || ('Pouchen ' + name)).trim() || ('Pouchen ' + name);
    var org = String(rec.org || (title + ' · ' + code + '-IT Team')).trim() || (title + ' · ' + code + '-IT Team');
    var ipPrefix = normalizeIpPrefix(rec.ipPrefix || '');
    var flag = String(rec.flag || ('assets/flags/' + prefix + '.svg')).trim();
    var subtitle = String(rec.subtitle || ((ipPrefix ? (ipPrefix + 'x.x · ') : '') + title)).trim();
    return {
      id: code,
      name: name,
      title: title,
      org: org,
      flag: flag,
      filePrefix: prefix,
      ipPrefix: ipPrefix,
      subtitle: subtitle,
      flagColor: rec.flagColor || '#0b6bcb',
      ipPattern: buildIpPattern(ipPrefix),
      isDefault: false,
      isCustom: true
    };
  }

  function serializeCustomAreaRecord(rec) {
    return {
      id: rec.id,
      name: rec.name,
      title: rec.title,
      org: rec.org,
      flag: rec.flag,
      filePrefix: rec.filePrefix,
      ipPrefix: rec.ipPrefix || '',
      flagColor: rec.flagColor || '#0b6bcb'
    };
  }

  function rebuildAreasRegistry(emitEvent) {
    Object.keys(AREAS).forEach(function (k) { delete AREAS[k]; });
    Object.keys(DEFAULT_AREAS).forEach(function (k) {
      AREAS[k] = Object.assign({}, DEFAULT_AREAS[k]);
    });
    (customAreasState.areas || []).forEach(function (raw) {
      var norm = normalizeCustomAreaRecord(raw);
      if (norm && !AREAS[norm.id]) {
        AREAS[norm.id] = norm;
      }
    });
    window.POUCHEN_AREAS = AREAS;
    if (emitEvent && typeof window !== 'undefined' && window.dispatchEvent) {
      try {
        window.dispatchEvent(new CustomEvent('pouchen:areaschange', { detail: getAvailableAreas() }));
      } catch (e) {}
    }
  }

  function loadCustomAreasLocalState() {
    try {
      var raw = localStorage.getItem(CUSTOM_AREAS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.serverAreas)) {
            customAreasState.serverAreas = parsed.serverAreas.map(normalizeCustomAreaRecord).filter(Boolean).map(serializeCustomAreaRecord);
          }
          if (Array.isArray(parsed.areas)) {
            customAreasState.areas = parsed.areas.map(normalizeCustomAreaRecord).filter(Boolean).map(serializeCustomAreaRecord);
          }
          if (Array.isArray(parsed.deletedFiles)) {
            customAreasState.deletedFiles = parsed.deletedFiles.filter(Boolean);
          }
          customAreasState.dirty = Boolean(parsed.dirty);
        }
      }
    } catch (e) {}
    try {
      var rawFlags = localStorage.getItem(FLAGS_STATE_KEY);
      if (rawFlags) {
        var parsedFlags = JSON.parse(rawFlags);
        if (parsedFlags && parsedFlags.uploads && typeof parsedFlags.uploads === 'object') {
          flagsState.uploads = parsedFlags.uploads;
        }
      }
    } catch (e) {}
    rebuildAreasRegistry(false);
  }

  function saveCustomAreasLocalState() {
    try {
      localStorage.setItem(CUSTOM_AREAS_STORAGE_KEY, JSON.stringify({
        serverAreas: customAreasState.serverAreas || [],
        areas: customAreasState.areas || [],
        deletedFiles: customAreasState.deletedFiles || [],
        dirty: Boolean(customAreasState.dirty)
      }));
    } catch (e) {}
    try {
      localStorage.setItem(FLAGS_STATE_KEY, JSON.stringify({
        uploads: flagsState.uploads || {}
      }));
    } catch (e) {}
  }

  function syncCustomAreasFromMeta(metaData) {
    if (!metaData || typeof metaData !== 'object') return;
    syncMetaFromServer(metaData);
    var serverList = Array.isArray(metaData.areas)
      ? metaData.areas.map(normalizeCustomAreaRecord).filter(Boolean).map(serializeCustomAreaRecord)
      : [];
    customAreasState.serverAreas = serverList;
    if (!customAreasState.dirty) {
      customAreasState.areas = cloneJson(serverList);
      customAreasState.deletedFiles = [];
      saveCustomAreasLocalState();
      rebuildAreasRegistry(true);
    } else {
      saveCustomAreasLocalState();
    }
  }

  loadCustomAreasLocalState();

  var currentArea = 'MM';
  window.POUCHEN_AREAS = AREAS;
  window.POUCHEN_CURRENT_AREA = currentArea;
  window.POUCHEN_DETECTED_IP = null;

  function fetchNoCache(url) {
    var sep = url.indexOf('?') === -1 ? '?' : '&';
    return fetch(url + sep + '_ts=' + Date.now(), { cache: 'no-store' });
  }

  function getStorageKey(area) {
    return 'pouchen.catalog_data.' + (area || currentArea).toLowerCase();
  }

  // In-memory fallback default catalog
  var DEFAULT_DATA = {
    version: 'Beta - 0.1.0',
    webhookUrl: 'https://default9417e3e0b05943b8938901df136425.6e.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/11/workflows/619045db728b4571bd5f01843af356f7/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=SbOATT_cfAplMfuWaZbGBKJskFEzuXz56XQqIuX_5d8',
    contactEmail: 'mpc.erp@pouchen.com.mm',
    categories: [
      { id: 'all', key: 'category.all', label: { en: 'All', my: 'အားလုံး', 'zh-TW': '全部' } },
      { id: 'production', key: 'category.production', label: { en: 'PRODUCTION', my: 'PRODUCTION', 'zh-TW': 'PRODUCTION' } },
      { id: 'uat-test', key: 'category.uat-test', label: { en: 'UAT-TEST', my: 'UAT-TEST', 'zh-TW': 'UAT-TEST' } }
    ],
    tags: [
      { id: 'mes', key: 'tag.mes', label: { en: 'MES', my: 'MES', 'zh-TW': 'MES' } },
      { id: 'mps', key: 'tag.mps', label: { en: 'MPS', my: 'MPS', 'zh-TW': 'MPS' } },
      { id: 'prd', key: 'tag.prd', label: { en: 'PRD', my: 'PRD', 'zh-TW': 'PRD' } },
      { id: 'qas', key: 'tag.qas', label: { en: 'QAS', my: 'QAS', 'zh-TW': 'QAS' } }
    ],
    systems: [],
    team: []
  };

  var catalogData = JSON.parse(JSON.stringify(DEFAULT_DATA));
  window.POUCHEN_DATA_LOADED = false;

  function getAreaFilePaths(area) {
    var a = (area || currentArea).toUpperCase();
    var meta = AREAS[a] || AREAS.MM;
    var prefix = meta.filePrefix || 'mm';
    return {
      area: a,
      systems: 'data/' + prefix + 'systems.json',
      categories: 'data/' + prefix + 'categories.json',
      tags: 'data/' + prefix + 'tags.json',
      members: 'data/' + prefix + 'members.json',
      meta: 'data/meta.json'
    };
  }

  function formatUpdatedAt(isoStr) {
    if (!isoStr) return '';
    try {
      var d = new Date(isoStr);
      if (isNaN(d.getTime())) return String(isoStr);
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    } catch (e) {
      return String(isoStr);
    }
  }

  function toValidSerial(val, fallback) {
    if (val === null || val === undefined || val === '') return fallback;
    var n = Number(val);
    return isFinite(n) ? n : fallback;
  }

  function normalizeSerialList(list, keepAllFirst) {
    var arr = Array.isArray(list) ? list.slice() : [];
    var indexed = arr.map(function (item, idx) {
      var copy = Object.assign({}, item);
      if (keepAllFirst && copy.id === 'all') {
        copy.serial = 0;
      } else {
        copy.serial = toValidSerial(copy.serial, idx + (keepAllFirst ? 0 : 1));
      }
      return { item: copy, idx: idx };
    });
    indexed.sort(function (a, b) {
      if (keepAllFirst) {
        if (a.item.id === 'all' && b.item.id !== 'all') return -1;
        if (b.item.id === 'all' && a.item.id !== 'all') return 1;
      }
      var diff = Number(a.item.serial) - Number(b.item.serial);
      return diff !== 0 ? diff : (a.idx - b.idx);
    });
    return indexed.map(function (entry) { return entry.item; });
  }

  function syncGlobals() {
    window.POUCHEN_CURRENT_AREA = currentArea;
    window.POUCHEN_CATEGORIES = catalogData.categories || [];
    window.POUCHEN_TAGS = catalogData.tags || [];
    window.POUCHEN_SYSTEMS = catalogData.systems || [];
    window.POUCHEN_TEAM = catalogData.team || [];
    var cfg = window.POUCHEN_CONFIG || {};
    window.POUCHEN_WEBHOOK_URL = localStorage.getItem(WEBHOOK_STORAGE_KEY) || cfg.teamsWebhookUrl || catalogData.webhookUrl || '';
    var resolvedVer = metaState.version || catalogData.version || 'Beta - 0.1.0';
    var resolvedTs = metaState.updatedAt || catalogData.updatedAt || '';
    var resolvedIp = metaState.updatedIp || '';
    window.POUCHEN_META = {
      version: resolvedVer,
      updatedAt: resolvedTs,
      updatedIp: resolvedIp,
      logs: cloneJson(metaState.logs || []),
      manualVersionOverride: Boolean(metaState.manualVersionOverride),
      webhookUrl: window.POUCHEN_WEBHOOK_URL,
      contactEmail: cfg.contactEmail || catalogData.contactEmail || ''
    };

    if (window.POUCHEN_CONFIG) {
      if (!window.POUCHEN_CONFIG.teamsWebhookUrl) {
        window.POUCHEN_CONFIG.teamsWebhookUrl = window.POUCHEN_WEBHOOK_URL;
      }
      if (!window.POUCHEN_CONFIG.contactEmail && catalogData.contactEmail) {
        window.POUCHEN_CONFIG.contactEmail = catalogData.contactEmail;
      }
    }

    if (typeof document !== 'undefined') {
      var ver = resolvedVer;
      var displayVer = /^\d/.test(ver) ? ('v' + ver) : ver;
      var formattedTs = formatUpdatedAt(resolvedTs);
      var oneLineTip = 'Released Version: ' + displayVer + (formattedTs ? ' · Last Updated: ' + formattedTs : '');
      var fv = document.getElementById('footerVersion');
      var av = document.getElementById('aboutVersionBadge');
      var avVal = document.getElementById('aboutVersionValue');
      if (fv) {
        fv.textContent = 'ver:' + ver;
        fv.title = oneLineTip;
      }
      if (avVal) avVal.textContent = displayVer;
      if (av) av.title = oneLineTip;
      var areaSub = document.getElementById('headerAreaSub');
      if (areaSub && AREAS[currentArea]) {
        areaSub.textContent = AREAS[currentArea].org;
      }
      var curAreaLabel = document.getElementById('currentAreaLabel');
      if (curAreaLabel) {
        curAreaLabel.textContent = currentArea;
      }
    }
  }

  function isInternalIpv4(ip) {
    if (!ip || typeof ip !== 'string') return false;
    var s = ip.trim();
    if (s === '127.0.0.1' || s === '0.0.0.0' || s.indexOf('0.') === 0 || s.indexOf('169.254.') === 0) return false;
    // Strictly private internal subnets:
    // MM (172.23.x.x), TW (172.17.x.x), VN (172.22.x.x), other 172.16-31.x.x, 10.x.x.x, 192.168.x.x
    return /^(172\.(1[6-9]|2[0-9]|3[0-1])\.|10\.|192\.168\.)/.test(s);
  }

  function getDefaultIpForArea(area) {
    return null;
  }

  function getIpRegion(ip) {
    if (!ip) return null;
    var s = String(ip).trim();
    var areaKeys = Object.keys(AREAS);
    for (var i = 0; i < areaKeys.length; i++) {
      var a = AREAS[areaKeys[i]];
      if (a && a.ipPattern && a.ipPattern.test(s)) {
        return { code: a.id, name: a.name + ' (' + a.id + ')' };
      }
    }
    if (isInternalIpv4(s)) {
      return { code: 'LAN', name: 'Internal Network' };
    }
    return null;
  }

  var IP_PERM_KEY = 'pouchen.ip_mic_permission';
  var AREA_DETECTED_KEY = 'pouchen.detected_area';

  function getSavedIpPermission() {
    try {
      return localStorage.getItem(IP_PERM_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function setSavedIpPermission(state) {
    try {
      if (state) localStorage.setItem(IP_PERM_KEY, state);
      else localStorage.removeItem(IP_PERM_KEY);
    } catch (e) {}
  }

  function getDetectedAreaRecord() {
    try {
      var code = (localStorage.getItem(AREA_DETECTED_KEY) || '').toUpperCase().trim();
      if (AREAS[code]) return code;
      var savedIp = (localStorage.getItem('pouchen_client_ip') || '').trim();
      if (savedIp) {
        var reg = getIpRegion(savedIp);
        if (reg && AREAS[reg.code]) {
          localStorage.setItem(AREA_DETECTED_KEY, reg.code);
          return reg.code;
        }
      }
      return '';
    } catch (e) {
      return '';
    }
  }

  function setDetectedAreaRecord(areaCode) {
    try {
      var a = (areaCode || '').toUpperCase().trim();
      if (a && AREAS[a]) localStorage.setItem(AREA_DETECTED_KEY, a);
      else localStorage.removeItem(AREA_DETECTED_KEY);
    } catch (e) {}
  }

  function setClientIp(ip) {
    if (!ip) {
      window.POUCHEN_DETECTED_IP = null;
      setDetectedAreaRecord('');
      try { localStorage.removeItem('pouchen_client_ip'); } catch (e) {}
      try {
        window.dispatchEvent(new CustomEvent('pouchen:ipdetected', { detail: { ip: null, region: null } }));
      } catch (e) {}
      return;
    }
    var clean = String(ip).trim();
    window.POUCHEN_DETECTED_IP = clean;
    try {
      localStorage.setItem('pouchen_client_ip', clean);
    } catch (e) {}
    var reg = getIpRegion(clean);
    if (reg && AREAS[reg.code]) {
      setDetectedAreaRecord(reg.code);
    }
    try {
      window.dispatchEvent(new CustomEvent('pouchen:ipdetected', { detail: { ip: clean, region: reg } }));
    } catch (e) {}
  }

  function detectLocalIp(allowPrompt, options) {
    options = options || {};
    var forceFresh = !!options.forceFresh;
    var explicitTrigger = !!options.explicit;

    return new Promise(function (resolve) {
      var overallDone = false;
      var overallTimer = null;
      function safeResolve(val) {
        if (overallDone) return;
        overallDone = true;
        if (overallTimer) { clearTimeout(overallTimer); overallTimer = null; }
        resolve(val);
      }

      // 1. Optional cached IP only when explicitly allowed (not on startup/re-detect)
      if (!forceFresh) {
        try {
          var savedIp = localStorage.getItem('pouchen_client_ip');
          if (savedIp && savedIp.trim() && isInternalIpv4(savedIp.trim())) {
            return safeResolve(savedIp.trim());
          }
        } catch (e) {}
      }

      // 2. Check window.location.hostname
      try {
        var host = (window.location.hostname || '').trim();
        if (isInternalIpv4(host)) {
          return safeResolve(host);
        }
      } catch (e) {}

      // Skip blocking prompt when running directly via file:// unless explicitly triggered
      try {
        if (!explicitTrigger && window.location && window.location.protocol === 'file:') {
          return safeResolve(null);
        }
      } catch (e) {}

      overallTimer = setTimeout(function () {
        safeResolve(null);
      }, explicitTrigger ? 5000 : 2600);

      // 3. WebRTC ICE Gathering
      // late=true: the user answered the microphone prompt AFTER startup gave up waiting.
      // The detected IPv4 is then stored in the background (header badge + area record for the next visit).
      function gatherIce(stream, late) {
        var resolved = false;
        var gatheredIps = [];

        function deliver(val) {
          if (late) {
            if (val) { try { setClientIp(val); } catch (e) {} }
            return;
          }
          safeResolve(val);
        }

        function finish() {
          if (resolved) return;
          resolved = true;
          try { pc.close(); } catch (e) {}
          if (stream) {
            try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
          }

          // Prioritize registered Pouchen regional subnets
          var matchPouchen = gatheredIps.find(function (ip) {
            var reg = getIpRegion(ip);
            return Boolean(reg && reg.code && reg.code !== 'LAN');
          });
          if (matchPouchen) return deliver(matchPouchen);

          // Next prioritize other internal private IPs
          var matchLan = gatheredIps.find(isInternalIpv4);
          if (matchLan) return deliver(matchLan);

          // Strictly resolve null - zero fallback!
          deliver(null);
        }

        try {
          var RTCPC = window.RTCPeerConnection || window.webkitRTCPeerConnection || window.mozRTCPeerConnection;
          if (!RTCPC) return finish();

          // STRICTLY empty iceServers to only gather internal local interface candidates (Ethernet / WLAN)
          var pc = new RTCPC({ iceServers: [] });

          pc.createDataChannel('local-detect', { reliable: false });
          pc.createOffer().then(function (offer) {
            return pc.setLocalDescription(offer);
          }).catch(function () {
            finish();
          });

          pc.onicecandidate = function (ice) {
            if (!ice || !ice.candidate) {
              finish();
              return;
            }
            var cand = ice.candidate.candidate || '';
            var addr = ice.candidate.address || '';
            if (addr && isInternalIpv4(addr) && gatheredIps.indexOf(addr) === -1) {
              gatheredIps.push(addr);
              var addrReg = getIpRegion(addr);
              if (addrReg && addrReg.code !== 'LAN') {
                finish();
                return;
              }
            }
            // Extract any IPv4 addresses in candidate string
            var regex = /([0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3})/g;
            var m;
            while ((m = regex.exec(cand)) !== null) {
              var foundIp = m[1];
              if (isInternalIpv4(foundIp) && gatheredIps.indexOf(foundIp) === -1) {
                gatheredIps.push(foundIp);
                // If it's a registered Pouchen regional subnet, finish immediately
                var fReg = getIpRegion(foundIp);
                if (fReg && fReg.code !== 'LAN') {
                  finish();
                  return;
                }
              }
            }
          };

          setTimeout(finish, 1400);
        } catch (e) {
          finish();
        }
      }

      function runWithMic() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          gatherIce(null);
          return;
        }
        var micSettled = false;
        var micGuard = setTimeout(function () {
          if (micSettled) return;
          micSettled = true;
          gatherIce(null);
        }, explicitTrigger ? 3500 : 1500);

        navigator.mediaDevices.getUserMedia({ audio: true, video: false })
          .then(function (stream) {
            if (micSettled) {
              // Startup stopped waiting for the prompt; still use the late "Allow" to detect the IPv4 in the background.
              setSavedIpPermission('granted');
              if (!explicitTrigger) {
                gatherIce(stream, true);
              } else {
                try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
              }
              return;
            }
            micSettled = true;
            clearTimeout(micGuard);
            setSavedIpPermission('granted');
            gatherIce(stream);
          })
          .catch(function (err) {
            if (micSettled) return;
            micSettled = true;
            clearTimeout(micGuard);
            if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
              setSavedIpPermission('denied');
            }
            gatherIce(null);
          });
      }

      if (!allowPrompt) {
        gatherIce(null);
        return;
      }

      // Check browser persistent permission state when Permissions API is supported
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'microphone' })
          .then(function (perm) {
            if (perm && perm.state) {
              setSavedIpPermission(perm.state);
              try {
                perm.onchange = function () {
                  setSavedIpPermission(perm.state);
                };
              } catch (e) {}
            }
            if (perm && perm.state === 'denied' && !explicitTrigger) {
              gatherIce(null);
            } else {
              runWithMic();
            }
          })
          .catch(function () {
            if (getSavedIpPermission() === 'denied' && !explicitTrigger) {
              gatherIce(null);
            } else {
              runWithMic();
            }
          });
      } else {
        if (getSavedIpPermission() === 'denied' && !explicitTrigger) {
          gatherIce(null);
        } else {
          runWithMic();
        }
      }
    });
  }

  function resolveInitialArea() {
    // 1. URL search param ?area=MM or #?area=MM
    var queryMatch = window.location.search.match(/[?&]area=([a-zA-Z]+)/i) ||
                     window.location.hash.match(/[?&]area=([a-zA-Z]+)/i);
    if (queryMatch && queryMatch[1]) {
      var qa = queryMatch[1].toUpperCase();
      if (AREAS[qa]) {
        try {
          var cachedIpUrl = (localStorage.getItem('pouchen_client_ip') || '').trim();
          if (cachedIpUrl) setClientIp(cachedIpUrl);
        } catch (e) {}
        return Promise.resolve(qa);
      }
    }

    // 2. Skip IP / Microphone prompt if this user's area has already been detected
    var alreadyDetectedArea = getDetectedAreaRecord();
    if (alreadyDetectedArea && AREAS[alreadyDetectedArea]) {
      try {
        var cachedIp = (localStorage.getItem('pouchen_client_ip') || '').trim();
        if (cachedIp) {
          window.POUCHEN_DETECTED_IP = cachedIp;
          window.dispatchEvent(new CustomEvent('pouchen:ipdetected', { detail: { ip: cachedIp, region: getIpRegion(cachedIp) } }));
        }
      } catch (e) {}
      console.log('[Area] Area already detected (' + alreadyDetectedArea + ') -> Skipping IP/mic permission check');
      return Promise.resolve(alreadyDetectedArea);
    }

    // 3. New user: Request microphone & network WebRTC permission to detect client IPv4
    return detectLocalIp(true, { forceFresh: true }).then(function (ip) {
      setClientIp(ip || null);
      if (ip) {
        console.log('[Area] Detected client IPv4:', ip);
        var detectedReg = getIpRegion(ip);
        if (detectedReg && detectedReg.code && detectedReg.code !== 'LAN' && AREAS[detectedReg.code]) {
          setDetectedAreaRecord(detectedReg.code);
          return detectedReg.code;
        }
      }

      // 4. Check hostname hints (e.g. tw.pouchen.com, vn.pouchen.com, mm.pouchen.com)
      try {
        var h = (window.location.hostname || '').toLowerCase();
        if (h.indexOf('172.17.') === 0 || h.indexOf('tw.') !== -1 || h.indexOf('-tw') !== -1) {
          setDetectedAreaRecord('TW');
          return 'TW';
        }
        if (h.indexOf('172.22.') === 0 || h.indexOf('vn.') !== -1 || h.indexOf('-vn') !== -1) {
          setDetectedAreaRecord('VN');
          return 'VN';
        }
        if (h.indexOf('172.23.') === 0 || h.indexOf('mm.') !== -1 || h.indexOf('-mm') !== -1) {
          setDetectedAreaRecord('MM');
          return 'MM';
        }
      } catch (e) {}

      // 5. Fallback to previously chosen workspace or default MM (without locking detected_area if IP was undetected)
      try {
        var saved = localStorage.getItem(AREA_STORAGE_KEY);
        if (saved && AREAS[saved.toUpperCase()]) {
          return saved.toUpperCase();
        }
      } catch (e) {}

      return 'MM';
    });
  }

  function normalizeTagBorder(tag) {
    if (!tag || typeof tag !== 'object') return tag;
    var copy = Object.assign({}, tag);
    var idLow = String(copy.id || '').toLowerCase();
    var hasExplicitColor = copy.borderColor !== undefined;
    var hasExplicitPx = copy.borderPx !== undefined;
    var rawColor = String(copy.borderColor || '').trim();
    if (!rawColor || rawColor.toLowerCase() === 'none' || rawColor.toLowerCase() === 'null') {
      rawColor = '';
    } else {
      if (rawColor.charAt(0) !== '#' && /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(rawColor)) {
        rawColor = '#' + rawColor;
      }
      if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(rawColor)) {
        rawColor = '';
      }
    }
    var rawPxStr = String(copy.borderPx !== undefined && copy.borderPx !== null ? copy.borderPx : '').trim().toLowerCase().replace(/px$/i, '');
    var parsedPx = (!rawPxStr || rawPxStr === 'none' || rawPxStr === 'null') ? 0 : parseInt(rawPxStr, 10);
    if (!isFinite(parsedPx) || parsedPx <= 0) parsedPx = 0;
    else if (parsedPx > 12) parsedPx = 12;

    if (!hasExplicitColor && !hasExplicitPx) {
      if (idLow === 'prd') {
        rawColor = '#10b981';
        parsedPx = 2;
      } else if (idLow === 'qas') {
        rawColor = '#f59e0b';
        parsedPx = 2;
      }
    }
    if (!rawColor || parsedPx <= 0) {
      copy.borderColor = '';
      copy.borderPx = 0;
    } else {
      copy.borderColor = rawColor.toLowerCase();
      copy.borderPx = parsedPx;
    }
    return copy;
  }

  function normalizeTagsList(list) {
    return normalizeSerialList(list || [], false).map(normalizeTagBorder);
  }

  function fetchAllFromServer(area) {
    var targetArea = (area || currentArea).toUpperCase();
    var paths = getAreaFilePaths(targetArea);

    return Promise.all([
      fetchNoCache(paths.systems).catch(function () { return fetchNoCache('data/systems.json'); }).catch(function () { return null; }),
      fetchNoCache(paths.categories).catch(function () { return fetchNoCache('data/categories.json'); }).catch(function () { return null; }),
      fetchNoCache(paths.tags).catch(function () { return fetchNoCache('data/tags.json'); }).catch(function () { return null; }),
      fetchNoCache(paths.meta).catch(function () { return null; }),
      fetchNoCache(paths.members).catch(function () { return fetchNoCache('data/members.json'); }).catch(function () { return null; })
    ])
      .then(function (responses) {
        return Promise.all(responses.map(function (r) {
          if (!r || !r.ok) return {};
          return r.json().catch(function () { return {}; });
        }));
      })
      .then(function (jsons) {
        var sysData = jsons[0] || {};
        var catData = jsons[1] || {};
        var tagData = jsons[2] || {};
        var metaData = jsons[3] || {};
        var memData = jsons[4] || {};

        syncCustomAreasFromMeta(metaData);

        var rawCats = catData.categories || [{ id: 'all', serial: 0, key: 'category.all', label: { en: 'All', my: 'အားလုံး', 'zh-TW': '全部' } }];
        var normCats = normalizeSerialList(rawCats, true);
        var normTags = normalizeTagsList(tagData.tags || []);
        var normSys = normalizeSerialList(sysData.systems || [], false);
        var normTeam = normalizeSerialList(memData.members || [], false);

        catalogData = {
          version: metaState.version || metaData.version || 'Beta - 0.1.0',
          updatedAt: metaState.updatedAt || metaData.updatedAt || '',
          updatedIp: metaState.updatedIp || metaData.updatedIp || '',
          logs: cloneJson(metaState.logs || []),
          webhookUrl: metaData.webhookUrl || DEFAULT_DATA.webhookUrl,
          contactEmail: metaData.contactEmail || DEFAULT_DATA.contactEmail,
          categories: normCats,
          tags: normTags,
          systems: normSys,
          team: normTeam,
          _localDirty: false
        };
        currentArea = targetArea;
        serverBaselineByArea[targetArea] = {
          version: metaState.serverVersion || metaData.version || 'Beta - 0.1.0',
          updatedAt: metaState.serverUpdatedAt || metaData.updatedAt || '',
          _existsOnServer: true,
          systems: cloneJson(normSys),
          categories: cloneJson(normCats),
          tags: cloneJson(normTags),
          members: cloneJson(normTeam)
        };
        allRegionSystemsByArea[targetArea] = cloneJson(normSys);
        allRegionMembersByArea[targetArea] = normTeam.map(function (m) {
          return Object.assign({}, m, { area: targetArea });
        });
        window.POUCHEN_DATA_LOADED = true;
        syncGlobals();
        return catalogData;
      })
      .catch(function (err) {
        console.warn('[Data] Fetch area JSON files failed, using defaults', err);
        currentArea = targetArea;
        window.POUCHEN_DATA_LOADED = true;
        syncGlobals();
        return catalogData;
      });
  }

  function normalizeSavedCatalog(savedData) {
    if (!savedData || typeof savedData !== 'object') return savedData;
    savedData.categories = normalizeSerialList(savedData.categories || [], true);
    savedData.tags = normalizeTagsList(savedData.tags || []);
    savedData.systems = normalizeSerialList(savedData.systems || [], false);
    savedData.team = normalizeSerialList(savedData.team || [], false);
    return savedData;
  }

  function loadData(explicitArea) {
    var metaBootstrapPromise = fetchNoCache('data/meta.json')
      .then(function (r) { return r.ok ? r.json().catch(function () { return null; }) : null; })
      .then(function (meta) {
        if (meta) syncCustomAreasFromMeta(meta);
        return meta;
      })
      .catch(function () { return null; });

    var determineAreaPromise = metaBootstrapPromise.then(function (bootMeta) {
      var areaPromise = explicitArea ? Promise.resolve(explicitArea.toUpperCase()) : resolveInitialArea();
      return areaPromise.then(function (selectedArea) {
        return { selectedArea: selectedArea, bootMeta: bootMeta };
      });
    });

    return determineAreaPromise.then(function (ctx) {
      var selectedArea = ctx.selectedArea;
      var bootMeta = ctx.bootMeta;
      currentArea = (AREAS[selectedArea] ? selectedArea : 'MM');
      try {
        localStorage.setItem(AREA_STORAGE_KEY, currentArea);
      } catch (e) {}

      var storageKey = getStorageKey(currentArea);
      var saved = null;
      var savedData = null;
      try {
        saved = localStorage.getItem(storageKey);
        if (saved) savedData = normalizeSavedCatalog(JSON.parse(saved));
      } catch (e) {
        console.warn('[Data] Failed reading localStorage for ' + currentArea, e);
      }

      if (savedData) {
        var checkMetaPromise = bootMeta
          ? Promise.resolve(bootMeta)
          : fetchNoCache('data/meta.json').then(function (r) { return r.ok ? r.json() : null; });

        return checkMetaPromise
          .then(function (serverMeta) {
            if (serverMeta) {
              syncCustomAreasFromMeta(serverMeta);
              var serverTs = serverMeta.updatedAt || '';
              var serverVer = serverMeta.version || '';
              var localTs = savedData.updatedAt || '';
              var isUnsavedLocal = Boolean(savedData._localDirty);

              if ((!isUnsavedLocal && (serverTs !== localTs || serverVer !== savedData.version)) ||
                  (savedData._pushedAt && serverTs >= savedData._pushedAt) ||
                  (!isUnsavedLocal && !savedData._pushedAt)) {
                try { localStorage.removeItem(storageKey); } catch (e) {}
                return fetchAllFromServer(currentArea);
              }
            }
            catalogData = savedData;
            window.POUCHEN_DATA_LOADED = true;
            syncGlobals();
            loadServerBaselineForArea(currentArea);
            fetchAllRegionMembers();
            fetchAllRegionSystems();
            loadIconsManifest();
            loadUsers();
            return catalogData;
          })
          .catch(function () {
            catalogData = savedData;
            window.POUCHEN_DATA_LOADED = true;
            syncGlobals();
            loadServerBaselineForArea(currentArea);
            fetchAllRegionMembers();
            fetchAllRegionSystems();
            loadIconsManifest();
            loadUsers();
            return catalogData;
          });
      }

      return fetchAllFromServer(currentArea).then(function (res) {
        fetchAllRegionMembers();
        fetchAllRegionSystems();
        loadIconsManifest();
        loadUsers();
        return res;
      });
    });
  }

  function switchArea(newArea) {
    var a = (newArea || '').toUpperCase();
    if (!AREAS[a] || a === currentArea) {
      if (AREAS[a]) {
        currentArea = a;
        setDetectedAreaRecord(a);
        try { localStorage.setItem(AREA_STORAGE_KEY, a); } catch (e) {}
        syncGlobals();
      }
      return Promise.resolve(catalogData);
    }

    currentArea = a;
    setDetectedAreaRecord(a);
    try {
      localStorage.setItem(AREA_STORAGE_KEY, a);
    } catch (e) {}

    return loadData(a).then(function (data) {
      window.dispatchEvent(new CustomEvent('pouchen:areachange', { detail: { area: a } }));
      window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
      return data;
    });
  }

  function clearCardOrderCache() {
    try { localStorage.removeItem('pouchen.card_order'); } catch (e) {}
  }

  function reloadFromServer() {
    var prevArea = currentArea;
    var allAreaKeys = Object.keys(AREAS);
    try {
      allAreaKeys.forEach(function (ak) {
        localStorage.removeItem(getStorageKey(ak));
      });
      localStorage.removeItem(WEBHOOK_STORAGE_KEY);
      localStorage.removeItem(ICONS_STATE_KEY);
      localStorage.removeItem('pouchen.admin_users');
      localStorage.removeItem(CUSTOM_AREAS_STORAGE_KEY);
      localStorage.removeItem(FLAGS_STATE_KEY);
      localStorage.removeItem(META_STATE_KEY);
      localStorage.removeItem('pouchen.card_order');
    } catch (e) {}
    iconsState.uploads = {};
    iconsState.deletes = {};
    iconsState.manifestDirty = false;
    customAreasState.areas = cloneJson(customAreasState.serverAreas || []);
    customAreasState.deletedFiles = [];
    customAreasState.dirty = false;
    flagsState.uploads = {};
    metaState.dirty = false;
    metaState.manualVersionOverride = false;
    metaState._pushedAt = '';
    rebuildAreasRegistry(false);

    return fetchNoCache('data/meta.json')
      .then(function (r) { return r.ok ? r.json().catch(function () { return null; }) : null; })
      .catch(function () { return null; })
      .then(function (meta) {
        if (meta) syncCustomAreasFromMeta(meta);
        if (!AREAS[currentArea]) {
          currentArea = 'MM';
          try { localStorage.setItem(AREA_STORAGE_KEY, currentArea); } catch (e) {}
        }
        return Promise.all([
          fetchAllFromServer(currentArea),
          loadIconsManifest(),
          loadUsers(true),
          fetchAllRegionMembers(),
          fetchAllRegionSystems()
        ]);
      })
      .then(function (res) {
        window.POUCHEN_ICONS = getIcons();
        try {
          window.dispatchEvent(new CustomEvent('pouchen:areaschange', { detail: getAvailableAreas() }));
        } catch (e) {}
        if (prevArea !== currentArea) {
          try {
            window.dispatchEvent(new CustomEvent('pouchen:areachange', { detail: { area: currentArea } }));
          } catch (e) {}
        }
        try {
          window.dispatchEvent(new CustomEvent('pouchen:iconschange', { detail: window.POUCHEN_ICONS }));
        } catch (e) {}
        window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
        return res[0];
      });
  }

  function markPushed(targetArea) {
    var a = (targetArea || currentArea).toUpperCase();
    var pushedNow = new Date().toISOString();
    Object.keys(AREAS).forEach(function (ak) {
      if (ak === currentArea) return;
      try {
        var otherKey = getStorageKey(ak);
        var rawOther = localStorage.getItem(otherKey);
        if (rawOther) {
          var parsedOther = JSON.parse(rawOther);
          if (parsedOther && (parsedOther._localDirty || parsedOther._isNewWorkspace || ak === a)) {
            parsedOther._localDirty = false;
            delete parsedOther._isNewWorkspace;
            parsedOther._pushedAt = parsedOther.updatedAt || pushedNow;
            localStorage.setItem(otherKey, JSON.stringify(parsedOther, null, 2));
            serverBaselineByArea[ak] = {
              version: parsedOther.version || catalogData.version || '1.1.0',
              updatedAt: parsedOther.updatedAt || '',
              _existsOnServer: true,
              systems: cloneJson(parsedOther.systems || []),
              categories: cloneJson(parsedOther.categories || []),
              tags: cloneJson(parsedOther.tags || []),
              members: cloneJson(parsedOther.team || [])
            };
          }
        }
      } catch (e) {}
    });

    catalogData._localDirty = false;
    delete catalogData._isNewWorkspace;
    catalogData._pushedAt = catalogData.updatedAt || pushedNow;
    serverBaselineByArea[currentArea] = {
      version: catalogData.version || '1.1.0',
      updatedAt: catalogData.updatedAt || '',
      _existsOnServer: true,
      systems: cloneJson(catalogData.systems || []),
      categories: cloneJson(catalogData.categories || []),
      tags: cloneJson(catalogData.tags || []),
      members: cloneJson(catalogData.team || [])
    };

    customAreasState.serverAreas = cloneJson(customAreasState.areas || []);
    customAreasState.deletedFiles = [];
    customAreasState.dirty = false;
    flagsState.uploads = {};
    saveCustomAreasLocalState();

    metaState.serverVersion = metaState.version || catalogData.version || 'Beta - 0.1.0';
    metaState.serverUpdatedAt = metaState.updatedAt || catalogData.updatedAt || pushedNow;
    metaState.serverUpdatedIp = metaState.updatedIp || '';
    metaState.serverLogs = cloneJson(metaState.logs || []);
    metaState.manualVersionOverride = false;
    metaState.dirty = false;
    metaState._pushedAt = metaState.serverUpdatedAt || pushedNow;
    saveMetaLocalState();

    try {
      localStorage.setItem(getStorageKey(currentArea), JSON.stringify(catalogData, null, 2));
    } catch (e) {}
    try {
      window.dispatchEvent(new CustomEvent('pouchen:areaschange', { detail: getAvailableAreas() }));
    } catch (e) {}
    try {
      window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
    } catch (e) {}
  }

  function persistData() {
    var nowIso = new Date().toISOString();
    catalogData.updatedAt = nowIso;
    metaState.updatedAt = nowIso;
    var curIp = getResolvedClientIp();
    if (curIp) {
      metaState.updatedIp = curIp;
      catalogData.updatedIp = curIp;
    }
    saveMetaLocalState();
    catalogData._localDirty = true;
    delete catalogData._pushedAt;
    allRegionSystemsByArea[currentArea] = cloneJson(catalogData.systems || []);
    allRegionMembersByArea[currentArea] = (catalogData.team || []).map(function (m) {
      return Object.assign({}, m, { area: currentArea });
    });
    try {
      localStorage.setItem(getStorageKey(currentArea), JSON.stringify(catalogData, null, 2));
    } catch (e) {
      console.error('[Data] Error saving to localStorage for ' + currentArea, e);
    }
    syncGlobals();
    window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
  }

  function resetToDefaults() {
    try {
      localStorage.removeItem(WEBHOOK_STORAGE_KEY);
      localStorage.removeItem(getStorageKey(currentArea));
      localStorage.removeItem('pouchen.card_order');
    } catch (e) {}

    catalogData = {
      version: catalogData.version || DEFAULT_DATA.version,
      updatedAt: new Date().toISOString(),
      webhookUrl: catalogData.webhookUrl || '',
      contactEmail: catalogData.contactEmail || DEFAULT_DATA.contactEmail,
      categories: [{ id: 'all', serial: 0, key: 'category.all', label: { en: 'All', my: 'အားလုံး', 'zh-TW': '全部' } }],
      tags: [],
      systems: [],
      team: []
    };
    persistData();
    return Promise.resolve(catalogData);
  }

  function getCollectionKey(type) {
    if (type === 'members' || type === 'team') return 'team';
    return type;
  }

  function getCollectionTarget(type) {
    var key = getCollectionKey(type);
    return {
      container: catalogData,
      key: key,
      keepAllFirst: key === 'categories',
      save: function () {
        if (key === 'systems') clearCardOrderCache();
        persistData();
      }
    };
  }

  function getNextSerial(list, keepAllFirst) {
    var max = 0;
    (list || []).forEach(function (item) {
      if (keepAllFirst && item.id === 'all') return;
      var s = Number(item.serial);
      if (isFinite(s) && s > max) max = s;
    });
    return max + 1;
  }

  function sortCollection(type, movedId, oldSerial, newSerial) {
    var target = getCollectionTarget(type);
    var keepAllFirst = target.keepAllFirst;
    var arr = Array.isArray(target.container[target.key]) ? target.container[target.key] : [];
    var indexed = arr.map(function (item, idx) {
      var copy = Object.assign({}, item);
      if (keepAllFirst && copy.id === 'all') {
        copy.serial = 0;
      } else {
        copy.serial = toValidSerial(copy.serial, idx + (keepAllFirst ? 0 : 1));
      }
      return { item: copy, idx: idx };
    });

    indexed.sort(function (a, b) {
      if (keepAllFirst) {
        if (a.item.id === 'all' && b.item.id !== 'all') return -1;
        if (b.item.id === 'all' && a.item.id !== 'all') return 1;
      }
      var diff = Number(a.item.serial) - Number(b.item.serial);
      if (diff !== 0) return diff;
      if (movedId && oldSerial !== undefined && newSerial !== undefined && oldSerial !== newSerial) {
        if (a.item.id === movedId && b.item.id !== movedId) return newSerial < oldSerial ? -1 : 1;
        if (b.item.id === movedId && a.item.id !== movedId) return newSerial < oldSerial ? 1 : -1;
      }
      return a.idx - b.idx;
    });

    target.container[target.key] = indexed.map(function (e) { return e.item; });
    if (target.key === 'systems') clearCardOrderCache();
  }

  function updateSerial(type, id, nextSerial) {
    var target = getCollectionTarget(type);
    var list = target.container[target.key];
    if (!Array.isArray(list)) return false;
    var item = list.find(function (x) { return x.id === id; });
    if (!item || (target.keepAllFirst && id === 'all')) return false;
    var parsed = Number(nextSerial);
    if (!isFinite(parsed) || parsed < 1) return false;
    var oldSerial = toValidSerial(item.serial, 1);
    item.serial = Math.round(parsed * 100) / 100;
    sortCollection(type, id, oldSerial, item.serial);
    target.save();
    return true;
  }

  function reorderItems(type, orderedIds) {
    var target = getCollectionTarget(type);
    var keepAllFirst = target.keepAllFirst;
    var list = target.container[target.key];
    if (!Array.isArray(list) || !Array.isArray(orderedIds)) return false;

    var byId = {};
    list.forEach(function (item) { byId[item.id] = item; });

    var nextList = [];
    var seen = {};
    if (keepAllFirst && byId.all) {
      byId.all.serial = 0;
      nextList.push(byId.all);
      seen.all = true;
    }

    var seq = 1;
    orderedIds.forEach(function (id) {
      if (seen[id] || !byId[id]) return;
      seen[id] = true;
      var item = Object.assign({}, byId[id], { serial: seq++ });
      nextList.push(item);
    });

    list.forEach(function (item) {
      if (seen[item.id]) return;
      seen[item.id] = true;
      nextList.push(Object.assign({}, item, { serial: seq++ }));
    });

    target.container[target.key] = nextList;
    target.save();
    return true;
  }

  function renumberSerials(type) {
    var target = getCollectionTarget(type);
    var keepAllFirst = target.keepAllFirst;
    sortCollection(type);
    var seq = 1;
    target.container[target.key] = (target.container[target.key] || []).map(function (item) {
      if (keepAllFirst && item.id === 'all') {
        return Object.assign({}, item, { serial: 0 });
      }
      return Object.assign({}, item, { serial: seq++ });
    });
    target.save();
  }

  function replaceAllData(newData) {
    if (!newData) return;
    if (Array.isArray(newData.systems)) {
      catalogData.systems = normalizeSerialList(newData.systems, false);
      clearCardOrderCache();
    }
    if (Array.isArray(newData.categories)) {
      catalogData.categories = normalizeSerialList(newData.categories, true);
    }
    if (Array.isArray(newData.tags)) {
      catalogData.tags = normalizeTagsList(newData.tags);
    }
    if (Array.isArray(newData.team)) {
      catalogData.team = normalizeSerialList(newData.team, false);
    }
    if (Array.isArray(newData.icons) && newData.icons.length > 0 && typeof setIconsFromExcel === 'function') {
      setIconsFromExcel(newData.icons);
    }
    persistData();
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
    if (sys && sys.description !== undefined) delete sys.description;
    sys.serial = toValidSerial(sys.serial, getNextSerial(catalogData.systems, false));
    catalogData.systems.push(sys);
    sortCollection('systems', sys.id, Number.MAX_SAFE_INTEGER, sys.serial);
    if (sys.handledBy) {
      syncMemberForSystem(sys.id, sys.handledBy, sys.name && (sys.name.en || sys.name));
    }
    persistData();
  }

  function updateSystem(id, newSys) {
    var idx = catalogData.systems.findIndex(function (s) { return s.id === id; });
    if (idx !== -1) {
      var prev = catalogData.systems[idx];
      var oldSerial = toValidSerial(prev.serial, idx + 1);
      var merged = Object.assign({}, prev, newSys);
      merged.serial = toValidSerial(merged.serial, oldSerial);
      if (merged.description !== undefined) {
        delete merged.description;
      }
      catalogData.systems[idx] = merged;
      sortCollection('systems', merged.id, oldSerial, merged.serial);
      if (newSys.handledBy !== undefined) {
        var sName = merged.name && (merged.name.en || merged.name);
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
    cat.serial = cat.id === 'all' ? 0 : toValidSerial(cat.serial, getNextSerial(catalogData.categories, true));
    catalogData.categories.push(cat);
    sortCollection('categories', cat.id, Number.MAX_SAFE_INTEGER, cat.serial);
    persistData();
  }

  function updateCategory(id, cat) {
    var idx = catalogData.categories.findIndex(function (c) { return c.id === id; });
    if (idx !== -1) {
      var prev = catalogData.categories[idx];
      var oldSerial = toValidSerial(prev.serial, idx);
      var merged = Object.assign({}, prev, cat);
      merged.serial = merged.id === 'all' ? 0 : toValidSerial(merged.serial, oldSerial);
      catalogData.categories[idx] = merged;
      sortCollection('categories', merged.id, oldSerial, merged.serial);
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
    tag.serial = toValidSerial(tag.serial, getNextSerial(catalogData.tags, false));
    catalogData.tags.push(normalizeTagBorder(tag));
    sortCollection('tags', tag.id, Number.MAX_SAFE_INTEGER, tag.serial);
    persistData();
  }

  function updateTag(id, tag) {
    var idx = catalogData.tags.findIndex(function (t) { return t.id === id; });
    if (idx !== -1) {
      var prev = catalogData.tags[idx];
      var oldSerial = toValidSerial(prev.serial, idx + 1);
      var merged = normalizeTagBorder(Object.assign({}, prev, tag));
      merged.serial = toValidSerial(merged.serial, oldSerial);
      catalogData.tags[idx] = merged;
      sortCollection('tags', merged.id, oldSerial, merged.serial);
      persistData();
      return true;
    }
    return false;
  }

  function deleteTag(id) {
    catalogData.tags = catalogData.tags.filter(function (t) { return t.id !== id; });
    persistData();
  }

  function addTeamMember(member) {
    if (!catalogData.team) catalogData.team = [];
    if (!member.id) member.id = (member.nickname || 'member').toLowerCase().replace(/[^a-z0-9]/g, '') || ('m-' + Date.now());
    if (!member.avatar) member.avatar = 'assets/icons/avatar.svg';
    member.serial = toValidSerial(member.serial, getNextSerial(catalogData.team, false));
    catalogData.team.push(member);
    sortCollection('team', member.id, Number.MAX_SAFE_INTEGER, member.serial);
    syncSystemsForMember(member.id, member.mainSystems);
    persistData();
  }

  function updateTeamMember(id, member) {
    if (!catalogData.team) catalogData.team = [];
    var idx = catalogData.team.findIndex(function (m) { return m.id === id; });
    if (idx !== -1) {
      var prev = catalogData.team[idx];
      var oldSerial = toValidSerial(prev.serial, idx + 1);
      var merged = Object.assign({}, prev, member);
      merged.serial = toValidSerial(merged.serial, oldSerial);
      catalogData.team[idx] = merged;
      sortCollection('team', merged.id, oldSerial, merged.serial);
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

  function isValidCustomBranch(branchName) {
    var b = String(branchName || '').trim();
    if (!b) return false;
    if (b.toLowerCase() === 'main') return false;
    if (/[\s~^:?*\[\\]/.test(b)) return false;
    if (b.indexOf('..') !== -1 || b.charAt(0) === '/' || b.slice(-1) === '/') return false;
    return true;
  }

  function getGitLabConfig() {
    // Locked to the GitHub repo: config.js / CI variables can no longer redirect the admin push target.
    return {
      url: DEFAULT_GITLAB.url,
      projectId: DEFAULT_GITLAB.projectId,
      branch: DEFAULT_GITLAB.branch,
      token: ''
    };
  }

  function setWebhookUrl(url) {
    catalogData.webhookUrl = url;
    try {
      localStorage.setItem(WEBHOOK_STORAGE_KEY, url);
    } catch (e) {}
    persistData();
  }

  function getResolvedClientIp() {
    if (window.POUCHEN_DETECTED_IP && String(window.POUCHEN_DETECTED_IP).trim()) {
      return String(window.POUCHEN_DETECTED_IP).trim();
    }
    try {
      var saved = (localStorage.getItem('pouchen_client_ip') || '').trim();
      if (saved) return saved;
    } catch (e) {}
    return '';
  }

  function incrementVersionNumber(verStr) {
    var s = String(verStr || '').trim() || 'Beta - 0.1.0';
    var m = s.match(/^(.*?)(\d+)([^\d]*)$/);
    if (m) {
      var nextNum = parseInt(m[2], 10) + 1;
      return m[1] + String(nextNum) + m[3];
    }
    return s + ' 0.1.1';
  }

  function updateMeta(metaUpdates) {
    if (!metaUpdates) return;
    if (metaUpdates.version !== undefined) {
      var nextVer = String(metaUpdates.version).trim() || 'Beta - 0.1.0';
      catalogData.version = nextVer;
      metaState.version = nextVer;
      if (metaUpdates.manualOverride !== undefined) {
        metaState.manualVersionOverride = Boolean(metaUpdates.manualOverride);
      } else if (nextVer !== metaState.serverVersion) {
        metaState.manualVersionOverride = true;
      } else {
        metaState.manualVersionOverride = false;
      }
    }
    if (metaUpdates.updatedIp !== undefined) {
      var nextIp = String(metaUpdates.updatedIp).trim();
      metaState.updatedIp = nextIp;
      catalogData.updatedIp = nextIp;
    }
    if (metaUpdates.logs !== undefined && Array.isArray(metaUpdates.logs)) {
      metaState.logs = normalizeMetaLogs(metaUpdates.logs);
      catalogData.logs = cloneJson(metaState.logs);
    }
    if (metaUpdates.contactEmail !== undefined) catalogData.contactEmail = String(metaUpdates.contactEmail).trim();
    if (metaUpdates.webhookUrl !== undefined) {
      catalogData.webhookUrl = String(metaUpdates.webhookUrl).trim();
      try {
        localStorage.setItem(WEBHOOK_STORAGE_KEY, catalogData.webhookUrl);
      } catch (e) {}
    }
    var nowIso = new Date().toISOString();
    metaState.updatedAt = nowIso;
    metaState.dirty = true;
    saveMetaLocalState();
    persistData();
  }

  function getCurrentArea() {
    return currentArea;
  }

  function getAvailableAreas() {
    return Object.keys(AREAS).map(function (k) {
      var a = AREAS[k];
      return Object.assign({}, a, {
        flagSrc: resolveFlagSrc(a.flag) || a.flag
      });
    });
  }

  function getAreaMeta(areaCode) {
    var code = String(areaCode || currentArea).toUpperCase();
    var a = AREAS[code] || AREAS.MM;
    return Object.assign({}, a, {
      flagSrc: resolveFlagSrc(a.flag) || a.flag
    });
  }

  function buildStarterCategories() {
    return [
      { serial: 0, id: 'all', key: 'category.all', label: { en: 'All', my: 'အားလုံး', 'zh-TW': '全部', vi: 'All' } },
      { serial: 1, id: 'production', key: 'category.production', label: { en: 'PRODUCTION', my: 'PRODUCTION', 'zh-TW': 'PRODUCTION', vi: 'PRODUCTION' } },
      { serial: 2, id: 'uat-test', key: 'category.uat-test', label: { en: 'UAT-TEST', my: 'UAT-TEST', 'zh-TW': 'UAT-TEST', vi: 'UAT-TEST' } },
      { serial: 3, id: 'it', key: 'category.it', label: { en: 'IT', my: 'IT', 'zh-TW': 'IT', vi: 'IT' } },
      { serial: 4, id: 'other', key: 'category.other', label: { en: 'OTHER', my: 'OTHER', 'zh-TW': 'OTHER', vi: 'OTHER' } }
    ];
  }

  function buildStarterTags() {
    return [
      { serial: 1, id: 'prd', key: 'tag.prd', label: { en: 'PRD', my: 'PRD', 'zh-TW': 'PRD', vi: 'PRD' }, borderColor: '#10b981', borderPx: 2 },
      { serial: 2, id: 'qas', key: 'tag.qas', label: { en: 'QAS', my: 'QAS', 'zh-TW': 'QAS', vi: 'QAS' }, borderColor: '#f59e0b', borderPx: 2 },
      { serial: 3, id: 'it', key: 'tag.it', label: { en: 'IT', my: 'IT', 'zh-TW': 'IT', vi: 'IT' }, borderColor: '', borderPx: 0 }
    ];
  }

  function createWorkspace(payload) {
    payload = payload || {};
    var code = String(payload.id || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!code || code.length < 2) {
      return { ok: false, error: 'Workspace code must be 2-6 uppercase letters or digits (e.g. ID, KH, BD).' };
    }
    if (AREAS[code]) {
      return { ok: false, error: 'Workspace "' + code + '" already exists.' };
    }
    var name = String(payload.name || '').trim();
    if (!name) {
      return { ok: false, error: 'Country / Region name is required.' };
    }

    var prefix = code.toLowerCase();
    var title = String(payload.title || '').trim() || ('Pouchen ' + name);
    var org = String(payload.org || '').trim() || (title + ' · ' + code + '-IT Team');
    var ipPrefix = normalizeIpPrefix(payload.ipPrefix || '');
    var flagColor = /^#[0-9a-f]{3,6}$/i.test(String(payload.flagColor || '').trim()) ? String(payload.flagColor).trim() : '#0b6bcb';

    var flagFileName = prefix + '.svg';
    var flagDataUrl = '';
    var flagBase64 = '';
    if (payload.flagUpload && (payload.flagUpload.base64 || payload.flagUpload.dataUrl || payload.flagUpload.name)) {
      var vf = validateFlagUploadPayload(payload.flagUpload);
      if (!vf.ok) return { ok: false, error: vf.error };
      flagFileName = prefix + '.png';
      flagDataUrl = vf.dataUrl;
      flagBase64 = vf.base64;
    } else {
      var svgText = generateRegionFlagSvg(code, flagColor);
      flagBase64 = encodeSvgToBase64(svgText);
      flagDataUrl = 'data:image/svg+xml;base64,' + flagBase64;
    }

    var flagPath = 'assets/flags/' + flagFileName;
    flagsState.uploads[flagFileName] = {
      name: flagFileName,
      path: flagPath,
      dataUrl: flagDataUrl,
      base64: flagBase64,
      action: 'create'
    };

    var rec = serializeCustomAreaRecord({
      id: code,
      name: name,
      title: title,
      org: org,
      flag: flagPath,
      filePrefix: prefix,
      ipPrefix: ipPrefix,
      flagColor: flagColor
    });

    // Clear stale delete entries if re-creating same prefix
    var paths = {
      systems: 'data/' + prefix + 'systems.json',
      categories: 'data/' + prefix + 'categories.json',
      tags: 'data/' + prefix + 'tags.json',
      members: 'data/' + prefix + 'members.json'
    };
    customAreasState.deletedFiles = (customAreasState.deletedFiles || []).filter(function (p) {
      return p !== paths.systems && p !== paths.categories && p !== paths.tags && p !== paths.members && p !== flagPath;
    });

    customAreasState.areas.push(rec);
    customAreasState.dirty = true;

    var includeStarter = payload.includeStarterData !== false;
    var nowIso = new Date().toISOString();
    var initCats = includeStarter
      ? buildStarterCategories()
      : [{ serial: 0, id: 'all', key: 'category.all', label: { en: 'All', my: 'အားလုံး', 'zh-TW': '全部', vi: 'All' } }];
    var initTags = includeStarter ? buildStarterTags() : [];
    var initCatalog = {
      version: catalogData.version || '1.1.0',
      updatedAt: nowIso,
      webhookUrl: catalogData.webhookUrl || DEFAULT_DATA.webhookUrl,
      contactEmail: catalogData.contactEmail || DEFAULT_DATA.contactEmail,
      categories: initCats,
      tags: initTags,
      systems: [],
      team: [],
      _localDirty: true,
      _isNewWorkspace: true
    };
    try {
      localStorage.setItem(getStorageKey(code), JSON.stringify(initCatalog, null, 2));
    } catch (e) {}

    serverBaselineByArea[code] = {
      version: catalogData.version || '1.1.0',
      updatedAt: '',
      _existsOnServer: false,
      systems: [],
      categories: [],
      tags: [],
      members: []
    };
    allRegionSystemsByArea[code] = [];
    allRegionMembersByArea[code] = [];

    saveCustomAreasLocalState();
    rebuildAreasRegistry(true);
    catalogData.updatedAt = nowIso;
    try {
      window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
    } catch (e) {}

    return { ok: true, area: getAreaMeta(code) };
  }

  function updateCustomWorkspace(id, payload) {
    var code = String(id || '').toUpperCase();
    if (!code || DEFAULT_AREAS[code]) {
      return { ok: false, error: 'Built-in workspaces (MM, TW, VN) cannot be modified here.' };
    }
    var idx = (customAreasState.areas || []).findIndex(function (a) { return a.id === code; });
    if (idx === -1) {
      return { ok: false, error: 'Custom workspace "' + code + '" not found.' };
    }
    payload = payload || {};
    var prev = customAreasState.areas[idx];
    var name = payload.name !== undefined ? String(payload.name).trim() : prev.name;
    if (!name) return { ok: false, error: 'Country / Region name is required.' };
    var title = payload.title !== undefined ? (String(payload.title).trim() || ('Pouchen ' + name)) : prev.title;
    var org = payload.org !== undefined ? (String(payload.org).trim() || (title + ' · ' + code + '-IT Team')) : prev.org;
    var ipPrefix = payload.ipPrefix !== undefined ? normalizeIpPrefix(payload.ipPrefix) : prev.ipPrefix;
    var flagColor = payload.flagColor && /^#[0-9a-f]{3,6}$/i.test(String(payload.flagColor).trim())
      ? String(payload.flagColor).trim()
      : (prev.flagColor || '#0b6bcb');

    var flagPath = prev.flag;
    var prefix = prev.filePrefix || code.toLowerCase();
    if (payload.flagUpload && (payload.flagUpload.base64 || payload.flagUpload.dataUrl || payload.flagUpload.name)) {
      var vfu = validateFlagUploadPayload(payload.flagUpload);
      if (!vfu.ok) return { ok: false, error: vfu.error };
      var fname = prefix + '.png';
      flagPath = 'assets/flags/' + fname;
      flagsState.uploads[fname] = {
        name: fname,
        path: flagPath,
        dataUrl: vfu.dataUrl,
        base64: vfu.base64,
        action: (customAreasState.serverAreas || []).some(function (sa) { return sa.flag === flagPath; }) ? 'update' : 'create'
      };
    } else if (payload.flagColor && flagPath.indexOf('.svg') !== -1 && (!prev.flagColor || payload.flagColor !== prev.flagColor)) {
      var fnameSvg = prefix + '.svg';
      flagPath = 'assets/flags/' + fnameSvg;
      var svgText = generateRegionFlagSvg(code, flagColor);
      var b64 = encodeSvgToBase64(svgText);
      flagsState.uploads[fnameSvg] = {
        name: fnameSvg,
        path: flagPath,
        dataUrl: 'data:image/svg+xml;base64,' + b64,
        base64: b64,
        action: (customAreasState.serverAreas || []).some(function (sa) { return sa.flag === flagPath; }) ? 'update' : 'create'
      };
    }

    customAreasState.areas[idx] = serializeCustomAreaRecord({
      id: code,
      name: name,
      title: title,
      org: org,
      flag: flagPath,
      filePrefix: prefix,
      ipPrefix: ipPrefix,
      flagColor: flagColor
    });
    customAreasState.dirty = true;
    saveCustomAreasLocalState();
    rebuildAreasRegistry(true);
    syncGlobals();
    try {
      window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
    } catch (e) {}
    return { ok: true, area: getAreaMeta(code) };
  }

  function deleteCustomWorkspace(id) {
    var code = String(id || '').toUpperCase();
    if (!code || DEFAULT_AREAS[code]) {
      return { ok: false, error: 'Built-in workspaces (MM, TW, VN) cannot be deleted.' };
    }
    var target = (customAreasState.areas || []).find(function (a) { return a.id === code; });
    if (!target) return { ok: false, error: 'Workspace "' + code + '" not found.' };

    var prefix = target.filePrefix || code.toLowerCase();
    var wasOnServer = (customAreasState.serverAreas || []).some(function (a) { return a.id === code; });
    if (wasOnServer) {
      var delList = [
        'data/' + prefix + 'systems.json',
        'data/' + prefix + 'categories.json',
        'data/' + prefix + 'tags.json',
        'data/' + prefix + 'members.json'
      ];
      if (target.flag && target.flag.indexOf('assets/flags/') === 0) {
        delList.push(target.flag);
      }
      delList.forEach(function (p) {
        if (customAreasState.deletedFiles.indexOf(p) === -1) {
          customAreasState.deletedFiles.push(p);
        }
      });
    }

    if (target.flag && target.flag.indexOf('assets/flags/') === 0) {
      var fName = target.flag.slice('assets/flags/'.length);
      if (flagsState.uploads && flagsState.uploads[fName]) {
        delete flagsState.uploads[fName];
      }
    }

    customAreasState.areas = (customAreasState.areas || []).filter(function (a) { return a.id !== code; });
    customAreasState.dirty = true;
    try { localStorage.removeItem(getStorageKey(code)); } catch (e) {}
    delete serverBaselineByArea[code];
    delete allRegionSystemsByArea[code];
    delete allRegionMembersByArea[code];

    saveCustomAreasLocalState();
    rebuildAreasRegistry(true);

    if (currentArea === code) {
      return switchArea('MM').then(function () {
        return { ok: true, switchedTo: 'MM' };
      });
    }
    try {
      window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
    } catch (e) {}
    return Promise.resolve({ ok: true });
  }

  function getRawData() {
    return Object.assign({}, catalogData, {
      version: metaState.version || catalogData.version || 'Beta - 0.1.0',
      updatedAt: metaState.updatedAt || catalogData.updatedAt || '',
      updatedIp: metaState.updatedIp || catalogData.updatedIp || '',
      logs: cloneJson(metaState.logs || []),
      manualVersionOverride: Boolean(metaState.manualVersionOverride)
    });
  }

  function exportJson() {
    return JSON.stringify({
      version: catalogData.version || '1.1.0',
      updatedAt: catalogData.updatedAt || new Date().toISOString(),
      systems: catalogData.systems || []
    }, null, 2);
  }

  function exportSystemsOnlyJson() {
    return JSON.stringify({ systems: catalogData.systems || [] }, null, 2);
  }

  function exportCategoriesJson() {
    return JSON.stringify({ categories: catalogData.categories || [] }, null, 2);
  }

  function exportTagsJson() {
    return JSON.stringify({ tags: catalogData.tags || [] }, null, 2);
  }

  function serializeMetaObject(obj) {
    var out = {
      version: (obj && obj.version) || 'Beta - 0.1.0',
      updatedAt: (obj && obj.updatedAt) || new Date().toISOString(),
      updatedIp: (obj && obj.updatedIp !== undefined) ? String(obj.updatedIp) : '',
      logs: normalizeMetaLogs(obj && obj.logs)
    };
    if ((customAreasState.areas && customAreasState.areas.length > 0) ||
        (customAreasState.serverAreas && customAreasState.serverAreas.length > 0)) {
      out.areas = (customAreasState.areas || []).map(serializeCustomAreaRecord);
    }
    return JSON.stringify(out, null, 2);
  }

  function exportMetaJson() {
    return serializeMetaObject({
      version: metaState.version || catalogData.version || 'Beta - 0.1.0',
      updatedAt: metaState.updatedAt || catalogData.updatedAt || new Date().toISOString(),
      updatedIp: metaState.updatedIp || '',
      logs: metaState.logs || []
    });
  }

  function exportMembersJson() {
    var curAreaMeta = AREAS[currentArea] || AREAS.MM;
    var out = {
      version: catalogData.version || '1.1.0',
      updatedAt: catalogData.updatedAt || new Date().toISOString(),
      organization: curAreaMeta.org || 'IT Team',
      members: catalogData.team || []
    };
    return JSON.stringify(out, null, 2);
  }

  var allRegionMembersCache = [];
  var allRegionMembersByArea = {};
  var allRegionSystemsByArea = {};

  function getAllRegionMembers() {
    var areaKeys = Object.keys(AREAS);
    var map = {};

    // 1. Cross-region fetched members for other areas, fallback to localStorage or cache
    areaKeys.forEach(function (a) {
      if (a === currentArea) return;
      var list = Array.isArray(allRegionMembersByArea[a]) ? allRegionMembersByArea[a] : null;
      if (!list || list.length === 0) {
        try {
          var raw = localStorage.getItem(getStorageKey(a));
          if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.team)) {
              list = parsed.team;
            }
          }
        } catch (e) {}
      }
      if ((!list || list.length === 0) && Array.isArray(allRegionMembersCache) && allRegionMembersCache.length > 0) {
        list = allRegionMembersCache.filter(function (m) { return m && m.area === a; });
      }
      (list || []).forEach(function (m) {
        if (m && m.id) {
          map[a + ':' + m.id] = Object.assign({}, m, { area: a });
        }
      });
    });

    // 2. Always include live current workspace team
    (catalogData.team || []).forEach(function (m) {
      if (m && m.id) {
        map[currentArea + ':' + m.id] = Object.assign({}, m, { area: currentArea });
      }
    });

    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function getAllRegionTeams() {
    var members = getAllRegionMembers();
    var areaOrder = Object.keys(AREAS);
    var teamsMap = {};
    var teamsOrder = [];

    areaOrder.forEach(function (areaCode) {
      var areaMembers = members.filter(function (m) {
        if (!m) return false;
        var name = String(m.name || '').trim();
        var id = String(m.id || '').trim();
        if (name === 'TEST NEW EMPLOYEE' || id === 'erer') return false;
        return String(m.area || currentArea).toUpperCase() === areaCode;
      });
      areaMembers.forEach(function (m) {
        var teamName = (m.team && String(m.team).trim()) ||
          (m.plant ? String(m.plant).split('|')[0].trim() : '');
        if (!teamName) return;
        var key = teamName.toLowerCase();
        if (!teamsMap[key]) {
          teamsMap[key] = {
            name: teamName,
            areas: [areaCode],
            primaryArea: areaCode,
            count: 1
          };
          teamsOrder.push(key);
        } else {
          teamsMap[key].count += 1;
          if (teamsMap[key].areas.indexOf(areaCode) === -1) {
            teamsMap[key].areas.push(areaCode);
          }
        }
      });
    });

    return teamsOrder.map(function (k) { return teamsMap[k]; });
  }

  function getRegionMembers(area) {
    var a = (area || currentArea).toUpperCase();
    if (a === currentArea) {
      return (catalogData.team || []).map(function (m) {
        return Object.assign({}, m, { area: currentArea });
      });
    }
    if (allRegionMembersByArea[a]) {
      return allRegionMembersByArea[a].slice();
    }
    return [];
  }

  function getRegionSystems(area) {
    var a = (area || currentArea).toUpperCase();
    if (a === currentArea) {
      return (catalogData.systems || []).slice();
    }
    if (allRegionSystemsByArea[a]) {
      return allRegionSystemsByArea[a].slice();
    }
    return [];
  }

  function fetchAllRegionMembers() {
    var areaKeys = Object.keys(AREAS);
    var promises = areaKeys.map(function (a) {
      var paths = getAreaFilePaths(a);
      return fetchNoCache(paths.members)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          var list = (data && data.members) ? data.members.map(function (m) {
            return Object.assign({}, m, { area: a });
          }) : [];
          allRegionMembersByArea[a] = list;
          return list;
        })
        .catch(function () { return []; });
    });

    return Promise.all(promises).then(function (results) {
      var map = {};
      results.forEach(function (list) {
        list.forEach(function (m) {
          if (m && m.id) map[m.id] = m;
        });
      });
      // Merge with current in-memory team
      var curList = (catalogData.team || []).map(function (m) {
        return Object.assign({}, m, { area: currentArea });
      });
      allRegionMembersByArea[currentArea] = curList;
      curList.forEach(function (m) {
        if (m && m.id) map[m.id] = m;
      });
      allRegionMembersCache = Object.values(map);
      try {
        window.dispatchEvent(new CustomEvent('pouchen:crossregionloaded', { detail: allRegionMembersCache }));
      } catch (e) {}
      return allRegionMembersCache;
    });
  }

  function fetchAllRegionSystems() {
    var areaKeys = Object.keys(AREAS);
    var promises = areaKeys.map(function (a) {
      var paths = getAreaFilePaths(a);
      return fetchNoCache(paths.systems)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          var list = (data && data.systems) ? data.systems : [];
          allRegionSystemsByArea[a] = list;
          return list;
        })
        .catch(function () { return []; });
    });

    return Promise.all(promises).then(function () {
      allRegionSystemsByArea[currentArea] = (catalogData.systems || []).slice();
      return allRegionSystemsByArea;
    });
  }

  /* ==========================================================================
     ICON ASSET MANAGER (data/icons.json + assets/icons/ + GitLab Commit Sync)
     ========================================================================== */
  var ICONS_STATE_KEY = 'pouchen.icons_state';
  var iconsState = {
    serverIcons: [], // [{ name, path }]
    uploads: {},     // { name: { name, path, dataUrl, base64 } }
    deletes: {},     // { name: true }
    manifestOverrides: null // null or [{ name, path }] when edited via Excel Icons sheet
  };

  function loadIconsLocalState() {
    try {
      var raw = localStorage.getItem(ICONS_STATE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.serverIcons) && parsed.serverIcons.length > 0 && iconsState.serverIcons.length === 0) {
            iconsState.serverIcons = parsed.serverIcons;
          }
          if (parsed.uploads && typeof parsed.uploads === 'object') iconsState.uploads = parsed.uploads;
          if (parsed.deletes && typeof parsed.deletes === 'object') iconsState.deletes = parsed.deletes;
          if (Array.isArray(parsed.manifestOverrides)) iconsState.manifestOverrides = parsed.manifestOverrides;
        }
      }
    } catch (e) {}
  }
  loadIconsLocalState();

  function saveIconsLocalState() {
    try {
      localStorage.setItem(ICONS_STATE_KEY, JSON.stringify(iconsState));
    } catch (e) {
      console.warn('[Icons] Failed saving icons state to localStorage', e);
    }
    window.POUCHEN_ICONS = getIcons();
    try {
      window.dispatchEvent(new CustomEvent('pouchen:iconschange', { detail: window.POUCHEN_ICONS }));
    } catch (e) {}
  }

  function loadIconsManifest() {
    return fetchNoCache('data/icons.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (json) {
        if (json && Array.isArray(json.icons)) {
          iconsState.serverIcons = json.icons.map(function (ic) {
            var n = typeof ic === 'string' ? ic.split('/').pop() : ic.name;
            return { name: n, path: 'assets/icons/' + n };
          });
          saveIconsLocalState();
        }
        return getIcons();
      })
      .catch(function () {
        return getIcons();
      });
  }

  function getIcons() {
    var map = {};
    var baseList = Array.isArray(iconsState.manifestOverrides) ? iconsState.manifestOverrides : (iconsState.serverIcons || []);
    baseList.forEach(function (ic) {
      if (!ic || !ic.name || iconsState.deletes[ic.name]) return;
      var inRepo = !!(iconsState.serverIcons || []).some(function (s) { return s.name === ic.name; });
      map[ic.name] = {
        name: ic.name,
        path: ic.path || ('assets/icons/' + ic.name),
        previewSrc: ic.path || ('assets/icons/' + ic.name),
        status: inRepo ? 'synced' : 'new',
        inRepo: inRepo
      };
    });
    Object.keys(iconsState.uploads || {}).forEach(function (name) {
      if (iconsState.deletes[name]) return;
      var up = iconsState.uploads[name];
      var inRepo = !!(iconsState.serverIcons || []).some(function (ic) { return ic.name === name; });
      map[name] = {
        name: name,
        path: 'assets/icons/' + name,
        previewSrc: up.dataUrl || ('assets/icons/' + name),
        status: inRepo ? 'updated' : 'new',
        inRepo: inRepo
      };
    });
    return Object.keys(map).sort(function (a, b) {
      return a.toLowerCase().localeCompare(b.toLowerCase());
    }).map(function (k) { return map[k]; });
  }

  function resolveIconSrc(iconPath) {
    if (!iconPath || typeof iconPath !== 'string') return iconPath;
    var clean = iconPath.trim();
    if (clean.indexOf('assets/icons/') === 0) {
      var name = clean.slice('assets/icons/'.length);
      if (iconsState.uploads && iconsState.uploads[name] && iconsState.uploads[name].dataUrl) {
        return iconsState.uploads[name].dataUrl;
      }
    }
    return iconPath;
  }

  var MAX_PNG_UPLOAD_BYTES = Math.round(2.5 * 1024 * 1024); // 2.5 MB (repo max existing icon is ~2.18 MB)
  var PNG_MAGIC_BYTES = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

  function validateFlagUploadPayload(flagUpload) {
    var upName = String((flagUpload && flagUpload.name) || '').trim();
    var dataUrl = String((flagUpload && flagUpload.dataUrl) || '');
    var base64 = String((flagUpload && flagUpload.base64) || '');
    if (!/\.png$/i.test(upName) || dataUrl.indexOf('data:image/png;base64,') !== 0 || !base64) {
      return { ok: false, error: 'Only .png flag images are allowed.' };
    }
    var pad = base64.slice(-2) === '==' ? 2 : (base64.slice(-1) === '=' ? 1 : 0);
    var approxBytes = Math.floor((base64.length * 3) / 4) - pad;
    if (approxBytes <= 0 || approxBytes > MAX_PNG_UPLOAD_BYTES) {
      return { ok: false, error: 'Flag PNG image exceeds the 2.5 MB maximum size limit.' };
    }
    return { ok: true, dataUrl: dataUrl, base64: base64 };
  }

  function sanitizeIconFileName(rawName) {
    var base = String(rawName || 'icon.png').split(/[\\/]/).pop().trim();
    var dotIdx = base.lastIndexOf('.');
    var stem = dotIdx > 0 ? base.slice(0, dotIdx) : base;
    stem = stem.toLowerCase().replace(/[^a-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || ('icon_' + Date.now());
    return stem + '.png';
  }

  /**
   * Validates that an uploaded File is a genuine .png image within MAX_PNG_UPLOAD_BYTES.
   */
  function validatePngUploadFile(file) {
    if (!file || typeof file.name !== 'string') {
      return Promise.reject(new Error('No file selected.'));
    }
    var origName = String(file.name || '').trim();
    if (!/\.png$/i.test(origName)) {
      return Promise.reject(new Error('Only .png files are allowed. "' + origName + '" was rejected.'));
    }
    var mime = String(file.type || '').trim().toLowerCase();
    if (mime && mime !== 'image/png') {
      return Promise.reject(new Error('Only image/png MIME files are allowed. "' + origName + '" (' + mime + ') was rejected.'));
    }
    if (!file.size || file.size <= 0) {
      return Promise.reject(new Error('"' + origName + '" is empty (0 bytes).'));
    }
    if (file.size > MAX_PNG_UPLOAD_BYTES) {
      var mb = (file.size / (1024 * 1024)).toFixed(2);
      return Promise.reject(new Error('"' + origName + '" is ' + mb + ' MB — maximum allowed PNG size is 2.5 MB.'));
    }

    return new Promise(function (resolve, reject) {
      var headReader = new FileReader();
      headReader.onload = function (headEvt) {
        var buf = headEvt && headEvt.target ? headEvt.target.result : null;
        var bytes = buf ? new Uint8Array(buf) : null;
        var validSig = bytes && bytes.length === PNG_MAGIC_BYTES.length;
        if (validSig) {
          for (var i = 0; i < PNG_MAGIC_BYTES.length; i++) {
            if (bytes[i] !== PNG_MAGIC_BYTES[i]) {
              validSig = false;
              break;
            }
          }
        }
        if (!validSig) {
          return reject(new Error('"' + origName + '" is not a valid PNG image (invalid PNG header signature).'));
        }

        var dataReader = new FileReader();
        dataReader.onload = function (evt) {
          var dataUrl = String((evt && evt.target && evt.target.result) || '');
          if (dataUrl.indexOf('data:image/png;base64,') !== 0) {
            return reject(new Error('"' + origName + '" did not decode as a PNG image.'));
          }
          var base64 = dataUrl.slice('data:image/png;base64,'.length);
          if (!base64) {
            return reject(new Error('Could not read base64 payload for ' + origName));
          }
          resolve({
            name: origName,
            dataUrl: dataUrl,
            base64: base64,
            size: file.size
          });
        };
        dataReader.onerror = function () { reject(new Error('Failed reading file ' + origName)); };
        dataReader.readAsDataURL(file);
      };
      headReader.onerror = function () { reject(new Error('Failed verifying PNG header for ' + origName)); };
      headReader.readAsArrayBuffer(file.slice(0, 8));
    });
  }

  function uploadIconFiles(fileList) {
    var files = Array.from(fileList || []);
    if (!files.length) return Promise.resolve(getIcons());

    return Promise.all(files.map(validatePngUploadFile)).then(function (validatedList) {
      var stagedNames = [];
      validatedList.forEach(function (item) {
        var safeName = sanitizeIconFileName(item.name);
        delete iconsState.deletes[safeName];
        iconsState.uploads[safeName] = {
          name: safeName,
          path: 'assets/icons/' + safeName,
          dataUrl: item.dataUrl,
          base64: item.base64
        };
        stagedNames.push(safeName);
      });
      saveIconsLocalState();
      return stagedNames;
    });
  }

  function deleteIconFile(name) {
    if (!name) return;
    var inRepo = (iconsState.serverIcons || []).some(function (ic) { return ic.name === name; });
    if (iconsState.uploads && iconsState.uploads[name]) {
      delete iconsState.uploads[name];
    }
    if (inRepo) {
      iconsState.deletes[name] = true;
    }
    saveIconsLocalState();
  }

  function exportIconsManifestJson() {
    var list = getIcons().map(function (ic) {
      return { name: ic.name, path: ic.path };
    });
    return JSON.stringify({
      updatedAt: new Date().toISOString(),
      icons: list
    }, null, 2);
  }

  function hasManifestOverrideDiff() {
    if (!Array.isArray(iconsState.manifestOverrides)) return false;
    var normBase = (iconsState.serverIcons || [])
      .map(function (ic) { return { name: ic.name, path: ic.path || ('assets/icons/' + ic.name) }; })
      .sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
    var normOver = iconsState.manifestOverrides
      .map(function (ic) { return { name: ic.name, path: ic.path || ('assets/icons/' + ic.name) }; })
      .sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
    return JSON.stringify(normBase) !== JSON.stringify(normOver);
  }

  function setIconsFromExcel(importedList) {
    if (!Array.isArray(importedList) || importedList.length === 0) return;
    var clean = [];
    var seen = {};
    importedList.forEach(function (ic) {
      if (!ic || !ic.name) return;
      var n = sanitizeIconFileName(ic.name);
      if (seen[n]) return;
      seen[n] = true;
      clean.push({ name: n, path: (ic.path && String(ic.path).trim()) || ('assets/icons/' + n) });
    });
    clean.sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
    var currentClean = getIcons().map(function (ic) { return { name: ic.name, path: ic.path }; });
    if (JSON.stringify(clean) === JSON.stringify(currentClean)) return;

    iconsState.manifestOverrides = clean;
    // Clear obsolete delete flags for icons re-included in Excel
    clean.forEach(function (ic) { delete iconsState.deletes[ic.name]; });
    saveIconsLocalState();
  }

  function getPendingIconChanges() {
    var uploads = Object.keys(iconsState.uploads || {}).map(function (name) {
      var u = iconsState.uploads[name];
      var inRepo = (iconsState.serverIcons || []).some(function (ic) { return ic.name === name; });
      return {
        name: u.name,
        path: u.path,
        base64: u.base64,
        action: inRepo ? 'update' : 'create'
      };
    });
    var deletes = Object.keys(iconsState.deletes || {}).filter(function (name) {
      return (iconsState.serverIcons || []).some(function (ic) { return ic.name === name; });
    });
    var manifestChanged = hasManifestOverrideDiff();
    return {
      uploads: uploads,
      deletes: deletes,
      manifestChanged: manifestChanged,
      hasChanges: uploads.length > 0 || deletes.length > 0 || manifestChanged,
      manifestJson: exportIconsManifestJson()
    };
  }

  function clearPendingIconChanges() {
    var current = getIcons().map(function (ic) {
      return { name: ic.name, path: ic.path };
    });
    iconsState.serverIcons = current;
    iconsState.uploads = {};
    iconsState.deletes = {};
    iconsState.manifestOverrides = null;
    saveIconsLocalState();
  }

  function syncIconsFromGitLab(cfg) {
    cfg = cfg || getGitLabConfig();
    var gh = window.POUCHEN_GITHUB;
    if (!gh) return Promise.reject(new Error('GitHub module (js/github.js) is not loaded'));

    return gh.listDir(cfg.token || '', 'assets/icons', cfg.branch || 'main')
      .then(function (items) {
        if (Array.isArray(items)) {
          iconsState.serverIcons = items
            .filter(function (it) { return it && it.type === 'file' && /\.(png|jpe?g|svg|webp|gif|ico)$/i.test(it.name); })
            .map(function (it) { return { name: it.name, path: 'assets/icons/' + it.name }; });
          saveIconsLocalState();
        }
        return getIcons();
      });
  }
  function cloneJson(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch (e) { return obj; }
  }

  var serverBaselineByArea = {};

  function loadServerBaselineForArea(area) {
    var targetArea = (area || currentArea).toUpperCase();
    var paths = getAreaFilePaths(targetArea);
    return Promise.all([
      fetchNoCache(paths.systems).catch(function () { return null; }),
      fetchNoCache(paths.categories).catch(function () { return null; }),
      fetchNoCache(paths.tags).catch(function () { return null; }),
      fetchNoCache(paths.meta).catch(function () { return null; }),
      fetchNoCache(paths.members).catch(function () { return null; })
    ]).then(function (responses) {
      var existsOnServer = Boolean(responses[0] && responses[0].ok);
      return Promise.all(responses.map(function (r) {
        return (r && r.ok) ? r.json().catch(function () { return {}; }) : {};
      })).then(function (jsons) {
        serverBaselineByArea[targetArea] = {
          version: (jsons[3] && jsons[3].version) || '1.1.0',
          updatedAt: (jsons[3] && jsons[3].updatedAt) || '',
          _existsOnServer: existsOnServer,
          systems: cloneJson(normalizeSerialList((jsons[0] && jsons[0].systems) || [], false)),
          categories: cloneJson(normalizeSerialList((jsons[1] && jsons[1].categories) || [], true)),
          tags: cloneJson(normalizeTagsList((jsons[2] && jsons[2].tags) || [])),
          members: cloneJson(normalizeSerialList((jsons[4] && jsons[4].members) || [], false))
        };
        try {
          window.dispatchEvent(new CustomEvent('pouchen:datachange', { detail: catalogData }));
        } catch (e) {}
        return serverBaselineByArea[targetArea];
      });
    }).catch(function () {
      return null;
    });
  }

  function computeLineDiffHunks(oldText, newText) {
    var a = String(oldText || '').split('\n');
    var b = String(newText || '').split('\n');
    var start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    var endA = a.length - 1;
    var endB = b.length - 1;
    while (endA >= start && endB >= start && a[endA] === b[endB]) {
      endA--;
      endB--;
    }

    var midA = a.slice(start, endA + 1);
    var midB = b.slice(start, endB + 1);
    var rawOps = [];

    if (midA.length === 0 && midB.length === 0) {
      return { added: 0, removed: 0, lines: [] };
    }

    // Fast context before
    var ctxBefore = Math.max(0, start - 2);
    for (var cb = ctxBefore; cb < start; cb++) {
      rawOps.push({ type: 'ctx', lineOld: cb + 1, lineNew: cb + 1, text: a[cb] });
    }

    if (midA.length * midB.length <= 240000) {
      var m = midA.length;
      var n = midB.length;
      var dp = new Array(m + 1);
      for (var i = 0; i <= m; i++) dp[i] = new Int32Array(n + 1);
      for (var i2 = m - 1; i2 >= 0; i2--) {
        for (var j2 = n - 1; j2 >= 0; j2--) {
          if (midA[i2] === midB[j2]) dp[i2][j2] = 1 + dp[i2 + 1][j2 + 1];
          else dp[i2][j2] = dp[i2 + 1][j2] >= dp[i2][j2 + 1] ? dp[i2 + 1][j2] : dp[i2][j2 + 1];
        }
      }
      var x = 0, y = 0;
      while (x < m && y < n) {
        if (midA[x] === midB[y]) {
          rawOps.push({ type: 'ctx', lineOld: start + x + 1, lineNew: start + y + 1, text: midA[x] });
          x++; y++;
        } else if (dp[x + 1][y] >= dp[x][y + 1]) {
          rawOps.push({ type: 'del', lineOld: start + x + 1, lineNew: null, text: midA[x] });
          x++;
        } else {
          rawOps.push({ type: 'add', lineOld: null, lineNew: start + y + 1, text: midB[y] });
          y++;
        }
      }
      while (x < m) {
        rawOps.push({ type: 'del', lineOld: start + x + 1, lineNew: null, text: midA[x] });
        x++;
      }
      while (y < n) {
        rawOps.push({ type: 'add', lineOld: null, lineNew: start + y + 1, text: midB[y] });
        y++;
      }
    } else {
      midA.forEach(function (ln, idx) {
        rawOps.push({ type: 'del', lineOld: start + idx + 1, lineNew: null, text: ln });
      });
      midB.forEach(function (ln, idx) {
        rawOps.push({ type: 'add', lineOld: null, lineNew: start + idx + 1, text: ln });
      });
    }

    var tailCount = Math.min(2, a.length - 1 - endA);
    for (var ct = 1; ct <= tailCount; ct++) {
      rawOps.push({ type: 'ctx', lineOld: endA + 1 + ct, lineNew: endB + 1 + ct, text: a[endA + ct] });
    }

    // Keep context only within 2 lines around actual changes when mid section has many matching lines
    var keep = new Array(rawOps.length);
    for (var k = 0; k < rawOps.length; k++) {
      if (rawOps[k].type !== 'ctx') {
        for (var d = Math.max(0, k - 2); d <= Math.min(rawOps.length - 1, k + 2); d++) {
          keep[d] = true;
        }
      }
    }

    var finalLines = [];
    var added = 0;
    var removed = 0;
    var inGap = false;
    for (var r = 0; r < rawOps.length; r++) {
      if (rawOps[r].type === 'add') added++;
      if (rawOps[r].type === 'del') removed++;
      if (keep[r]) {
        if (inGap && finalLines.length > 0) {
          finalLines.push({ type: 'sep', text: '...' });
        }
        finalLines.push(rawOps[r]);
        inGap = false;
      } else {
        inGap = true;
      }
    }

    if (finalLines.length > 260) {
      finalLines = finalLines.slice(0, 260);
      finalLines.push({ type: 'sep', text: '... (diff output truncated at 260 lines)' });
    }

    return { added: added, removed: removed, lines: finalLines };
  }

  /* ==========================================================================
     ADMIN AUTH REMOVED FROM CLIENT STORAGE — AUTHENTICATION IS VIA LIVE GITLAB PAT
     ========================================================================== */
  function loadUsers() {
    window.POUCHEN_USERS = [];
    return Promise.resolve([]);
  }

  function getUsers() {
    return [];
  }

  function isUsersInRepo() {
    return true;
  }

  function exportUsersJson() {
    return JSON.stringify({
      version: '2.0.0',
      updatedAt: new Date().toISOString(),
      authMode: 'github_pat',
      users: []
    }, null, 2);
  }

  function getGitDiffSummary() {
    var cfg = getGitLabConfig();
    var paths = getAreaFilePaths(currentArea);
    var base = serverBaselineByArea[currentArea];
    var files = [];
    var totalAdded = 0;
    var totalRemoved = 0;

    function pushAreaDiffs(areaCode, areaData, areaBase) {
      var aPaths = getAreaFilePaths(areaCode);
      var aMeta = AREAS[areaCode] || AREAS.MM;
      var isNewArea = Boolean((areaBase && areaBase._existsOnServer === false) || areaData._isNewWorkspace);
      var fileStatus = isNewArea ? 'added' : 'modified';

      if (isNewArea || JSON.stringify((areaBase && areaBase.systems) || []) !== JSON.stringify(areaData.systems || [])) {
        var oldSys = isNewArea ? '' : JSON.stringify({ systems: (areaBase && areaBase.systems) || [] }, null, 2);
        var newSys = JSON.stringify({ version: areaData.version || '1.1.0', updatedAt: areaData.updatedAt || '', systems: areaData.systems || [] }, null, 2);
        var sysDiff = computeLineDiffHunks(oldSys, newSys);
        files.push({ path: aPaths.systems, status: fileStatus, kind: 'json', added: sysDiff.added, removed: sysDiff.removed, lines: sysDiff.lines });
        totalAdded += sysDiff.added;
        totalRemoved += sysDiff.removed;
      }
      if (isNewArea || JSON.stringify((areaBase && areaBase.categories) || []) !== JSON.stringify(areaData.categories || [])) {
        var oldCat = isNewArea ? '' : JSON.stringify({ categories: (areaBase && areaBase.categories) || [] }, null, 2);
        var newCat = JSON.stringify({ categories: areaData.categories || [] }, null, 2);
        var catDiff = computeLineDiffHunks(oldCat, newCat);
        files.push({ path: aPaths.categories, status: fileStatus, kind: 'json', added: catDiff.added, removed: catDiff.removed, lines: catDiff.lines });
        totalAdded += catDiff.added;
        totalRemoved += catDiff.removed;
      }
      if (isNewArea || JSON.stringify((areaBase && areaBase.tags) || []) !== JSON.stringify(areaData.tags || [])) {
        var oldTag = isNewArea ? '' : JSON.stringify({ tags: (areaBase && areaBase.tags) || [] }, null, 2);
        var newTag = JSON.stringify({ tags: areaData.tags || [] }, null, 2);
        var tagDiff = computeLineDiffHunks(oldTag, newTag);
        files.push({ path: aPaths.tags, status: fileStatus, kind: 'json', added: tagDiff.added, removed: tagDiff.removed, lines: tagDiff.lines });
        totalAdded += tagDiff.added;
        totalRemoved += tagDiff.removed;
      }
      if (isNewArea || JSON.stringify((areaBase && areaBase.members) || []) !== JSON.stringify(areaData.team || [])) {
        var oldMem = isNewArea ? '' : JSON.stringify({ organization: aMeta.org || 'IT Team', members: (areaBase && areaBase.members) || [] }, null, 2);
        var newMem = JSON.stringify({ organization: aMeta.org || 'IT Team', members: areaData.team || [] }, null, 2);
        var memDiff = computeLineDiffHunks(oldMem, newMem);
        files.push({ path: aPaths.members, status: fileStatus, kind: 'json', added: memDiff.added, removed: memDiff.removed, lines: memDiff.lines });
        totalAdded += memDiff.added;
        totalRemoved += memDiff.removed;
      }
    }

    if (base) {
      pushAreaDiffs(currentArea, catalogData, base);
    } else if (catalogData._localDirty) {
      files.push({
        path: paths.systems,
        status: catalogData._isNewWorkspace ? 'added' : 'modified',
        kind: 'json',
        added: 1,
        removed: 0,
        lines: [{ type: 'sep', text: 'Local unsaved workspace modifications pending sync to ' + (cfg.branch || 'main') }]
      });
      totalAdded += 1;
    }

    // Also include any dirty/new other areas (e.g. newly created workspaces before switching)
    Object.keys(AREAS).forEach(function (ak) {
      if (ak === currentArea) return;
      try {
        var rawOther = localStorage.getItem(getStorageKey(ak));
        if (!rawOther) return;
        var parsedOther = JSON.parse(rawOther);
        if (parsedOther && (parsedOther._localDirty || parsedOther._isNewWorkspace)) {
          pushAreaDiffs(ak, parsedOther, serverBaselineByArea[ak] || { _existsOnServer: !parsedOther._isNewWorkspace });
        }
      } catch (e) {}
    });

    // Pending Flag Uploads & Deleted Workspace Files
    Object.keys(flagsState.uploads || {}).forEach(function (fname) {
      var fu = flagsState.uploads[fname];
      if (!fu) return;
      files.push({
        path: fu.path,
        name: fu.name,
        status: fu.action === 'update' ? 'modified' : 'added',
        kind: 'icon',
        added: 1,
        removed: 0,
        previewSrc: fu.dataUrl || fu.path
      });
      totalAdded += 1;
    });

    (customAreasState.deletedFiles || []).forEach(function (delPath) {
      files.push({
        path: delPath,
        name: delPath.split('/').pop(),
        status: 'deleted',
        kind: delPath.indexOf('assets/') === 0 ? 'icon' : 'json',
        added: 0,
        removed: 1,
        previewSrc: delPath,
        lines: [{ type: 'del', lineOld: 1, lineNew: null, text: 'Deleted workspace file: ' + delPath }]
      });
      totalRemoved += 1;
    });

    var areasChanged = JSON.stringify(customAreasState.serverAreas || []) !== JSON.stringify(customAreasState.areas || []);
    var metaVersionChanged = (metaState.serverVersion || '') !== (metaState.version || '');
    var metaIpChanged = (metaState.serverUpdatedIp || '') !== (metaState.updatedIp || '');
    var metaLogsChanged = JSON.stringify(metaState.serverLogs || []) !== JSON.stringify(metaState.logs || []);
    if (areasChanged || metaVersionChanged || metaIpChanged || metaLogsChanged || metaState.dirty || files.length > 0) {
      var oldMetaObj = {
        version: metaState.serverVersion || (base && base.version) || catalogData.version || 'Beta - 0.1.0',
        updatedAt: metaState.serverUpdatedAt || (base && base.updatedAt) || '',
        updatedIp: metaState.serverUpdatedIp || '',
        logs: normalizeMetaLogs(metaState.serverLogs)
      };
      if (customAreasState.serverAreas && customAreasState.serverAreas.length > 0) {
        oldMetaObj.areas = customAreasState.serverAreas;
      }
      var oldMeta = JSON.stringify(oldMetaObj, null, 2);
      var newMeta = exportMetaJson();
      if (oldMeta !== newMeta) {
        var metaDiff = computeLineDiffHunks(oldMeta, newMeta);
        files.push({ path: paths.meta, status: 'modified', kind: 'json', added: metaDiff.added, removed: metaDiff.removed, lines: metaDiff.lines });
        totalAdded += metaDiff.added;
        totalRemoved += metaDiff.removed;
      }
    }

    var pendingIcons = getPendingIconChanges();
    if (pendingIcons.hasChanges) {
      var oldManifest = JSON.stringify({
        icons: (iconsState.serverIcons || []).map(function (ic) { return { name: ic.name, path: ic.path }; })
      }, null, 2);
      var newManifest = JSON.stringify({
        icons: getIcons().map(function (ic) { return { name: ic.name, path: ic.path }; })
      }, null, 2);
      var manifestDiff = computeLineDiffHunks(oldManifest, newManifest);
      files.push({
        path: 'data/icons.json',
        status: 'modified',
        kind: 'json',
        added: manifestDiff.added,
        removed: manifestDiff.removed,
        lines: manifestDiff.lines
      });
      totalAdded += manifestDiff.added;
      totalRemoved += manifestDiff.removed;

      pendingIcons.uploads.forEach(function (u) {
        files.push({
          path: u.path,
          name: u.name,
          status: u.action === 'create' ? 'added' : 'modified',
          kind: 'icon',
          added: 1,
          removed: 0,
          previewSrc: resolveIconSrc(u.path)
        });
        totalAdded += 1;
      });
      pendingIcons.deletes.forEach(function (delName) {
        files.push({
          path: 'assets/icons/' + delName,
          name: delName,
          status: 'deleted',
          kind: 'icon',
          added: 0,
          removed: 1,
          previewSrc: 'assets/icons/' + delName
        });
        totalRemoved += 1;
      });
    }

    return {
      hasChanges: files.length > 0,
      branch: cfg.branch || 'main',
      area: currentArea,
      totalFiles: files.length,
      totalAdded: totalAdded,
      totalRemoved: totalRemoved,
      files: files
    };
  }

  function stripSerialForCompare(item) {
    if (!item || typeof item !== 'object') return item;
    var copy = Object.assign({}, item);
    delete copy.serial;
    return copy;
  }

  function formatChangeLabels(names, maxShow) {
    var list = (names || []).filter(Boolean);
    if (!list.length) return '';
    var cap = maxShow || 3;
    if (list.length <= cap) return ' (' + list.join(', ') + ')';
    return ' (' + list.slice(0, cap).join(', ') + ', +' + (list.length - cap) + ' more)';
  }

  function diffCollectionChanges(oldArr, newArr, labelFn, pluralNoun, singularNoun) {
    var oldList = Array.isArray(oldArr) ? oldArr : [];
    var newList = Array.isArray(newArr) ? newArr : [];
    var oldMap = {};
    var newMap = {};
    oldList.forEach(function (x) { if (x && x.id) oldMap[x.id] = x; });
    newList.forEach(function (x) { if (x && x.id) newMap[x.id] = x; });

    var added = [];
    var deleted = [];
    var updated = [];

    newList.forEach(function (x) {
      if (!x || !x.id) return;
      if (!oldMap[x.id]) {
        added.push(labelFn(x));
      } else if (JSON.stringify(stripSerialForCompare(oldMap[x.id])) !== JSON.stringify(stripSerialForCompare(x))) {
        updated.push(labelFn(x));
      }
    });

    oldList.forEach(function (x) {
      if (!x || !x.id) return;
      if (!newMap[x.id]) {
        deleted.push(labelFn(x));
      }
    });

    var oldOrder = oldList.filter(function (x) { return x && x.id && newMap[x.id]; })
      .map(function (x) { return x.id + ':' + (x.serial !== undefined ? x.serial : ''); }).join('|');
    var newOrder = newList.filter(function (x) { return x && x.id && oldMap[x.id]; })
      .map(function (x) { return x.id + ':' + (x.serial !== undefined ? x.serial : ''); }).join('|');
    var isSorted = oldOrder !== newOrder;

    var parts = [];
    if (added.length) {
      parts.push('Added ' + added.length + ' ' + (added.length === 1 ? singularNoun : pluralNoun) + formatChangeLabels(added));
    }
    if (updated.length) {
      parts.push('Updated ' + updated.length + ' ' + (updated.length === 1 ? singularNoun : pluralNoun) + formatChangeLabels(updated));
    }
    if (deleted.length) {
      parts.push('Deleted ' + deleted.length + ' ' + (deleted.length === 1 ? singularNoun : pluralNoun) + formatChangeLabels(deleted));
    }
    if (isSorted) {
      parts.push('Sorted ' + pluralNoun);
    }
    return parts;
  }

  function getItemDisplayLabel(item) {
    if (!item) return '';
    if (item.name && typeof item.name === 'object') return item.name.en || item.id || '';
    if (item.label && typeof item.label === 'object') return item.label.en || item.id || '';
    return item.nickname || item.name || item.username || item.id || '';
  }

  function summarizePendingAdjustments() {
    var clauses = [];

    function collectAreaParts(areaCode, areaData, areaBase) {
      var isNew = Boolean((areaBase && areaBase._existsOnServer === false) || areaData._isNewWorkspace);
      var b = isNew ? { systems: [], categories: [], tags: [], members: [] } : (areaBase || {});
      var areaParts = [];
      areaParts = areaParts.concat(diffCollectionChanges(b.systems, areaData.systems, getItemDisplayLabel, 'systems', 'system'));
      areaParts = areaParts.concat(diffCollectionChanges(b.members, areaData.team, getItemDisplayLabel, 'IT members', 'IT member'));
      areaParts = areaParts.concat(diffCollectionChanges(b.categories, areaData.categories, getItemDisplayLabel, 'categories', 'category'));
      areaParts = areaParts.concat(diffCollectionChanges(b.tags, areaData.tags, getItemDisplayLabel, 'tags', 'tag'));
      if (areaParts.length) {
        clauses.push('[' + areaCode + '] ' + areaParts.join('; '));
      }
    }

    if (serverBaselineByArea[currentArea]) {
      collectAreaParts(currentArea, catalogData, serverBaselineByArea[currentArea]);
    } else if (catalogData._localDirty) {
      clauses.push('[' + currentArea + '] Updated workspace catalog');
    }

    Object.keys(AREAS).forEach(function (ak) {
      if (ak === currentArea) return;
      try {
        var rawOther = localStorage.getItem(getStorageKey(ak));
        if (!rawOther) return;
        var parsedOther = JSON.parse(rawOther);
        if (parsedOther && (parsedOther._localDirty || parsedOther._isNewWorkspace)) {
          collectAreaParts(ak, parsedOther, serverBaselineByArea[ak] || { _existsOnServer: !parsedOther._isNewWorkspace });
        }
      } catch (e) {}
    });

    var wsParts = diffCollectionChanges(
      customAreasState.serverAreas || [],
      customAreasState.areas || [],
      function (w) { return w.id + (w.name ? ' (' + w.name + ')' : ''); },
      'workspaces',
      'workspace'
    ).map(function (p) {
      return p.replace(/^Added /, 'Workspace created: ').replace(/^Updated /, 'Workspace updated: ').replace(/^Deleted /, 'Workspace deleted: ');
    });
    if (wsParts.length) clauses.push(wsParts.join('; '));

    var pendingIcons = getPendingIconChanges();
    if (pendingIcons.hasChanges) {
      var iconParts = [];
      if (pendingIcons.uploads.length) iconParts.push('Uploaded ' + pendingIcons.uploads.length + ' icon(s)');
      if (pendingIcons.deletes.length) iconParts.push('Deleted ' + pendingIcons.deletes.length + ' icon(s)');
      if (iconParts.length) clauses.push(iconParts.join('; '));
    }

    if (!clauses.length && (metaState.dirty || metaState.manualVersionOverride)) {
      clauses.push('Manual version / meta adjustment');
    }

    return clauses.join(' · ') || 'Catalog sync';
  }

  function preparePushMeta(overrideIp) {
    var baseVer = metaState.version || metaState.serverVersion || catalogData.version || 'Beta - 0.1.0';
    var nextVer = metaState.manualVersionOverride ? baseVer : incrementVersionNumber(baseVer);
    var nowIso = new Date().toISOString();
    var resolvedIp = String(overrideIp || getResolvedClientIp() || metaState.updatedIp || '').trim() || 'Not detected';
    var adjusted = summarizePendingAdjustments();
    var entry = {
      date: nowIso,
      version: nextVer,
      adjusted: adjusted,
      ip: resolvedIp
    };
    var nextLogs = normalizeMetaLogs(metaState.logs).concat([entry]);
    return {
      version: nextVer,
      updatedAt: nowIso,
      updatedIp: resolvedIp,
      logs: nextLogs,
      entry: entry,
      json: serializeMetaObject({
        version: nextVer,
        updatedAt: nowIso,
        updatedIp: resolvedIp,
        logs: nextLogs
      })
    };
  }

  function applyPushedMeta(snapshot) {
    if (!snapshot) return;
    metaState.version = snapshot.version;
    metaState.updatedAt = snapshot.updatedAt;
    metaState.updatedIp = snapshot.updatedIp;
    metaState.logs = normalizeMetaLogs(snapshot.logs);
    metaState.manualVersionOverride = false;
    metaState.dirty = false;
    catalogData.version = snapshot.version;
    catalogData.updatedAt = snapshot.updatedAt;
    catalogData.updatedIp = snapshot.updatedIp;
    catalogData.logs = cloneJson(metaState.logs);
    saveMetaLocalState();
    syncGlobals();
  }

  function getPendingWorkspacePushBundle() {
    var extraAreaFiles = [];
    Object.keys(AREAS).forEach(function (ak) {
      if (ak === currentArea) return;
      try {
        var rawOther = localStorage.getItem(getStorageKey(ak));
        if (!rawOther) return;
        var parsedOther = JSON.parse(rawOther);
        if (!parsedOther || (!parsedOther._localDirty && !parsedOther._isNewWorkspace)) return;
        var aPaths = getAreaFilePaths(ak);
        var aMeta = AREAS[ak] || AREAS.MM;
        var isNew = Boolean(parsedOther._isNewWorkspace);
        var nowTs = parsedOther.updatedAt || new Date().toISOString();
        extraAreaFiles.push({
          area: ak,
          isNew: isNew,
          path: aPaths.systems,
          content: JSON.stringify({ version: parsedOther.version || catalogData.version || '1.1.0', updatedAt: nowTs, systems: parsedOther.systems || [] }, null, 2)
        });
        extraAreaFiles.push({
          area: ak,
          isNew: isNew,
          path: aPaths.members,
          content: JSON.stringify({ version: parsedOther.version || catalogData.version || '1.1.0', updatedAt: nowTs, organization: aMeta.org || 'IT Team', members: parsedOther.team || [] }, null, 2)
        });
        extraAreaFiles.push({
          area: ak,
          isNew: isNew,
          path: aPaths.categories,
          content: JSON.stringify({ categories: parsedOther.categories || [] }, null, 2)
        });
        extraAreaFiles.push({
          area: ak,
          isNew: isNew,
          path: aPaths.tags,
          content: JSON.stringify({ tags: parsedOther.tags || [] }, null, 2)
        });
      } catch (e) {}
    });

    var flagUploads = Object.keys(flagsState.uploads || {}).map(function (fname) {
      return flagsState.uploads[fname];
    }).filter(Boolean);

    return {
      extraAreaFiles: extraAreaFiles,
      flagUploads: flagUploads,
      deletedPaths: (customAreasState.deletedFiles || []).slice()
    };
  }

  function normalizeIconMatchKey(val) {
    var s = String(val || '').trim().replace(/^\.\//, '');
    if (!s) return '';
    if (s.indexOf('assets/icons/') === 0) return s.slice('assets/icons/'.length).toLowerCase();
    if (s.indexOf('/') === -1 && s.indexOf('\\') === -1) return s.toLowerCase();
    return s.toLowerCase();
  }

  function getIconUsages(iconPathOrName) {
    var targetKey = normalizeIconMatchKey(iconPathOrName);
    if (!targetKey) return [];
    var usages = [];
    Object.keys(AREAS).forEach(function (a) {
      var paths = getAreaFilePaths(a);
      var sysList = (a === currentArea) ? (catalogData.systems || []) : (allRegionSystemsByArea[a] || []);
      var memList = (a === currentArea) ? (catalogData.team || []) : (allRegionMembersByArea[a] || []);

      sysList.forEach(function (s) {
        if (!s) return;
        if (normalizeIconMatchKey(s.icon) === targetKey) {
          var sName = (s.name && s.name.en) || (typeof s.name === 'string' ? s.name : '') || s.id;
          usages.push({ kind: 'system', area: a, file: paths.systems, id: s.id, label: sName });
        }
      });

      memList.forEach(function (m) {
        if (!m) return;
        if (normalizeIconMatchKey(m.avatar) === targetKey) {
          var mLabel = m.nickname ? (m.nickname + ' (' + m.id + ')') : (m.name || m.id);
          usages.push({ kind: 'member', area: a, file: paths.members, id: m.id, label: mLabel });
        }
      });
    });
    return usages;
  }

  window.POUCHEN_ICONS = getIcons();

  window.POUCHEN_DATA_MANAGER = {
    loadData: loadData,
    switchArea: switchArea,
    getCurrentArea: getCurrentArea,
    getAvailableAreas: getAvailableAreas,
    getAreaMeta: getAreaMeta,
    createWorkspace: createWorkspace,
    updateCustomWorkspace: updateCustomWorkspace,
    deleteCustomWorkspace: deleteCustomWorkspace,
    resolveFlagSrc: resolveFlagSrc,
    getPendingWorkspacePushBundle: getPendingWorkspacePushBundle,
    getAreaFilePaths: getAreaFilePaths,
    getAllRegionMembers: getAllRegionMembers,
    getAllRegionTeams: getAllRegionTeams,
    getRegionMembers: getRegionMembers,
    getRegionSystems: getRegionSystems,
    fetchAllRegionMembers: fetchAllRegionMembers,
    fetchAllRegionSystems: fetchAllRegionSystems,
    loadIconsManifest: loadIconsManifest,
    getIcons: getIcons,
    getIconUsages: getIconUsages,
    resolveIconSrc: resolveIconSrc,
    validatePngUploadFile: validatePngUploadFile,
    MAX_PNG_UPLOAD_BYTES: MAX_PNG_UPLOAD_BYTES,
    uploadIconFiles: uploadIconFiles,
    deleteIconFile: deleteIconFile,
    exportIconsManifestJson: exportIconsManifestJson,
    getPendingIconChanges: getPendingIconChanges,
    clearPendingIconChanges: clearPendingIconChanges,
    syncIconsFromGitLab: syncIconsFromGitLab,
    loadUsers: loadUsers,
    getUsers: getUsers,
    isUsersInRepo: isUsersInRepo,
    exportUsersJson: exportUsersJson,
    isValidCustomBranch: isValidCustomBranch,
    getGitDiffSummary: getGitDiffSummary,
    getResolvedClientIp: getResolvedClientIp,
    incrementVersionNumber: incrementVersionNumber,
    summarizePendingAdjustments: summarizePendingAdjustments,
    preparePushMeta: preparePushMeta,
    applyPushedMeta: applyPushedMeta,
    getDefaultIpForArea: getDefaultIpForArea,
    isInternalIpv4: isInternalIpv4,
    getIpRegion: getIpRegion,
    setClientIp: setClientIp,
    detectLocalIp: detectLocalIp,
    reloadFromServer: reloadFromServer,
    discardChanges: reloadFromServer,
    markPushed: markPushed,
    persistData: persistData,
    resetToDefaults: resetToDefaults,
    replaceAllData: replaceAllData,
    updateSerial: updateSerial,
    reorderItems: reorderItems,
    renumberSerials: renumberSerials,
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
    deleteMember: deleteTeamMember,
    getGitLabConfig: getGitLabConfig,
    setWebhookUrl: setWebhookUrl,
    updateMeta: updateMeta,
    getRawData: getRawData,
    exportJson: exportJson,
    exportSystemsOnlyJson: exportSystemsOnlyJson,
    exportCategoriesJson: exportCategoriesJson,
    exportTagsJson: exportTagsJson,
    exportMetaJson: exportMetaJson,
    exportMembersJson: exportMembersJson
  };

  syncGlobals();
})();
