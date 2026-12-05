/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Feedback & System Proposal Submissions (Backend-Free)
 */

(function () {
  'use strict';

  var RATE_LIMIT_COUNT = 3;
  var RATE_LIMIT_WINDOW_MS = 30000; // 30 seconds
  var RATE_KEY = 'pouchen.submissions_ts';
  var CONTACT_STORAGE_KEY = 'pouchen.feedback_contact';

  var tabFeedback = document.getElementById('tabFeedback');
  var tabSubmit = document.getElementById('tabSubmit');
  var panelFeedback = document.getElementById('panelFeedback');
  var panelSubmit = document.getElementById('panelSubmit');
  var feedbackForm = document.getElementById('feedbackForm');
  var submitForm = document.getElementById('submitForm');
  var statusBox = document.getElementById('statusBox');
  var fbTypeInput = document.getElementById('fbType');
  var fbTypePills = document.getElementById('fbTypePills');
  var fbMessageInput = document.getElementById('fbMessage');
  var fbMessageCounter = document.getElementById('fbMessageCounter');
  var fbContactInput = document.getElementById('fbContact');
  var subContactInput = document.getElementById('subContact');

  function t(key, vars) {
    return window.POUCHEN_I18N ? window.POUCHEN_I18N.t(key, vars) : key;
  }

  function loadSavedContact() {
    try {
      return localStorage.getItem(CONTACT_STORAGE_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function saveContact(val) {
    var clean = String(val || '').trim();
    try {
      if (clean) localStorage.setItem(CONTACT_STORAGE_KEY, clean);
      else localStorage.removeItem(CONTACT_STORAGE_KEY);
    } catch (e) {}
    if (fbContactInput && fbContactInput.value !== val) fbContactInput.value = val;
    if (subContactInput && subContactInput.value !== val) subContactInput.value = val;
  }

  function setFeedbackType(typeVal) {
    var targetVal = typeVal || 'bug';
    if (fbTypeInput) fbTypeInput.value = targetVal;
    if (fbTypePills) {
      fbTypePills.querySelectorAll('.fb-type-pill').forEach(function (pill) {
        var isAct = pill.getAttribute('data-type') === targetVal;
        pill.classList.toggle('active', isAct);
        pill.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      });
    }
  }

  function updateMessageCounter() {
    if (!fbMessageCounter || !fbMessageInput) return;
    var len = (fbMessageInput.value || '').length;
    fbMessageCounter.textContent = len + ' / 1000';
    fbMessageCounter.classList.toggle('is-ready', len >= 10);
  }

  function syncRegionNotice() {
    var dm = window.POUCHEN_DATA_MANAGER;
    var area = (dm && dm.getCurrentArea) ? dm.getCurrentArea() : 'MM';
    var txt = t('feedback.disclaimer', { region: area });
    if (txt === 'feedback.disclaimer') {
      txt = 'Submissions are sent to the ' + area + ' IT team channel. Do not include passwords or customer data.';
    }
    var fbNote = document.getElementById('fbChannelNote');
    var subNote = document.getElementById('subChannelNote');
    if (fbNote) fbNote.textContent = txt;
    if (subNote) subNote.textContent = txt;
  }

  function getActiveWebhookUrl() {
    return window.POUCHEN_WEBHOOK_URL ||
      (window.POUCHEN_CONFIG ? window.POUCHEN_CONFIG.teamsWebhookUrl : '');
  }

  function checkRateLimit() {
    try {
      var now = Date.now();
      var raw = localStorage.getItem(RATE_KEY);
      var timestamps = raw ? JSON.parse(raw) : [];
      timestamps = timestamps.filter(function (ts) {
        return now - ts < RATE_LIMIT_WINDOW_MS;
      });
      if (timestamps.length >= RATE_LIMIT_COUNT) {
        return false;
      }
      timestamps.push(now);
      localStorage.setItem(RATE_KEY, JSON.stringify(timestamps));
      return true;
    } catch (e) {
      return true;
    }
  }

  function switchTab(target) {
    var isFeedback = target === 'feedback';
    if (tabFeedback && tabSubmit && panelFeedback && panelSubmit) {
      tabFeedback.setAttribute('aria-selected', isFeedback ? 'true' : 'false');
      tabSubmit.setAttribute('aria-selected', isFeedback ? 'false' : 'true');
      tabFeedback.classList.toggle('active', isFeedback);
      tabSubmit.classList.toggle('active', !isFeedback);
      panelFeedback.hidden = !isFeedback;
      panelSubmit.hidden = isFeedback;
    }
    if (feedbackForm) feedbackForm.hidden = false;
    if (submitForm) submitForm.hidden = false;
    if (statusBox) {
      statusBox.hidden = true;
      statusBox.innerHTML = '';
    }
  }

  function sendWithTimeout(url, options, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var controller = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error('Request timed out'));
      }, timeoutMs || 10000);

      if (controller) {
        options.signal = controller.signal;
      }

      fetch(url, options)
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

  function sendToWebhook(webhookUrl, title, facts, bodyText, meta) {
    // Dual payload: Flat JSON for Power Automate triggers + MessageCard schema for Teams connectors
    var payload = {
      title: title,
      type: meta && meta.type ? meta.type : 'submission',
      system: meta && meta.system ? meta.system : '',
      contact: meta && meta.contact ? meta.contact : '',
      message: bodyText,
      pageUrl: window.location.href,
      timestamp: new Date().toISOString(),
      facts: facts,
      // Teams MessageCard compatibility
      '@type': 'MessageCard',
      '@context': 'https://schema.org/extensions',
      summary: '[System Gallery] ' + title,
      themeColor: '0B6BCB',
      sections: [
        {
          facts: facts,
          text: bodyText
        }
      ]
    };

    var bodyStr = JSON.stringify(payload);
    return sendWithTimeout(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyStr
    }).then(function (res) {
      if (res.ok || res.status === 200 || res.status === 202) return res;
      throw new Error('HTTP ' + res.status);
    }).catch(function (err) {
      if (err && err.message && err.message.indexOf('HTTP ') === 0) throw err;
      // Fallback: no explicit Content-Type → text/plain;charset=UTF-8 (simple request, no preflight)
      // This always reaches the server even from cross-origin GitLab Pages
      return sendWithTimeout(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        body: bodyStr
      });
    });
  }

  function sendToTelegram(botToken, chatId, title, facts, bodyText) {
    var lines = [
      '<b>[Pouchen System Gallery] ' + escapeHtml(title) + '</b>',
      ''
    ];
    facts.forEach(function (f) {
      lines.push('<b>' + escapeHtml(f.name) + ':</b> ' + escapeHtml(f.value));
    });
    lines.push('');
    lines.push(escapeHtml(bodyText));

    var payload = {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: lines.join('\n')
    };

    var endpoint = 'https://api.telegram.org/bot' + botToken + '/sendMessage';
    return sendWithTimeout(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (txt) {
          throw new Error('Telegram HTTP ' + res.status + ': ' + txt);
        });
      }
      return res;
    });
  }

  function escapeHtml(str) {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function showStatus(options) {
    if (!statusBox) return;
    statusBox.hidden = false;
    statusBox.className = 'status-box ' + (options.type || 'info');

    var html = '<div class="status-content">';
    if (options.icon) {
      html += '<div class="status-icon">' + options.icon + '</div>';
    }
    html += '<div>';
    if (options.title) {
      html += '<h3 class="status-title">' + escapeHtml(options.title) + '</h3>';
    }
    if (options.message) {
      html += '<p class="status-desc">' + options.message + '</p>';
    }
    if (options.actions) {
      html += '<div class="status-actions">' + options.actions + '</div>';
    }
    html += '</div></div>';

    statusBox.innerHTML = html;
    statusBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    var resetBtn = statusBox.querySelector('.btn-reset-form');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        statusBox.hidden = true;
        statusBox.innerHTML = '';
        var savedContact = loadSavedContact();
        if (panelFeedback && !panelFeedback.hidden && feedbackForm) {
          feedbackForm.reset();
          setFeedbackType('bug');
          updateMessageCounter();
          if (fbContactInput && savedContact) fbContactInput.value = savedContact;
          feedbackForm.hidden = false;
        }
        if (panelSubmit && !panelSubmit.hidden && submitForm) {
          submitForm.reset();
          if (subContactInput && savedContact) subContactInput.value = savedContact;
          submitForm.hidden = false;
        }
      });
    }
  }

  function showDeliveryPopup(opts) {
    var existing = document.getElementById('deliveryPopupBackdrop');
    if (existing) existing.remove();

    var isOk = !!opts.ok;
    var channels = opts.channels || [];
    var email = (window.POUCHEN_CONFIG && window.POUCHEN_CONFIG.contactEmail) || 'mpc.erp@pouchen.com.mm';

    var channelsHtml = '';
    if (channels.length > 0) {
      channelsHtml = '<div class="delivery-channels-list">';
      channels.forEach(function (ch) {
        var label = ch.id === 'teams' ? t('popup.channel.teams') : (ch.id === 'telegram' ? t('popup.channel.telegram') : ch.id);
        channelsHtml += '<span class="delivery-channel-pill ' + (ch.ok ? 'ok' : 'fail') + '">' +
          (ch.ok ? '✓ ' : '✕ ') + escapeHtml(label) + '</span>';
      });
      channelsHtml += '</div>';
    }

    var actionsHtml = '';
    if (!isOk && opts.mailSubject !== undefined) {
      var mailtoUrl = 'mailto:' + encodeURIComponent(email) +
        '?subject=' + encodeURIComponent(opts.mailSubject) +
        '&body=' + encodeURIComponent(opts.mailBody || '');
      actionsHtml += '<a href="' + mailtoUrl + '" class="btn btn-primary" id="popupOpenMailBtn">' +
        escapeHtml(t('popup.btn.openMail')) + '</a>';
    }
    actionsHtml += '<button type="button" class="btn ' + (isOk ? 'btn-primary' : 'btn-ghost') + '" id="popupCloseBtn">' +
      escapeHtml(t('popup.btn.close')) + '</button>';

    var statusSvg = isOk
      ? '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
      : '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';

    var backdrop = document.createElement('div');
    backdrop.id = 'deliveryPopupBackdrop';
    backdrop.className = 'delivery-popup-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.innerHTML =
      '<div class="delivery-popup-card ' + (isOk ? 'is-success' : 'is-warning') + '">' +
      '  <div class="delivery-popup-icon">' + statusSvg + '</div>' +
      '  <h3 class="delivery-popup-title">' + escapeHtml(isOk ? t('popup.success.title') : t('popup.warning.title')) + '</h3>' +
      '  <p class="delivery-popup-desc">' + escapeHtml(isOk ? t('popup.success.desc') : t('popup.warning.desc')) +
      (!isOk ? ' <br><strong>' + escapeHtml(email) + '</strong>' : '') + '</p>' +
      channelsHtml +
      '  <div class="delivery-popup-actions">' + actionsHtml + '</div>' +
      '</div>';

    document.body.appendChild(backdrop);

    function closePopup() {
      if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    }

    var closeBtn = backdrop.querySelector('#popupCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closePopup);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closePopup();
    });
    var mailBtn = backdrop.querySelector('#popupOpenMailBtn');
    if (mailBtn) {
      mailBtn.addEventListener('click', function () {
        setTimeout(closePopup, 300);
      });
    }
  }

  window.POUCHEN_DELIVERY_POPUP = showDeliveryPopup;

  function renderFallbackMailto(subject, bodyText) {
    var email = (window.POUCHEN_CONFIG && window.POUCHEN_CONFIG.contactEmail) || 'mpc.erp@pouchen.com.mm';
    var mailtoUrl = 'mailto:' + encodeURIComponent(email) +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(bodyText);

    var actionsHtml = '<a href="' + mailtoUrl + '" class="btn btn-primary">' +
      escapeHtml(t('status.sendMail')) + '</a> ' +
      '<button type="button" class="btn btn-ghost btn-reset-form">' +
      escapeHtml(t('status.submitAnother')) + '</button>';

    showStatus({
      type: 'warning',
      title: t('status.fallbackTitle'),
      message: t('status.fallbackDesc') + ' <strong>' + escapeHtml(email) + '</strong>',
      actions: actionsHtml
    });
  }

  function getClientIpLabel() {
    if (window.POUCHEN_DETECTED_IP) return String(window.POUCHEN_DETECTED_IP).trim();
    try {
      return (localStorage.getItem('pouchen_client_ip') || '').trim() || 'Not detected';
    } catch (e) {
      return 'Not detected';
    }
  }

  function deliverSubmissionWithBackendAndFallback(opts) {
    var form = opts.form;
    var btn = opts.submitBtn;
    var textSpan = btn ? btn.querySelector('.btn-text') : null;
    var submission = opts.submission;
    var webhookUrl = opts.webhookUrl;
    var tg = opts.telegram || {};
    var hasTelegram = Boolean(tg.botToken && tg.chatId);

    function restoreBtn() {
      if (btn) btn.disabled = false;
      if (textSpan) textSpan.textContent = opts.submitLabel;
    }

    if (btn) btn.disabled = true;
    if (textSpan) textSpan.textContent = opts.submittingLabel;

    var syncApi = window.POUCHEN_SYNC;
    var backendAttempt = (syncApi && syncApi.deliverFeedbackViaBackend)
      ? syncApi.deliverFeedbackViaBackend(submission)
      : Promise.resolve({ handledByBackend: false, record: null });

    backendAttempt.then(function (backendRes) {
      var recId = backendRes && backendRes.record ? backendRes.record.id : null;
      if (backendRes && backendRes.handledByBackend) {
        if (backendRes.ok) {
          restoreBtn();
          form.hidden = true;
          var bChannels = backendRes.channels || [];
          showStatus({
            type: 'success',
            title: t('status.success.general'),
            message: opts.buildSuccessMessage(bChannels),
            actions: '<button type="button" class="btn btn-primary btn-reset-form">' + t('status.submitAnother') + '</button>'
          });
          showDeliveryPopup({ ok: true, channels: bChannels });
          return;
        }
        // Backend saved to DB, but backend webhooks failed/unconfigured; fall back if no client channels
        if (!webhookUrl && !hasTelegram) {
          restoreBtn();
          form.hidden = true;
          renderFallbackMailto(opts.mailSubject, opts.mailBody);
          showDeliveryPopup({ ok: false, channels: backendRes.channels || [], mailSubject: opts.mailSubject, mailBody: opts.mailBody });
          return;
        }
      }

      if (!webhookUrl && !hasTelegram) {
        restoreBtn();
        form.hidden = true;
        if (syncApi && syncApi.markFeedbackDeliveryState && recId) {
          syncApi.markFeedbackDeliveryState(recId, [], 'fallback_email', true);
        }
        renderFallbackMailto(opts.mailSubject, opts.mailBody);
        showDeliveryPopup({ ok: false, channels: [], mailSubject: opts.mailSubject, mailBody: opts.mailBody });
        return;
      }

      var deliveries = [];
      var channelIds = [];
      if (webhookUrl) {
        channelIds.push('teams');
        deliveries.push(sendToWebhook(webhookUrl, opts.directWebhookTitle, opts.directFacts, opts.directBodyText, opts.directMeta).then(function () { return 'teams'; }));
      }
      if (hasTelegram) {
        channelIds.push('telegram');
        deliveries.push(sendToTelegram(tg.botToken, tg.chatId, opts.directWebhookTitle, opts.directFacts, opts.directBodyText).then(function () { return 'telegram'; }));
      }

      Promise.allSettled(deliveries).then(function (results) {
        restoreBtn();
        var channelStatuses = results.map(function (r, idx) {
          return { id: channelIds[idx], ok: r.status === 'fulfilled' };
        });
        var anyOk = channelStatuses.some(function (c) { return c.ok; });

        if (syncApi && syncApi.markFeedbackDeliveryState && recId) {
          syncApi.markFeedbackDeliveryState(recId, channelStatuses, anyOk ? 'delivered_client' : 'fallback_email', !anyOk);
        }

        if (anyOk) {
          form.hidden = true;
          showStatus({
            type: 'success',
            title: t('status.success.general'),
            message: opts.buildSuccessMessage(channelStatuses),
            actions: '<button type="button" class="btn btn-primary btn-reset-form">' + t('status.submitAnother') + '</button>'
          });
          showDeliveryPopup({ ok: true, channels: channelStatuses });
        } else {
          form.hidden = true;
          renderFallbackMailto(opts.mailSubject, opts.mailBody);
          showDeliveryPopup({ ok: false, channels: channelStatuses, mailSubject: opts.mailSubject, mailBody: opts.mailBody });
        }
      });
    });
  }

  function handleFeedbackSubmit(e) {
    e.preventDefault();
    var form = feedbackForm;
    var typeEl = form.querySelector('#fbType');
    var systemEl = form.querySelector('#fbSystem');
    var messageEl = form.querySelector('#fbMessage');
    var contactEl = form.querySelector('#fbContact');
    var hpEl = form.querySelector('input[name="company_url"]');
    var btn = form.querySelector('#fbSubmit');

    // Honeypot check
    if (hpEl && hpEl.value.trim() !== '') {
      form.hidden = true;
      showStatus({
        type: 'success',
        title: t('status.success.general'),
        actions: '<button type="button" class="btn btn-primary btn-reset-form">' + t('status.submitAnother') + '</button>'
      });
      return;
    }

    var message = (messageEl ? messageEl.value : '').trim();
    if (message.length < 10) {
      alert(t('status.errorMessageLen'));
      if (messageEl) messageEl.focus();
      return;
    }

    if (!checkRateLimit()) {
      alert(t('status.rateLimit'));
      return;
    }

    var type = typeEl ? typeEl.value : 'bug';
    var system = systemEl ? systemEl.value : '';
    var contact = contactEl ? contactEl.value.trim() : '';
    if (contact) saveContact(contact);

    var typeMap = {
      bug: 'Bug Report',
      idea: 'Improvement',
      broken: 'Broken Link / Access',
      other: 'Other'
    };
    var typeLabel = typeMap[type] || 'Feedback';
    var dm = window.POUCHEN_DATA_MANAGER;
    var curRegion = (dm && dm.getCurrentArea) ? dm.getCurrentArea() : 'MM';
    var submittedAt = new Date().toISOString();
    var clientIp = getClientIpLabel();
    var title = '[' + curRegion + ' ' + typeLabel + ']' + (system ? ' (' + system + ')' : '');

    var facts = [
      { name: 'Region', value: curRegion },
      { name: 'Submission Type', value: typeLabel },
      { name: 'Related System', value: system || 'None / General' },
      { name: 'Contact', value: contact || 'Not provided' },
      { name: 'Client IPv4', value: clientIp },
      { name: 'Submitted At', value: submittedAt },
      { name: 'Page URL', value: window.location.href }
    ];

    var config = window.POUCHEN_CONFIG || {};
    var webhookUrl = getActiveWebhookUrl();
    var tg = config.telegram || {};

    var mailSubject = '[System Gallery Feedback] ' + title;
    var mailBody = 'Type: ' + typeLabel + '\n' +
      'System: ' + (system || 'General') + '\n' +
      'Contact: ' + (contact || 'N/A') + '\n' +
      'Client IPv4: ' + clientIp + '\n' +
      'Submitted At: ' + submittedAt + '\n\n' +
      'Message:\n' + message;

    deliverSubmissionWithBackendAndFallback({
      form: form,
      submitBtn: btn,
      submittingLabel: t('feedback.submitting'),
      submitLabel: t('feedback.submit'),
      webhookUrl: webhookUrl,
      telegram: tg,
      mailSubject: mailSubject,
      mailBody: mailBody,
      directWebhookTitle: title,
      directFacts: facts,
      directBodyText: message,
      directMeta: { type: type, system: system, contact: contact },
      submission: {
        kind: 'feedback',
        area: curRegion,
        timestamp: submittedAt,
        clientIp: clientIp === 'Not detected' ? '' : clientIp,
        title: title,
        teamsWebhookUrl: webhookUrl || '',
        telegram: tg,
        payload: {
          type: type,
          typeLabel: typeLabel,
          system: system,
          message: message,
          contact: contact,
          facts: facts
        }
      },
      buildSuccessMessage: function (channels) {
        var okIds = channels.filter(function (c) { return c.ok; }).map(function (c) { return c.id; });
        if (okIds.indexOf('teams') !== -1 && okIds.indexOf('telegram') !== -1) return t('status.success.both');
        if (okIds.indexOf('teams') !== -1) return t('status.success.teams');
        if (okIds.indexOf('telegram') !== -1) return t('status.success.telegram');
        return t('status.success.general');
      }
    });
  }

  function handleSubmitProposal(e) {
    e.preventDefault();
    var form = submitForm;
    var nameEl = form.querySelector('#subName');
    var urlEl = form.querySelector('#subUrl');
    var catEl = form.querySelector('#subCategory');
    var tagsEl = form.querySelector('#subTags');
    var descEl = form.querySelector('#subDesc');
    var contactEl = form.querySelector('#subContact');
    var hpEl = form.querySelector('input[name="company_url"]');
    var btn = form.querySelector('#subSubmitBtn');

    if (hpEl && hpEl.value.trim() !== '') {
      form.hidden = true;
      showStatus({
        type: 'success',
        title: t('status.success.general'),
        actions: '<button type="button" class="btn btn-primary btn-reset-form">' + t('status.submitAnother') + '</button>'
      });
      return;
    }

    var name = (nameEl ? nameEl.value : '').trim();
    var url = (urlEl ? urlEl.value : '').trim();
    var category = catEl ? catEl.value : '';

    if (!name || !url || !category) {
      alert(t('status.errorRequired'));
      return;
    }

    if (!/^https?:\/\//i.test(url)) {
      alert(t('status.errorUrl'));
      if (urlEl) urlEl.focus();
      return;
    }

    if (!checkRateLimit()) {
      alert(t('status.rateLimit'));
      return;
    }

    var selectedTags = [];
    if (tagsEl) {
      Array.from(tagsEl.selectedOptions).forEach(function (opt) {
        selectedTags.push(opt.value);
      });
    }

    var description = descEl ? descEl.value.trim() : '';
    var contact = contactEl ? contactEl.value.trim() : '';
    if (contact) saveContact(contact);
    var dmProp = window.POUCHEN_DATA_MANAGER;
    var curRegionProp = (dmProp && dmProp.getCurrentArea) ? dmProp.getCurrentArea() : 'MM';
    var submittedAt = new Date().toISOString();
    var clientIp = getClientIpLabel();
    var title = '[' + curRegionProp + ' New System Proposal] ' + name;

    var facts = [
      { name: 'Region', value: curRegionProp },
      { name: 'System Name', value: name },
      { name: 'URL', value: url },
      { name: 'Category', value: category },
      { name: 'Tags', value: selectedTags.join(', ') || 'None' },
      { name: 'Contact', value: contact || 'Not provided' },
      { name: 'Client IPv4', value: clientIp },
      { name: 'Submitted At', value: submittedAt }
    ];

    var config = window.POUCHEN_CONFIG || {};
    var webhookUrl = getActiveWebhookUrl();
    var tg = config.telegram || {};

    var mailSubject = '[New System Proposal] ' + name;
    var mailBody = 'System Name: ' + name + '\n' +
      'URL: ' + url + '\n' +
      'Category: ' + category + '\n' +
      'Tags: ' + selectedTags.join(', ') + '\n' +
      'Contact: ' + (contact || 'N/A') + '\n' +
      'Client IPv4: ' + clientIp + '\n' +
      'Submitted At: ' + submittedAt + '\n\n' +
      'Description:\n' + (description || 'N/A');

    deliverSubmissionWithBackendAndFallback({
      form: form,
      submitBtn: btn,
      submittingLabel: t('submit.submitting'),
      submitLabel: t('submit.submit'),
      webhookUrl: webhookUrl,
      telegram: tg,
      mailSubject: mailSubject,
      mailBody: mailBody,
      directWebhookTitle: title,
      directFacts: facts,
      directBodyText: description || 'No description provided.',
      directMeta: { type: 'proposal', system: name, contact: contact },
      submission: {
        kind: 'proposal',
        area: curRegionProp,
        timestamp: submittedAt,
        clientIp: clientIp === 'Not detected' ? '' : clientIp,
        title: title,
        teamsWebhookUrl: webhookUrl || '',
        telegram: tg,
        payload: {
          type: 'proposal',
          name: name,
          url: url,
          category: category,
          tags: selectedTags,
          description: description,
          contact: contact,
          facts: facts
        }
      },
      buildSuccessMessage: function () {
        return t('submit.disclaimer');
      }
    });
  }

  function init() {
    if (tabFeedback) {
      tabFeedback.addEventListener('click', function () {
        switchTab('feedback');
        if (window.location.hash.indexOf('#/feedback') === 0) {
          history.replaceState(null, '', '#/feedback');
        }
      });
    }
    if (tabSubmit) {
      tabSubmit.addEventListener('click', function () {
        switchTab('submit');
        if (window.location.hash.indexOf('#/feedback') === 0) {
          history.replaceState(null, '', '#/feedback?tab=propose');
        }
      });
    }
    if (fbTypePills) {
      fbTypePills.querySelectorAll('.fb-type-pill').forEach(function (pill) {
        pill.addEventListener('click', function () {
          setFeedbackType(this.getAttribute('data-type'));
        });
      });
    }
    if (fbMessageInput) {
      fbMessageInput.addEventListener('input', updateMessageCounter);
      updateMessageCounter();
    }
    var savedContact = loadSavedContact();
    if (fbContactInput) {
      if (savedContact && !fbContactInput.value) fbContactInput.value = savedContact;
      fbContactInput.addEventListener('input', function () { saveContact(this.value); });
    }
    if (subContactInput) {
      if (savedContact && !subContactInput.value) subContactInput.value = savedContact;
      subContactInput.addEventListener('input', function () { saveContact(this.value); });
    }
    syncRegionNotice();
    window.addEventListener('pouchen:areachange', syncRegionNotice);
    window.addEventListener('pouchen:datachange', syncRegionNotice);
    window.addEventListener('pouchen:localechange', syncRegionNotice);
    if (feedbackForm) {
      feedbackForm.addEventListener('submit', handleFeedbackSubmit);
    }
    if (submitForm) {
      submitForm.addEventListener('submit', handleSubmitProposal);
    }
  }

  window.POUCHEN_FEEDBACK = {
    init: init,
    switchTab: switchTab,
    setType: setFeedbackType,
    syncRegionNotice: syncRegionNotice
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
