'use strict';

var fs = require('fs');
var path = require('path');

var DATA_DIR = path.join(__dirname, 'data');
var FALLBACK_FILE = path.join(DATA_DIR, 'db_fallback_queue.jsonl');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function appendFallback(kind, record) {
  try {
    ensureDataDir();
    fs.appendFileSync(FALLBACK_FILE, JSON.stringify({ kind: kind, record: record }) + '\n', 'utf8');
  } catch (err) {
    console.error('[DB] Failed writing fallback queue:', err.message);
  }
}

function formatPgError(err) {
  if (!err) return 'Unknown error';
  if (err.message) return err.message;
  if (Array.isArray(err.errors) && err.errors.length > 0) {
    return err.errors.map(function (e) { return e.message || e.code || String(e); }).join('; ');
  }
  return err.code || String(err);
}

function buildPoolConfig(cfg, overrideDb) {
  var poolCfg = cfg.databaseUrl
    ? { connectionString: cfg.databaseUrl }
    : {
        host: cfg.pgHost,
        port: cfg.pgPort,
        user: cfg.pgUser,
        password: cfg.pgPassword,
        database: cfg.pgDatabase
      };
  if (overrideDb) {
    if (poolCfg.connectionString) {
      try {
        var u = new URL(poolCfg.connectionString);
        u.pathname = '/' + overrideDb;
        poolCfg.connectionString = u.toString();
      } catch (e) {}
    } else {
      poolCfg.database = overrideDb;
    }
  }
  if (cfg.pgSslMode === 'require') {
    poolCfg.ssl = { rejectUnauthorized: false };
  }
  poolCfg.connectionTimeoutMillis = 4000;
  poolCfg.idleTimeoutMillis = 30000;
  return poolCfg;
}

function getTargetDatabaseName(cfg) {
  if (cfg.databaseUrl) {
    try {
      var u = new URL(cfg.databaseUrl);
      var name = u.pathname.replace(/^\/+/, '');
      if (name) return name;
    } catch (e) {}
  }
  return cfg.pgDatabase || 'pouchen_link_portal';
}

function createDb(cfg) {
  var pool = null;
  var pgMod = null;
  var connected = false;
  var pgAvailable = false;

  try {
    pgMod = require('pg');
    pgAvailable = true;
    pool = new pgMod.Pool(buildPoolConfig(cfg));
    pool.on('error', function (err) {
      connected = false;
      console.warn('[DB] Postgres pool error:', formatPgError(err));
    });
  } catch (err) {
    console.warn('[DB] pg package not installed; buffering records to backend/data/db_fallback_queue.jsonl');
  }

  function ensureDatabaseExists() {
    if (!pgMod) return Promise.resolve(false);
    var targetDb = getTargetDatabaseName(cfg);
    if (!/^[a-zA-Z0-9_-]+$/.test(targetDb)) return Promise.resolve(false);
    var adminPool = new pgMod.Pool(buildPoolConfig(cfg, 'postgres'));
    return adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [targetDb])
      .then(function (res) {
        if (res.rows && res.rows.length > 0) return true;
        return adminPool.query('CREATE DATABASE "' + targetDb + '"').then(function () {
          console.log('[DB] Created PostgreSQL database:', targetDb);
          return true;
        });
      })
      .finally(function () {
        return adminPool.end().catch(function () {});
      });
  }

  function initSchema() {
    if (!pool) return Promise.resolve(false);
    var sql = [
      'CREATE TABLE IF NOT EXISTS activity_logs (',
      '  id TEXT PRIMARY KEY,',
      '  event_type TEXT NOT NULL,',
      '  area TEXT,',
      '  client_ipv4 TEXT,',
      '  server_seen_ip TEXT,',
      '  actor TEXT,',
      '  system_id TEXT,',
      '  system_name TEXT,',
      '  action TEXT,',
      '  entity_type TEXT,',
      '  entity_id TEXT,',
      '  page_url TEXT,',
      '  user_agent TEXT,',
      '  payload JSONB,',
      '  occurred_at TIMESTAMPTZ NOT NULL,',
      '  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
      ');',
      'CREATE INDEX IF NOT EXISTS idx_activity_logs_occurred ON activity_logs (occurred_at DESC);',
      'CREATE INDEX IF NOT EXISTS idx_activity_logs_ip ON activity_logs (client_ipv4);',
      'CREATE INDEX IF NOT EXISTS idx_activity_logs_type ON activity_logs (event_type);',
      'CREATE INDEX IF NOT EXISTS idx_activity_logs_sys ON activity_logs (system_id);',

      'CREATE TABLE IF NOT EXISTS feedback_submissions (',
      '  id TEXT PRIMARY KEY,',
      '  kind TEXT NOT NULL,',
      '  area TEXT,',
      '  client_ipv4 TEXT,',
      '  server_seen_ip TEXT,',
      '  title TEXT,',
      '  submission_type TEXT,',
      '  system_name TEXT,',
      '  system_url TEXT,',
      '  category TEXT,',
      '  tags JSONB,',
      '  message TEXT,',
      '  contact TEXT,',
      '  page_url TEXT,',
      '  delivery_status TEXT,',
      '  channels JSONB,',
      '  submitted_at TIMESTAMPTZ NOT NULL,',
      '  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
      ');',
      'CREATE INDEX IF NOT EXISTS idx_feedback_submitted ON feedback_submissions (submitted_at DESC);',

      'CREATE TABLE IF NOT EXISTS pending_catalog_pushes (',
      '  id TEXT PRIMARY KEY,',
      '  area TEXT NOT NULL,',
      '  client_ipv4 TEXT,',
      '  server_seen_ip TEXT,',
      '  actor TEXT,',
      '  updated_at TIMESTAMPTZ,',
      '  status TEXT NOT NULL DEFAULT \'pending\',',
      '  commit_id TEXT,',
      '  error_message TEXT,',
      '  files JSONB NOT NULL,',
      '  snapshot JSONB,',
      '  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),',
      '  pushed_at TIMESTAMPTZ',
      ');'
    ].join('\n');

    return pool.query(sql)
      .then(function () {
        connected = true;
        return flushFallbackQueue().then(function () { return true; });
      })
      .catch(function (err) {
        if (err && err.code === '3D000') {
          return ensureDatabaseExists()
            .then(function () { return pool.query(sql); })
            .then(function () {
              connected = true;
              return flushFallbackQueue().then(function () { return true; });
            })
            .catch(function (err2) {
              connected = false;
              console.warn('[DB] Postgres connection/schema init failed:', formatPgError(err2));
              return false;
            });
        }
        connected = false;
        console.warn('[DB] Postgres connection/schema init skipped (offline?):', formatPgError(err));
        return false;
      });
  }

  function insertActivityLogPg(rec) {
    var sql = [
      'INSERT INTO activity_logs (',
      '  id, event_type, area, client_ipv4, server_seen_ip, actor,',
      '  system_id, system_name, action, entity_type, entity_id,',
      '  page_url, user_agent, payload, occurred_at',
      ') VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15)',
      'ON CONFLICT (id) DO NOTHING'
    ].join(' ');
    var params = [
      String(rec.id || ('log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8))),
      String(rec.eventType || 'event'),
      rec.area || null,
      rec.clientIp || null,
      rec.serverSeenIp || null,
      rec.actor || null,
      rec.systemId || null,
      rec.systemName || null,
      rec.action || null,
      rec.entityType || null,
      rec.entityId || null,
      rec.pageUrl || null,
      rec.userAgent || null,
      JSON.stringify(rec.payload || {}),
      rec.timestamp || new Date().toISOString()
    ];
    return pool.query(sql, params);
  }

  function upsertFeedbackPg(rec) {
    var sql = [
      'INSERT INTO feedback_submissions (',
      '  id, kind, area, client_ipv4, server_seen_ip, title, submission_type,',
      '  system_name, system_url, category, tags, message, contact, page_url,',
      '  delivery_status, channels, submitted_at',
      ') VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16::jsonb,$17)',
      'ON CONFLICT (id) DO UPDATE SET',
      '  delivery_status = EXCLUDED.delivery_status,',
      '  channels = EXCLUDED.channels,',
      '  synced_at = NOW()'
    ].join(' ');
    var p = rec.payload || {};
    var params = [
      String(rec.id || ('fb-' + Date.now())),
      String(rec.kind || 'feedback'),
      rec.area || null,
      rec.clientIp || null,
      rec.serverSeenIp || null,
      rec.title || null,
      p.type || rec.kind || null,
      p.system || p.name || null,
      p.url || null,
      p.category || null,
      JSON.stringify(Array.isArray(p.tags) ? p.tags : []),
      p.message || p.description || '',
      p.contact || null,
      rec.pageUrl || null,
      rec.deliveryStatus || 'stored',
      JSON.stringify(Array.isArray(rec.deliveryChannels) ? rec.deliveryChannels : []),
      rec.timestamp || new Date().toISOString()
    ];
    return pool.query(sql, params);
  }

  function upsertPendingCatalogPg(rec) {
    var sql = [
      'INSERT INTO pending_catalog_pushes (',
      '  id, area, client_ipv4, server_seen_ip, actor, updated_at, status,',
      '  commit_id, error_message, files, snapshot, pushed_at',
      ') VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12)',
      'ON CONFLICT (id) DO UPDATE SET',
      '  status = EXCLUDED.status,',
      '  commit_id = COALESCE(EXCLUDED.commit_id, pending_catalog_pushes.commit_id),',
      '  error_message = EXCLUDED.error_message,',
      '  files = EXCLUDED.files,',
      '  snapshot = EXCLUDED.snapshot,',
      '  pushed_at = COALESCE(EXCLUDED.pushed_at, pending_catalog_pushes.pushed_at)'
    ].join(' ');
    var params = [
      String(rec.id),
      String(rec.area || 'MM'),
      rec.clientIp || null,
      rec.serverSeenIp || null,
      rec.actor || null,
      rec.updatedAt || new Date().toISOString(),
      rec.status || 'pending',
      rec.commitId || null,
      rec.errorMessage || null,
      JSON.stringify(Array.isArray(rec.files) ? rec.files : []),
      JSON.stringify(rec.snapshot || null),
      rec.pushedAt || null
    ];
    return pool.query(sql, params);
  }

  function saveActivityLog(rec, skipFallback) {
    if (!pool || !connected) {
      if (!skipFallback) appendFallback('log', rec);
      return Promise.resolve({ stored: 'fallback', db: false });
    }
    return insertActivityLogPg(rec)
      .then(function () { return { stored: 'postgres', db: true }; })
      .catch(function (err) {
        connected = false;
        if (!skipFallback) appendFallback('log', rec);
        return { stored: 'fallback', db: false, error: err.message };
      });
  }

  function saveFeedback(rec, skipFallback) {
    if (!pool || !connected) {
      if (!skipFallback) appendFallback('feedback', rec);
      return Promise.resolve({ stored: 'fallback', db: false });
    }
    return upsertFeedbackPg(rec)
      .then(function () { return { stored: 'postgres', db: true }; })
      .catch(function (err) {
        connected = false;
        if (!skipFallback) appendFallback('feedback', rec);
        return { stored: 'fallback', db: false, error: err.message };
      });
  }

  function savePendingCatalog(rec, skipFallback) {
    if (!pool || !connected) {
      if (!skipFallback) appendFallback('pending_catalog', rec);
      return Promise.resolve({ stored: 'fallback', db: false });
    }
    return upsertPendingCatalogPg(rec)
      .then(function () { return { stored: 'postgres', db: true }; })
      .catch(function (err) {
        connected = false;
        if (!skipFallback) appendFallback('pending_catalog', rec);
        return { stored: 'fallback', db: false, error: err.message };
      });
  }

  function getPendingCatalogRows() {
    if (!pool || !connected) return Promise.resolve([]);
    return pool.query("SELECT * FROM pending_catalog_pushes WHERE status = 'pending' ORDER BY created_at ASC")
      .then(function (r) { return r.rows || []; })
      .catch(function () { return []; });
  }

  function getAnalyticsSummary() {
    if (!pool || !connected) {
      return Promise.resolve({
        dbConnected: false,
        message: 'PostgreSQL is not connected. Buffered records (if any) reside in backend/data/db_fallback_queue.jsonl.'
      });
    }
    return Promise.all([
      pool.query("SELECT system_id, system_name, area, COUNT(*)::int AS clicks, MAX(occurred_at) AS last_clicked FROM activity_logs WHERE event_type = 'system_click' GROUP BY system_id, system_name, area ORDER BY clicks DESC LIMIT 50"),
      pool.query("SELECT COALESCE(NULLIF(client_ipv4,''), server_seen_ip) AS ipv4, COUNT(*)::int AS events, MAX(occurred_at) AS last_seen FROM activity_logs GROUP BY ipv4 ORDER BY events DESC LIMIT 50"),
      pool.query("SELECT id, event_type, area, client_ipv4, server_seen_ip, actor, action, entity_type, entity_id, occurred_at FROM activity_logs WHERE event_type IN ('admin_login','admin_action') ORDER BY occurred_at DESC LIMIT 50"),
      pool.query("SELECT id, kind, area, client_ipv4, server_seen_ip, title, system_name, contact, delivery_status, submitted_at FROM feedback_submissions ORDER BY submitted_at DESC LIMIT 50"),
      pool.query("SELECT id, area, client_ipv4, actor, status, commit_id, updated_at, pushed_at FROM pending_catalog_pushes ORDER BY created_at DESC LIMIT 30")
    ]).then(function (res) {
      return {
        dbConnected: true,
        topSystems: res[0].rows,
        activeIps: res[1].rows,
        recentAdminActions: res[2].rows,
        recentFeedbacks: res[3].rows,
        pendingCatalogPushes: res[4].rows
      };
    });
  }

  function flushFallbackQueue() {
    if (!pool || !connected || !fs.existsSync(FALLBACK_FILE)) return Promise.resolve(0);
    var content = fs.readFileSync(FALLBACK_FILE, 'utf8').trim();
    if (!content) return Promise.resolve(0);
    var lines = content.split(/\r?\n/);
    var remaining = [];
    var flushed = 0;

    return lines.reduce(function (chain, line) {
      return chain.then(function () {
        if (!line.trim()) return;
        var item;
        try { item = JSON.parse(line); } catch (e) { return; }
        var p;
        if (item.kind === 'log') p = saveActivityLog(item.record, true);
        else if (item.kind === 'feedback') p = saveFeedback(item.record, true);
        else if (item.kind === 'pending_catalog') p = savePendingCatalog(item.record, true);
        else return;
        return p.then(function (res) {
          if (res.db) flushed++;
          else remaining.push(line);
        });
      });
    }, Promise.resolve()).then(function () {
      if (remaining.length === 0) {
        try { fs.unlinkSync(FALLBACK_FILE); } catch (e) {}
      } else {
        fs.writeFileSync(FALLBACK_FILE, remaining.join('\n') + '\n', 'utf8');
      }
      if (flushed > 0) console.log('[DB] Flushed', flushed, 'buffered records into PostgreSQL.');
      return flushed;
    });
  }

  function isConnected() {
    return connected;
  }

  return {
    initSchema: initSchema,
    saveActivityLog: saveActivityLog,
    saveFeedback: saveFeedback,
    savePendingCatalog: savePendingCatalog,
    getPendingCatalogRows: getPendingCatalogRows,
    getAnalyticsSummary: getAnalyticsSummary,
    flushFallbackQueue: flushFallbackQueue,
    isConnected: isConnected,
    isPgAvailable: function () { return pgAvailable; }
  };
}

module.exports = { createDb: createDb };
