'use strict';

var fs = require('fs');
var path = require('path');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  var lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  lines.forEach(function (line) {
    var trimmed = line.trim();
    if (!trimmed || trimmed.charAt(0) === '#') return;
    var eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) return;
    var key = trimmed.slice(0, eqIdx).trim();
    var val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  });
}

function loadConfig() {
  parseEnvFile(path.join(__dirname, '.env'));
  parseEnvFile(path.join(__dirname, '..', '.env'));

  return {
    host: process.env.HOST || '0.0.0.0',
    port: Number(process.env.PORT || 3847),
    corsOrigin: process.env.CORS_ORIGIN || '*',
    httpsEnabled: String(process.env.HTTPS_ENABLED || '').toLowerCase() === 'true',
    sslKeyPath: process.env.SSL_KEY_PATH || '',
    sslCertPath: process.env.SSL_CERT_PATH || '',
    apiKey: process.env.BACKEND_API_KEY || '',

    databaseUrl: process.env.DATABASE_URL || '',
    pgHost: process.env.PGHOST || 'localhost',
    pgPort: Number(process.env.PGPORT || 5432),
    pgUser: process.env.PGUSER || 'postgres',
    pgPassword: process.env.PGPASSWORD || '',
    pgDatabase: process.env.PGDATABASE || 'pouchen_link_portal',
    pgSslMode: process.env.PGSSLMODE || 'disable',

    teamsWebhookUrl: process.env.TEAMS_WEBHOOK_URL || '',
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
    telegramChatId: process.env.TELEGRAM_CHAT_ID || '',

    autoPushGitLab: String(process.env.AUTO_PUSH_GITLAB || '').toLowerCase() === 'true',
    gitlabUrl: (process.env.GITLAB_URL || 'https://pcggit.pouchen.com').replace(/\/+$/, ''),
    gitlabProjectId: process.env.GITLAB_PROJECT_ID || 'pmait/link_portal',
    gitlabBranch: process.env.GITLAB_BRANCH || 'main',
    gitlabToken: process.env.GITLAB_TOKEN || ''
  };
}

module.exports = { loadConfig: loadConfig };
