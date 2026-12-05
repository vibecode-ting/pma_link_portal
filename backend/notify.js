'use strict';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fetchWithTimeout(url, options, timeoutMs) {
  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, timeoutMs || 10000);
  options.signal = controller.signal;
  return fetch(url, options).finally(function () { clearTimeout(timer); });
}

function buildEnrichedFacts(submission) {
  var payload = submission.payload || {};
  var facts = Array.isArray(payload.facts) ? payload.facts.slice() : [];
  var ipDisplay = submission.clientIp || submission.serverSeenIp || 'Unknown';
  if (submission.clientIp && submission.serverSeenIp && submission.clientIp !== submission.serverSeenIp) {
    ipDisplay = submission.clientIp + ' (socket: ' + submission.serverSeenIp + ')';
  }
  var hasIpFact = facts.some(function (f) { return f && /ip/i.test(f.name); });
  if (!hasIpFact) {
    facts.push({ name: 'Client IPv4', value: ipDisplay });
  }
  var hasTimeFact = facts.some(function (f) { return f && /time/i.test(f.name); });
  if (!hasTimeFact) {
    facts.push({ name: 'Submitted At', value: submission.timestamp || new Date().toISOString() });
  }
  if (submission.queuedOffline) {
    facts.push({ name: 'Delivery Note', value: 'Synced from client IndexedDB queue after offline submission' });
  }
  return facts;
}

function sendTeams(webhookUrl, submission, facts) {
  var payload = submission.payload || {};
  var bodyText = payload.message || payload.description || 'No description provided.';
  var body = {
    title: submission.title || '[Link Portal Submission]',
    type: payload.type || submission.kind || 'submission',
    system: payload.system || payload.name || '',
    contact: payload.contact || '',
    clientIp: submission.clientIp || submission.serverSeenIp || '',
    message: bodyText,
    pageUrl: submission.pageUrl || '',
    timestamp: submission.timestamp || new Date().toISOString(),
    facts: facts,
    '@type': 'MessageCard',
    '@context': 'https://schema.org/extensions',
    summary: '[System Gallery] ' + (submission.title || 'Submission'),
    themeColor: '0B6BCB',
    sections: [{ facts: facts, text: bodyText }]
  };

  return fetchWithTimeout(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }, 10000).then(function (res) {
    if (res.ok || res.status === 200 || res.status === 202) {
      return { id: 'teams', ok: true, status: res.status };
    }
    throw new Error('Teams HTTP ' + res.status);
  });
}

function sendTelegram(botToken, chatId, submission, facts) {
  var payload = submission.payload || {};
  var bodyText = payload.message || payload.description || 'No description provided.';
  var lines = ['<b>[Pouchen System Gallery] ' + escapeHtml(submission.title || 'Submission') + '</b>', ''];
  facts.forEach(function (f) {
    lines.push('<b>' + escapeHtml(f.name) + ':</b> ' + escapeHtml(f.value));
  });
  lines.push('');
  lines.push(escapeHtml(bodyText));

  var endpoint = 'https://api.telegram.org/bot' + encodeURIComponent(botToken) + '/sendMessage';
  return fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      parse_mode: 'HTML',
      text: lines.join('\n')
    })
  }, 10000).then(function (res) {
    if (!res.ok) {
      return res.text().then(function (txt) {
        throw new Error('Telegram HTTP ' + res.status + ': ' + txt);
      });
    }
    return { id: 'telegram', ok: true, status: res.status };
  });
}

function deliverSubmissionWebhooks(cfg, submission) {
  var teamsUrl = cfg.teamsWebhookUrl || submission.teamsWebhookUrl || '';
  var tgToken = cfg.telegramBotToken || (submission.telegram && submission.telegram.botToken) || '';
  var tgChatId = cfg.telegramChatId || (submission.telegram && submission.telegram.chatId) || '';

  var facts = buildEnrichedFacts(submission);
  var tasks = [];
  var channelIds = [];

  if (teamsUrl) {
    channelIds.push('teams');
    tasks.push(sendTeams(teamsUrl, submission, facts));
  }
  if (tgToken && tgChatId) {
    channelIds.push('telegram');
    tasks.push(sendTelegram(tgToken, tgChatId, submission, facts));
  }

  if (tasks.length === 0) {
    return Promise.resolve({ ok: false, channels: [], configured: false });
  }

  return Promise.allSettled(tasks).then(function (results) {
    var channels = results.map(function (r, idx) {
      return r.status === 'fulfilled'
        ? r.value
        : { id: channelIds[idx], ok: false, error: (r.reason && r.reason.message) || 'Delivery failed' };
    });
    var anyOk = channels.some(function (c) { return c.ok; });
    return { ok: anyOk, channels: channels, configured: true };
  });
}

module.exports = {
  deliverSubmissionWebhooks: deliverSubmissionWebhooks
};
