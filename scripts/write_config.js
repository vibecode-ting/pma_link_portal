'use strict';

/**
 * Writes <targetDir>/config.js from environment variables (used by the GitHub Pages workflow).
 * Values are serialized with JSON.stringify so URLs with %, &, quotes etc. are always safe.
 *
 * Env: SYSTEM_GALLERY_WEBHOOK_URL, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
 *      GITLAB_URL, GITLAB_PROJECT_ID, GITLAB_BRANCH, GITHUB_RELAY_URL
 */

var fs = require('fs');
var path = require('path');

var targetDir = path.resolve(process.argv[2] || 'public');
var env = process.env;

var cfg = {
  teamsWebhookUrl: env.SYSTEM_GALLERY_WEBHOOK_URL || '',
  telegram: {
    botToken: env.TELEGRAM_BOT_TOKEN || '',
    chatId: env.TELEGRAM_CHAT_ID || ''
  },
  gitlab: {
    url: env.GITLAB_URL || 'https://pcggit.pouchen.com',
    projectId: env.GITLAB_PROJECT_ID || 'pmait/link_portal',
    branch: env.GITLAB_BRANCH || 'main'
  },
  githubRelayUrl: env.GITHUB_RELAY_URL || '',
  contactEmail: 'mpc.erp@pouchen.com.mm'
};

fs.mkdirSync(targetDir, { recursive: true });
fs.writeFileSync(path.join(targetDir, 'config.js'), 'window.POUCHEN_CONFIG=' + JSON.stringify(cfg) + ';\n', 'utf8');

console.log('[write_config] config.js written. teams=' + Boolean(cfg.teamsWebhookUrl) +
  ' telegram=' + Boolean(cfg.telegram.botToken && cfg.telegram.chatId) +
  ' relay=' + (cfg.githubRelayUrl || '(none)'));
