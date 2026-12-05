'use strict';

var fs = require('fs');
var path = require('path');
var http = require('http');
var https = require('https');
var env = require('./env');
var dbMod = require('./db');
var notify = require('./notify');
var gitlab = require('./gitlab');

var cfg = env.loadConfig();
var db = dbMod.createDb(cfg);

function normalizeIp(raw) {
  if (!raw) return '';
  var s = String(raw).split(',')[0].trim();
  if (s.indexOf('::ffff:') === 0) s = s.slice(7);
  if (s === '::1') s = '127.0.0.1';
  return s;
}

function getRequestIp(req) {
  var xff = req.headers['x-forwarded-for'];
  if (xff) return normalizeIp(xff);
  var realIp = req.headers['x-real-ip'];
  if (realIp) return normalizeIp(realIp);
  return normalizeIp(req.socket && req.socket.remoteAddress);
}

function applyCors(req, res) {
  var origin = req.headers.origin;
  if (cfg.corsOrigin === '*' || !cfg.corsOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  } else {
    res.setHeader('Access-Control-Allow-Origin', cfg.corsOrigin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Api-Key');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
}

function sendJson(res, status, data) {
  var body = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function readJsonBody(req) {
  return new Promise(function (resolve, reject) {
    var chunks = [];
    var total = 0;
    var MAX_BYTES = 10 * 1024 * 1024; // 10MB for icon uploads inside pending catalog
    req.on('data', function (chunk) {
      total += chunk.length;
      if (total > MAX_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', function () {
      var raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function handleFeedbackSubmission(submission, serverIp) {
  var record = Object.assign({}, submission, {
    serverSeenIp: serverIp,
    clientIp: submission.clientIp || serverIp || ''
  });

  return notify.deliverSubmissionWebhooks(cfg, record).then(function (delivery) {
    record.deliveryChannels = delivery.channels || [];
    record.deliveryStatus = delivery.ok
      ? 'delivered_backend'
      : (delivery.configured ? 'webhook_failed' : 'stored_only');

    var auditRec = {
      id: 'audit-' + record.id,
      eventType: record.kind === 'proposal' ? 'proposal_submit' : 'feedback_submit',
      area: record.area || 'MM',
      clientIp: record.clientIp,
      serverSeenIp: serverIp,
      actor: (record.payload && record.payload.contact) || 'anonymous',
      systemId: (record.payload && record.payload.system) || null,
      systemName: (record.payload && (record.payload.system || record.payload.name)) || null,
      action: record.deliveryStatus,
      entityType: record.kind || 'feedback',
      entityId: record.id,
      pageUrl: record.pageUrl || '',
      userAgent: record.userAgent || '',
      payload: record.payload || {},
      timestamp: record.timestamp || new Date().toISOString()
    };

    return Promise.all([
      db.saveFeedback(record),
      db.saveActivityLog(auditRec)
    ]).then(function (dbRes) {
      return {
        ok: delivery.ok,
        storedInDb: dbRes[0].db,
        stored: dbRes[0].stored,
        channels: delivery.channels,
        deliveryStatus: record.deliveryStatus
      };
    });
  });
}

function processPendingCatalogItem(item, serverIp) {
  var rec = Object.assign({}, item, {
    serverSeenIp: serverIp,
    clientIp: item.clientIp || serverIp || '',
    status: 'pending'
  });

  if (!cfg.autoPushGitLab || !cfg.gitlabToken) {
    return db.savePendingCatalog(rec).then(function (res) {
      return { id: rec.id, area: rec.area, pushedToGitLab: false, stored: res.stored, db: res.db };
    });
  }

  return gitlab.pushPendingToGitLab(cfg, rec).then(function (pushRes) {
    if (pushRes.pushed) {
      rec.status = 'pushed';
      rec.commitId = pushRes.commitId;
      rec.pushedAt = new Date().toISOString();
      rec.errorMessage = null;
    } else {
      rec.status = 'failed';
      rec.errorMessage = pushRes.reason || 'Push failed';
    }
    return db.savePendingCatalog(rec).then(function (dbRes) {
      var auditLog = {
        id: 'push-' + rec.id + '-' + Date.now(),
        eventType: 'admin_action',
        area: rec.area,
        clientIp: rec.clientIp,
        serverSeenIp: serverIp,
        actor: rec.actor || 'backend-auto-sync',
        action: pushRes.pushed ? 'backend_auto_push' : 'backend_auto_push_failed',
        entityType: 'gitlab',
        entityId: rec.area,
        payload: { commitId: pushRes.commitId || null, error: pushRes.reason || null, filesCount: (rec.files || []).length },
        timestamp: new Date().toISOString()
      };
      return db.saveActivityLog(auditLog).then(function () {
        return {
          id: rec.id,
          area: rec.area,
          pushedToGitLab: pushRes.pushed,
          commitId: pushRes.commitId || null,
          reason: pushRes.reason || null,
          stored: dbRes.stored,
          db: dbRes.db
        };
      });
    });
  });
}

function handleRequest(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (cfg.apiKey && req.headers['x-api-key'] !== cfg.apiKey) {
    return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
  }

  var urlPath = (req.url || '/').split('?')[0];
  var serverIp = getRequestIp(req);

  if (req.method === 'GET' && urlPath === '/') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end('<!doctype html><html><body style="font-family:system-ui;padding:24px;"><h2>Pouchen Link Portal Backend is running</h2><p>Database: ' + (db.isConnected() ? 'PostgreSQL connected' : 'Buffering to disk') + '</p><p>You can close this tab and return to the Link Portal.</p></body></html>');
    return;
  }

  if (req.method === 'GET' && urlPath === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      serverTime: new Date().toISOString(),
      dbConnected: db.isConnected(),
      pgInstalled: db.isPgAvailable(),
      autoPushGitLab: Boolean(cfg.autoPushGitLab && cfg.gitlabToken),
      webhookConfigured: {
        teams: Boolean(cfg.teamsWebhookUrl),
        telegram: Boolean(cfg.telegramBotToken && cfg.telegramChatId)
      },
      yourIp: serverIp
    });
  }

  if (req.method === 'GET' && urlPath === '/api/analytics/summary') {
    return db.getAnalyticsSummary()
      .then(function (summary) { sendJson(res, 200, summary); })
      .catch(function (err) { sendJson(res, 500, { ok: false, error: err.message }); });
  }

  if (req.method === 'POST' && urlPath === '/api/feedback') {
    return readJsonBody(req)
      .then(function (body) { return handleFeedbackSubmission(body, serverIp); })
      .then(function (result) { sendJson(res, 200, result); })
      .catch(function (err) { sendJson(res, 400, { ok: false, error: err.message }); });
  }

  if (req.method === 'POST' && urlPath === '/api/sync/batch') {
    return readJsonBody(req)
      .then(function (body) {
        var logs = Array.isArray(body.logs) ? body.logs : [];
        var feedbacks = Array.isArray(body.feedbacks) ? body.feedbacks : [];
        var pendingCatalogs = Array.isArray(body.pendingCatalogs) ? body.pendingCatalogs : [];

        var logPromises = logs.map(function (l) {
          var rec = Object.assign({}, l, {
            serverSeenIp: serverIp,
            clientIp: l.clientIp || serverIp || ''
          });
          return db.saveActivityLog(rec).then(function (r) { return { id: rec.id, ok: true, db: r.db }; });
        });

        var fbPromises = feedbacks.map(function (fb) {
          if (fb.needsWebhookDelivery) {
            return handleFeedbackSubmission(Object.assign({}, fb, { queuedOffline: true }), serverIp)
              .then(function (r) { return Object.assign({ id: fb.id }, r); });
          }
          var rec = Object.assign({}, fb, { serverSeenIp: serverIp, clientIp: fb.clientIp || serverIp || '' });
          return db.saveFeedback(rec).then(function (r) { return { id: fb.id, ok: true, storedInDb: r.db }; });
        });

        var catPromises = pendingCatalogs.map(function (cat) {
          return processPendingCatalogItem(cat, serverIp);
        });

        return Promise.all([
          Promise.all(logPromises),
          Promise.all(fbPromises),
          Promise.all(catPromises)
        ]).then(function (resArr) {
          sendJson(res, 200, {
            ok: true,
            dbConnected: db.isConnected(),
            syncedLogs: resArr[0],
            syncedFeedbacks: resArr[1],
            syncedCatalogs: resArr[2]
          });
        });
      })
      .catch(function (err) {
        sendJson(res, 400, { ok: false, error: err.message });
      });
  }

  if (req.method === 'POST' && urlPath === '/api/admin/push-pending') {
    return db.getPendingCatalogRows()
      .then(function (rows) {
        return Promise.all(rows.map(function (row) {
          return gitlab.pushPendingToGitLab(cfg, {
            id: row.id,
            area: row.area,
            actor: row.actor,
            clientIp: row.client_ipv4,
            serverSeenIp: row.server_seen_ip,
            files: row.files
          }).then(function (pushRes) {
            return db.savePendingCatalog({
              id: row.id,
              area: row.area,
              clientIp: row.client_ipv4,
              serverSeenIp: row.server_seen_ip,
              actor: row.actor,
              updatedAt: row.updated_at,
              status: pushRes.pushed ? 'pushed' : 'failed',
              commitId: pushRes.commitId || null,
              errorMessage: pushRes.reason || null,
              files: row.files,
              snapshot: row.snapshot,
              pushedAt: pushRes.pushed ? new Date().toISOString() : null
            }).then(function () {
              return { id: row.id, area: row.area, pushed: pushRes.pushed, commitId: pushRes.commitId, reason: pushRes.reason };
            });
          });
        }));
      })
      .then(function (results) { sendJson(res, 200, { ok: true, results: results }); })
      .catch(function (err) { sendJson(res, 500, { ok: false, error: err.message }); });
  }

  sendJson(res, 404, { ok: false, error: 'Not found' });
}

function start() {
  db.initSchema().then(function (ok) {
    console.log('[DB] PostgreSQL status:', ok ? 'Connected & Ready' : 'Offline/Buffering to disk');
  });

  // Periodically retry Postgres connection / flush disk queue every 60s
  setInterval(function () {
    if (!db.isConnected()) {
      db.initSchema();
    } else {
      db.flushFallbackQueue();
    }
  }, 60000);

  var server;
  var resolvedKey = cfg.sslKeyPath ? path.resolve(__dirname, cfg.sslKeyPath) : '';
  var resolvedCert = cfg.sslCertPath ? path.resolve(__dirname, cfg.sslCertPath) : '';
  if (cfg.httpsEnabled && resolvedKey && resolvedCert && fs.existsSync(resolvedKey) && fs.existsSync(resolvedCert)) {
    server = https.createServer({
      key: fs.readFileSync(resolvedKey),
      cert: fs.readFileSync(resolvedCert)
    }, handleRequest);
    server.listen(cfg.port, cfg.host, function () {
      console.log('[Backend] HTTPS listening on https://' + cfg.host + ':' + cfg.port);
    });
  } else {
    if (cfg.httpsEnabled) {
      console.warn('[Backend] HTTPS_ENABLED=true but SSL cert/key missing; falling back to HTTP.');
    }
    server = http.createServer(handleRequest);
    server.listen(cfg.port, cfg.host, function () {
      console.log('[Backend] HTTP listening on http://' + cfg.host + ':' + cfg.port);
    });
  }
}

start();
