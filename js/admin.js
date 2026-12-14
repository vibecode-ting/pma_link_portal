/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Admin Panel & Dynamic Management Controller (Standalone Fullscreen & Modal)
 * Shortcut: Ctrl + Alt + L
 * Route: #/admin
 * Auth: Verifies PBKDF2-SHA256 salted hashes from data/user.json
 */

(function () {
  'use strict';

  var AUTH_KEY = 'pouchen.admin_auth';
  var AUTH_USER_KEY = 'pouchen.admin_user';
  var loginModal = null;
  var currentTab = 'systems';

  function postWebhook(url, payload) {
    var bodyStr = JSON.stringify(payload);
    // Try CORS JSON first (works on localhost). On network/CORS error, fall back
    // to a no-cors simple POST (no Content-Type header = browser default text/plain;charset=UTF-8
    // which satisfies CORS simple-request rules — no preflight, always reaches the server).
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyStr
    }).then(function (res) {
      if (res.ok || res.status === 200 || res.status === 202) {
        return { mode: 'cors', status: res.status };
      }
      throw new Error('HTTP ' + res.status);
    }).catch(function (err) {
      if (err && err.message && err.message.indexOf('HTTP ') === 0) throw err;
      // No explicit Content-Type → browser sends text/plain;charset=UTF-8 by default
      // = simple CORS request = no OPTIONS preflight = always goes through
      return fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        body: bodyStr
      }).then(function () {
        return { mode: 'no-cors', status: 0 };
      });
    });
  }

  function isAuthenticated() {
    try {
      return sessionStorage.getItem(AUTH_KEY) === 'true';
    } catch (e) {
      return false;
    }
  }

  function getCurrentUser() {
    try {
      var raw = sessionStorage.getItem(AUTH_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setCurrentUser(userObj) {
    try {
      if (userObj) {
        sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(userObj));
      } else {
        sessionStorage.removeItem(AUTH_USER_KEY);
      }
    } catch (e) {}
  }

  function setAuthenticated(val) {
    try {
      if (val) {
        sessionStorage.setItem(AUTH_KEY, 'true');
      } else {
        sessionStorage.removeItem(AUTH_KEY);
        sessionStorage.removeItem(AUTH_USER_KEY);
      }
    } catch (e) {}
  }

  function isTestRestrictedUser() {
    var u = getCurrentUser();
    if (!u) return false;
    var uname = String(u.username || '').trim().toLowerCase();
    var role = String(u.role || '').trim().toLowerCase();
    return uname === 'test' || role === 'editor';
  }

  function isSuperAdminUser() {
    var u = getCurrentUser();
    if (!u) return false;
    return String(u.role || '').trim().toLowerCase() === 'superadmin';
  }

  function escapeHtml(str) {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function t(key, fallback) {
    if (window.POUCHEN_I18N && typeof window.POUCHEN_I18N.t === 'function') {
      return window.POUCHEN_I18N.t(key, fallback);
    }
    return fallback !== undefined ? fallback : key;
  }

  /* ==========================================================================
     LOGIN MODAL
     ========================================================================== */

  /* ==========================================================================
     UNIFORM SVG ICONS HELPER (16px / Lucide Style)
     ========================================================================== */

  function adminSvg(name, size, extraClass) {
    size = size || 16;
    var cls = extraClass ? ' class="' + extraClass + '"' : '';
    var attr = 'width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + cls + ' aria-hidden="true"';
    switch (name) {
      case 'box':
        return '<svg ' + attr + '><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>';
      case 'users':
        return '<svg ' + attr + '><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
      case 'folder':
        return '<svg ' + attr + '><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>';
      case 'tag':
        return '<svg ' + attr + '><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>';
      case 'rocket':
        return '<svg ' + attr + '><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>';
      case 'download':
        return '<svg ' + attr + '><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
      case 'upload':
        return '<svg ' + attr + '><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>';
      case 'file-spreadsheet':
        return '<svg ' + attr + '><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/></svg>';
      case 'settings':
        return '<svg ' + attr + '><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
      case 'zap':
        return '<svg ' + attr + '><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>';
      case 'arrow-left':
        return '<svg ' + attr + '><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>';
      case 'log-out':
        return '<svg ' + attr + '><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
      case 'search':
        return '<svg ' + attr + '><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
      case 'plus':
        return '<svg ' + attr + '><path d="M5 12h14"/><path d="M12 5v14"/></svg>';
      case 'edit':
        return '<svg ' + attr + '><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>';
      case 'copy':
        return '<svg ' + attr + '><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
      case 'trash':
        return '<svg ' + attr + '><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>';
      case 'lock':
        return '<svg ' + attr + '><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
      case 'chevron-down':
        return '<svg ' + attr + '><path d="m6 9 6 6 6-6"/></svg>';
      case 'chevron-left':
        return '<svg ' + attr + '><path d="m15 18-6-6 6-6"/></svg>';
      case 'menu':
        return '<svg ' + attr + '><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>';
      case 'sun':
        return '<svg ' + attr + '><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/></svg>';
      case 'moon':
        return '<svg ' + attr + '><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
      case 'mail':
        return '<svg ' + attr + '><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>';
      case 'phone':
        return '<svg ' + attr + '><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
      case 'message-square':
        return '<svg ' + attr + '><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
      case 'check':
        return '<svg ' + attr + '><polyline points="20 6 9 17 4 12"/></svg>';
      case 'save':
        return '<svg ' + attr + '><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>';
      case 'clipboard':
        return '<svg ' + attr + '><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>';
      case 'image':
        return '<svg ' + attr + '><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
      case 'refresh':
        return '<svg ' + attr + '><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';
      case 'x':
        return '<svg ' + attr + '><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
      case 'git-branch':
        return '<svg ' + attr + '><line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>';
      case 'maximize-2':
        return '<svg ' + attr + '><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';
      case 'globe':
        return '<svg ' + attr + '><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
      case 'shield':
        return '<svg ' + attr + '><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
      case 'code':
        return '<svg ' + attr + '><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
      case 'terminal':
        return '<svg ' + attr + '><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>';
      case 'book-open':
        return '<svg ' + attr + '><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
      case 'check-circle':
        return '<svg ' + attr + '><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
      case 'alert-triangle':
        return '<svg ' + attr + '><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>';
      case 'grip':
        return '<svg ' + attr + '><circle cx="9" cy="5" r="1" fill="currentColor"/><circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="19" r="1" fill="currentColor"/><circle cx="15" cy="5" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="19" r="1" fill="currentColor"/></svg>';
      case 'rotate-ccw':
        return '<svg ' + attr + '><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';
      case 'list-ordered':
        return '<svg ' + attr + '><line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>';
      case 'key':
        return '<svg ' + attr + '><path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/></svg>';
      case 'user-check':
        return '<svg ' + attr + '><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>';
      case 'help-circle':
        return '<svg ' + attr + '><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>';
      case 'history':
        return '<svg ' + attr + '><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>';
      default:
        return '';
    }
  }

  function createLoginModal() {
    if (document.getElementById('adminLoginModal')) return;

    var overlay = document.createElement('div');
    overlay.id = 'adminLoginModal';
    overlay.className = 'admin-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.hidden = true;

    overlay.innerHTML =
      '<div class="admin-modal-card login-card">' +
      '  <div class="admin-modal-header">' +
      '    <div style="display:flex; align-items:center; gap:8px;">' + adminSvg('lock', 20) + ' <h2 style="margin:0;">' + escapeHtml(t('admin.login.modalTitle', 'Admin Authentication')) + '</h2></div>' +
      '    <button type="button" class="admin-close-btn" id="closeLoginModal" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
      '  </div>' +
      '  <form id="adminLoginForm" class="form admin-form">' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.login.username', 'Username')) + '</span>' +
      '      <input type="text" id="adminUser" autocomplete="username" required value="" placeholder="' + escapeHtml(t('admin.login.usernamePlaceholder', 'Enter username')) + '">' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.login.password', 'Password')) + '</span>' +
      '      <input type="password" id="adminPass" autocomplete="current-password" required placeholder="' + escapeHtml(t('admin.login.passwordPlaceholder', 'Enter admin password')) + '">' +
      '    </label>' +
      '    <div class="field-err" id="loginErr" style="display:none;"></div>' +
      '    <div class="form-footer" style="margin-top:16px;">' +
      '      <button type="submit" id="adminLoginSubmitBtn" class="btn btn-primary" style="width:100%;">' + escapeHtml(t('admin.login.submitBtn', 'Sign In to Admin Hub')) + '</button>' +
      '    </div>' +
      '  </form>' +
      '</div>';

    document.body.appendChild(overlay);

    overlay.querySelector('#closeLoginModal').addEventListener('click', closeLoginModal);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeLoginModal();
    });

    overlay.querySelector('#adminLoginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var u = document.getElementById('adminUser').value.trim();
      var p = document.getElementById('adminPass').value;
      var errEl = document.getElementById('loginErr');
      var submitBtn = document.getElementById('adminLoginSubmitBtn');
      var dm = window.POUCHEN_DATA_MANAGER;

      errEl.style.display = 'none';
      if (!dm || !dm.verifyAdminLogin) {
        errEl.textContent = t('admin.login.invalidCreds', 'Invalid username or password.');
        errEl.style.display = 'block';
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      dm.verifyAdminLogin(u, p).then(function (result) {
        if (submitBtn) submitBtn.disabled = false;
        if (result && result.ok) {
          setAuthenticated(true);
          setCurrentUser(result.user);
          closeLoginModal();
          window.location.hash = '#/admin';
          renderStandalone();
        } else {
          errEl.textContent = (result && result.reason === 'disabled')
            ? t('admin.login.accountDisabled', 'This administrator account is disabled.')
            : t('admin.login.invalidCreds', 'Invalid username or password.');
          errEl.style.display = 'block';
          var passInput = document.getElementById('adminPass');
          if (passInput) {
            passInput.value = '';
            passInput.focus();
          }
        }
      }).catch(function () {
        if (submitBtn) submitBtn.disabled = false;
        errEl.textContent = t('admin.login.invalidCreds', 'Invalid username or password.');
        errEl.style.display = 'block';
      });
    });

    loginModal = overlay;
  }

  function openLoginModal() {
    createLoginModal();
    var errEl = document.getElementById('loginErr');
    if (errEl) errEl.style.display = 'none';
    var userEl = document.getElementById('adminUser');
    var passEl = document.getElementById('adminPass');
    if (userEl) userEl.value = '';
    if (passEl) passEl.value = '';
    loginModal.hidden = false;
    setTimeout(function () {
      if (userEl) userEl.focus();
    }, 100);
  }

  function closeLoginModal() {
    if (loginModal) loginModal.hidden = true;
  }

  /* ==========================================================================
     GIT DIFF INDICATOR, DIFF INSPECTOR MODAL & ICON LIGHTBOX
     ========================================================================== */

  var exportSubMode = 'json';

  function confirmAndDiscardChanges(onDone) {
    var dm = window.POUCHEN_DATA_MANAGER;
    if (!dm || !dm.reloadFromServer) return;
    if (!confirm(t('admin.export.confirmReload', 'Discard local browser edits and reload live data/*.json files from the server?'))) {
      return;
    }
    dm.reloadFromServer().then(function () {
      refreshAdminDiffBadge();
      if (typeof onDone === 'function') onDone();
      renderStandalone();
      if (window.showToast) {
        window.showToast(t('admin.diff.discardedToast', 'Local changes discarded — reloaded server JSON.'));
      }
    });
  }

  function refreshAdminDiffBadge() {
    var dm = window.POUCHEN_DATA_MANAGER;
    var diffBtn = document.getElementById('btnAdminGitDiff');
    var discardBtn = document.getElementById('btnAdminDiscardChanges');
    var countBadge = document.getElementById('adminDiffCountBadge');
    if (dm && dm.getGitDiffSummary) {
      var summary = dm.getGitDiffSummary();
      if (diffBtn) {
        diffBtn.hidden = !summary.hasChanges;
        diffBtn.title = t('admin.diff.inspectTitle', 'Inspect unpushed Git diff changes') + ' (' + summary.totalFiles + ')';
      }
      if (discardBtn) {
        discardBtn.hidden = !summary.hasChanges;
      }
      if (countBadge) countBadge.textContent = String(summary.totalFiles);
    }
    var badgeSys = document.getElementById('badgeCountSystems');
    var badgeTeam = document.getElementById('badgeCountTeam');
    var badgeCats = document.getElementById('badgeCountCategories');
    var badgeTags = document.getElementById('badgeCountTags');
    var badgeIcons = document.getElementById('badgeCountIcons');
    var badgeUsers = document.getElementById('badgeCountUsers');
    var badgeWorkspaces = document.getElementById('badgeCountWorkspaces');
    if (badgeSys && window.POUCHEN_SYSTEMS) badgeSys.textContent = String(window.POUCHEN_SYSTEMS.length);
    if (badgeTeam && window.POUCHEN_TEAM) badgeTeam.textContent = String(window.POUCHEN_TEAM.length);
    if (badgeCats && window.POUCHEN_CATEGORIES) badgeCats.textContent = String(window.POUCHEN_CATEGORIES.filter(function (c) { return c.id !== 'all'; }).length);
    if (badgeTags && window.POUCHEN_TAGS) badgeTags.textContent = String(window.POUCHEN_TAGS.length);
    if (badgeIcons && dm && dm.getIcons) badgeIcons.textContent = String(dm.getIcons().length);
    if (badgeUsers && dm && dm.getUsers) badgeUsers.textContent = String(dm.getUsers().length);
    if (badgeWorkspaces && dm && dm.getAvailableAreas) badgeWorkspaces.textContent = String(dm.getAvailableAreas().length);
  }

  function openGitDiffModal(selectedPath) {
    var dm = window.POUCHEN_DATA_MANAGER;
    if (!dm || !dm.getGitDiffSummary) return;
    var summary = dm.getGitDiffSummary();

    var existing = document.getElementById('adminGitDiffModal');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    var overlay = document.createElement('div');
    overlay.id = 'adminGitDiffModal';
    overlay.className = 'admin-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    var activeFile = summary.files.find(function (f) { return f.path === selectedPath; }) || summary.files[0] || null;

    function renderDiffLinesHtml(fileObj) {
      if (!fileObj) {
        return '<div class="admin-diff-empty">' + escapeHtml(t('admin.diff.noChanges', 'Working tree is clean — all data & icons match the repository branch.')) + '</div>';
      }
      if (fileObj.kind === 'icon') {
        var stLabel = fileObj.status === 'added' ? t('admin.diff.statusAdded', 'New Upload') : (fileObj.status === 'deleted' ? t('admin.diff.statusDeleted', 'Marked for Deletion') : t('admin.diff.statusModified', 'Replaced Asset'));
        return '<div class="admin-diff-icon-preview">' +
          '  <div class="admin-diff-icon-canvas"><img src="' + escapeHtml(fileObj.previewSrc) + '" alt="' + escapeHtml(fileObj.name || fileObj.path) + '"></div>' +
          '  <div class="admin-diff-icon-info">' +
          '    <span class="admin-diff-status-badge is-' + escapeHtml(fileObj.status) + '">' + escapeHtml(stLabel) + '</span>' +
          '    <div class="admin-diff-icon-path"><code>' + escapeHtml(fileObj.path) + '</code></div>' +
          '    <p>' + escapeHtml(t('admin.diff.iconCommitNote', 'This asset action will be committed to branch main via GitLab API v4 when you Push & Sync.')) + '</p>' +
          '  </div>' +
          '</div>';
      }
      if (!fileObj.lines || fileObj.lines.length === 0) {
        return '<div class="admin-diff-empty">' + escapeHtml(t('admin.diff.noLineChanges', 'Metadata timestamp updated for commit.')) + '</div>';
      }
      var rowsHtml = '';
      fileObj.lines.forEach(function (ln) {
        if (ln.type === 'sep') {
          rowsHtml += '<div class="diff-line diff-line-sep"><span class="diff-ln"></span><span class="diff-ln"></span><span class="diff-sign"></span><span class="diff-code">' + escapeHtml(ln.text) + '</span></div>';
        } else {
          var sign = ln.type === 'add' ? '+' : (ln.type === 'del' ? '-' : ' ');
          rowsHtml += '<div class="diff-line diff-line-' + ln.type + '">' +
            '<span class="diff-ln">' + (ln.lineOld !== null && ln.lineOld !== undefined ? ln.lineOld : '') + '</span>' +
            '<span class="diff-ln">' + (ln.lineNew !== null && ln.lineNew !== undefined ? ln.lineNew : '') + '</span>' +
            '<span class="diff-sign">' + sign + '</span>' +
            '<span class="diff-code">' + escapeHtml(ln.text) + '</span>' +
            '</div>';
        }
      });
      return '<div class="admin-diff-code-scroll">' + rowsHtml + '</div>';
    }

    function renderModalBody() {
      var listHtml = summary.files.map(function (f) {
        var isAct = activeFile && f.path === activeFile.path;
        var stShort = f.status === 'added' ? 'A' : (f.status === 'deleted' ? 'D' : 'M');
        return '<button type="button" class="admin-diff-file-btn' + (isAct ? ' active' : '') + '" data-path="' + escapeHtml(f.path) + '">' +
          '<span class="admin-diff-letter is-' + escapeHtml(f.status) + '">' + stShort + '</span>' +
          '<span class="admin-diff-file-name" title="' + escapeHtml(f.path) + '">' + escapeHtml(f.path) + '</span>' +
          '<span class="admin-diff-file-counts"><em class="c-add">+' + f.added + '</em> <em class="c-del">-' + f.removed + '</em></span>' +
          '</button>';
      }).join('');

      overlay.innerHTML =
        '<div class="admin-modal-card admin-diff-modal-card">' +
        '  <div class="admin-modal-header">' +
        '    <div style="display:flex; align-items:center; gap:10px; min-width:0;">' +
        '      ' + adminSvg('git-branch', 19) +
        '      <div>' +
        '        <h2 style="margin:0; font-size:1.05rem;">' + escapeHtml(t('admin.diff.modalTitle', 'Pending Git Diff Inspector')) + '</h2>' +
        '        <div class="admin-diff-sub">' + escapeHtml(t('admin.diff.targetBranch', 'Target branch')) + ': <code>' + escapeHtml(summary.branch) + '</code> · ' + summary.totalFiles + ' ' + escapeHtml(t('admin.diff.filesChanged', 'file(s) changed')) + ' (<span class="c-add">+' + summary.totalAdded + '</span> <span class="c-del">-' + summary.totalRemoved + '</span>)</div>' +
        '      </div>' +
        '    </div>' +
        '    <button type="button" class="admin-close-btn" id="closeGitDiffModal" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
        '  </div>' +
        '  <div class="admin-diff-layout">' +
        '    <div class="admin-diff-sidebar">' + (listHtml || '<div class="admin-diff-no-files">' + escapeHtml(t('admin.diff.emptyList', 'No pending files')) + '</div>') + '</div>' +
        '    <div class="admin-diff-viewer">' +
        (activeFile ? '<div class="admin-diff-viewer-head"><code>' + escapeHtml(activeFile.path) + '</code><span class="admin-diff-status-badge is-' + escapeHtml(activeFile.status) + '">' + escapeHtml(activeFile.status.toUpperCase()) + '</span></div>' : '') +
        renderDiffLinesHtml(activeFile) +
        '    </div>' +
        '  </div>' +
        '  <div class="admin-diff-modal-foot">' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnCloseDiffFooter">' + escapeHtml(t('admin.diff.closeBtn', 'Close')) + '</button>' +
        (summary.hasChanges ? '    <button type="button" class="btn btn-outline-danger btn-sm" id="btnDiffDiscard">' + adminSvg('rotate-ccw', 14) + ' <span>' + escapeHtml(t('admin.diff.discardBtn', 'Discard')) + '</span></button>' : '') +
        (summary.hasChanges ? '    <button type="button" class="btn btn-primary btn-sm" id="btnDiffGoPush">' + adminSvg('rocket', 14) + ' <span>' + escapeHtml(t('admin.diff.goPushBtn', 'Push & Sync to GitLab')) + '</span></button>' : '') +
        '  </div>' +
        '</div>';

      function closeModal() {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      }

      overlay.querySelector('#closeGitDiffModal').addEventListener('click', closeModal);
      overlay.querySelector('#btnCloseDiffFooter').addEventListener('click', closeModal);
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeModal();
      });

      var discardModalBtn = overlay.querySelector('#btnDiffDiscard');
      if (discardModalBtn) {
        discardModalBtn.addEventListener('click', function () {
          confirmAndDiscardChanges(closeModal);
        });
      }

      var pushBtn = overlay.querySelector('#btnDiffGoPush');
      if (pushBtn) {
        pushBtn.addEventListener('click', function () {
          closeModal();
          var quickSync = document.getElementById('btnQuickGitSync');
          if (quickSync) quickSync.click();
        });
      }

      overlay.querySelectorAll('.admin-diff-file-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = this.getAttribute('data-path');
          activeFile = summary.files.find(function (f) { return f.path === p; }) || activeFile;
          renderModalBody();
        });
      });
    }

    document.body.appendChild(overlay);
    renderModalBody();
  }

  function groupIconUsagesByFile(usages) {
    var groups = [];
    var byFile = {};
    (usages || []).forEach(function (u) {
      var f = u.file || 'unknown.json';
      if (!byFile[f]) {
        byFile[f] = { file: f, items: [] };
        groups.push(byFile[f]);
      }
      byFile[f].items.push(u);
    });
    return groups;
  }

  function openIconLightbox(iconObj, usagesList) {
    if (!iconObj) return;
    var existing = document.getElementById('adminIconLightbox');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    var overlay = document.createElement('div');
    overlay.id = 'adminIconLightbox';
    overlay.className = 'admin-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    var groupedUsages = groupIconUsagesByFile(usagesList);
    var usageHtml = groupedUsages.length > 0
      ? '<div class="admin-icon-usage-groups">' + groupedUsages.map(function (grp) {
          var badges = grp.items.map(function (u) {
            return '<span class="admin-mono-badge">' + escapeHtml(u.label) + '</span>';
          }).join(' ');
          return '<div class="admin-icon-usage-group"><span class="admin-icon-file-chip">' + escapeHtml(grp.file) + '</span>' + badges + '</div>';
        }).join('') + '</div>'
      : '<span class="admin-text-sub">' + escapeHtml(t('admin.icons.unusedNote', 'Not currently referenced by any system or member JSON file.')) + '</span>';

    overlay.innerHTML =
      '<div class="admin-modal-card admin-icon-lightbox-card">' +
      '  <div class="admin-modal-header">' +
      '    <div style="display:flex; align-items:center; gap:8px; min-width:0;">' +
      '      ' + adminSvg('image', 18) +
      '      <h2 style="margin:0; font-size:1rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + escapeHtml(iconObj.name) + '</h2>' +
      '    </div>' +
      '    <button type="button" class="admin-close-btn" id="closeIconLightbox" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
      '  </div>' +
      '  <div class="admin-icon-lightbox-controls">' +
      '    <span class="admin-text-sub">' + escapeHtml(t('admin.icons.bgPreview', 'Background Preview:')) + '</span>' +
      '    <div class="admin-bg-switch">' +
      '      <button type="button" class="btn btn-sm active" data-bg="checker">' + escapeHtml(t('admin.icons.bgChecker', 'Grid')) + '</button>' +
      '      <button type="button" class="btn btn-sm" data-bg="light">' + escapeHtml(t('admin.icons.bgLight', 'Light')) + '</button>' +
      '      <button type="button" class="btn btn-sm" data-bg="dark">' + escapeHtml(t('admin.icons.bgDark', 'Dark')) + '</button>' +
      '    </div>' +
      '    <span class="admin-mono-badge" id="lightboxDimBadge">...</span>' +
      '  </div>' +
      '  <div class="admin-icon-lightbox-stage bg-checker" id="adminIconLightboxStage">' +
      '    <img src="' + escapeHtml(iconObj.previewSrc) + '" alt="' + escapeHtml(iconObj.name) + '" id="adminIconLightboxImg">' +
      '  </div>' +
      '  <div class="admin-icon-lightbox-meta">' +
      '    <div><strong>' + escapeHtml(t('admin.icons.repoPath', 'Repository Path:')) + '</strong> <code>' + escapeHtml(iconObj.path) + '</code></div>' +
      '    <div class="admin-icon-lightbox-usage"><strong>' + escapeHtml(t('admin.icons.usedBy', 'Used By:')) + '</strong> ' + usageHtml + '</div>' +
      '  </div>' +
      '  <div class="admin-diff-modal-foot">' +
      '    <button type="button" class="btn btn-secondary btn-sm" id="btnLightboxCopy">' + adminSvg('copy', 13) + ' <span>' + escapeHtml(t('admin.icons.copyPathBtn', 'Copy Path')) + '</span></button>' +
      '    <button type="button" class="btn btn-primary btn-sm" id="btnLightboxClose">' + escapeHtml(t('admin.diff.closeBtn', 'Close')) + '</button>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(overlay);

    function closeBox() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }

    var img = overlay.querySelector('#adminIconLightboxImg');
    var dimBadge = overlay.querySelector('#lightboxDimBadge');
    if (img && dimBadge) {
      img.addEventListener('load', function () {
        dimBadge.textContent = img.naturalWidth + ' × ' + img.naturalHeight + ' px';
      });
      if (img.complete && img.naturalWidth) {
        dimBadge.textContent = img.naturalWidth + ' × ' + img.naturalHeight + ' px';
      }
    }

    var stage = overlay.querySelector('#adminIconLightboxStage');
    overlay.querySelectorAll('.admin-bg-switch button').forEach(function (b) {
      b.addEventListener('click', function () {
        overlay.querySelectorAll('.admin-bg-switch button').forEach(function (x) { x.classList.remove('active'); });
        this.classList.add('active');
        var bg = this.getAttribute('data-bg');
        if (stage) {
          stage.className = 'admin-icon-lightbox-stage bg-' + bg;
        }
      });
    });

    overlay.querySelector('#btnLightboxCopy').addEventListener('click', function () {
      if (navigator.clipboard && iconObj.path) {
        navigator.clipboard.writeText(iconObj.path).then(function () {
          if (window.showToast) window.showToast('Copied ' + iconObj.path);
        });
      }
    });

    overlay.querySelector('#closeIconLightbox').addEventListener('click', closeBox);
    overlay.querySelector('#btnLightboxClose').addEventListener('click', closeBox);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeBox();
    });
  }

  /* ==========================================================================
     STANDALONE FULL SCREEN ADMIN VIEW
     ========================================================================== */

  function renderStandalone() {
    var wrap = document.getElementById('adminStandaloneWrap');
    if (!wrap) return;

    if (!isAuthenticated()) {
      wrap.innerHTML =
        '<div class="admin-login-prompt admin-card" style="max-width:440px; margin: 80px auto; padding: 36px 32px; text-align:center;">' +
        '  <div style="width:48px; height:48px; margin:0 auto 16px; border-radius:50%; background:var(--accent-tint); color:var(--accent); display:flex; align-items:center; justify-content:center;">' +
        '    ' + adminSvg('lock', 22) +
        '  </div>' +
        '  <h2 style="font-size:1.25rem; font-weight:700; margin-bottom:8px; color:var(--text);">' + escapeHtml(t('admin.login.requiredTitle', 'Admin Authentication Required')) + '</h2>' +
        '  <p style="color:var(--text-muted); font-size:0.88rem; line-height:1.5; margin-bottom:20px;">' + escapeHtml(t('admin.login.requiredDesc', 'Please authenticate with your administrator credentials to access the system administration portal.')) + '</p>' +
        '  <div style="display:flex; flex-direction:column; gap:10px;">' +
        '    <button type="button" class="btn btn-primary admin-h9" id="btnPromptLogin" style="width:100%; justify-content:center;">' + escapeHtml(t('admin.login.signInBtn', 'Sign In (Ctrl+Alt+L)')) + '</button>' +
        '    <a href="#/gallery" class="btn btn-secondary admin-h9" style="width:100%; justify-content:center; text-decoration:none;">' + adminSvg('arrow-left', 14) + ' <span>' + escapeHtml(t('admin.login.returnToGallery', 'Return to Gallery')) + '</span></a>' +
        '  </div>' +
        '</div>';
      var promptBtn = wrap.querySelector('#btnPromptLogin');
      if (promptBtn) promptBtn.addEventListener('click', openLoginModal);
      return;
    }

    var teamCount = (window.POUCHEN_TEAM ? window.POUCHEN_TEAM.length : 0);
    var sysCount = (window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0);
    var catCount = ((window.POUCHEN_CATEGORIES || []).filter(function (c) { return c.id !== 'all'; })).length;
    var tagCount = (window.POUCHEN_TAGS ? window.POUCHEN_TAGS.length : 0);
    var iconCount = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.getIcons) ? window.POUCHEN_DATA_MANAGER.getIcons().length : (window.POUCHEN_ICONS ? window.POUCHEN_ICONS.length : 0);
    var dm = window.POUCHEN_DATA_MANAGER;
    var userCount = (dm && dm.getUsers) ? dm.getUsers().length : 0;
    var activeUser = getCurrentUser();
    var activeUserLabel = (activeUser && activeUser.username) ? activeUser.username : '';
    var isRestricted = isTestRestrictedUser();
    var isSuperAdmin = isSuperAdminUser();
    var availableAreas = (dm && dm.getAvailableAreas) ? dm.getAvailableAreas() : [];
    var wsCount = availableAreas.length;

    if (isRestricted && ['systems', 'team', 'categories', 'tags', 'icons'].indexOf(currentTab) === -1 && !(currentTab === 'gitlab' && renderStandalone._allowRestrictedPush)) {
      currentTab = 'systems';
    }
    if (currentTab === 'workspaces' && !isSuperAdmin) {
      currentTab = 'systems';
    }

    var curArea = dm ? dm.getCurrentArea() : 'MM';
    var curLang = window.POUCHEN_I18N ? window.POUCHEN_I18N.getLocale() : 'en';

    var curAreaMeta = (dm && dm.getAreaMeta) ? dm.getAreaMeta(curArea) : null;
    var areaInfo = curAreaMeta
      ? { flag: curAreaMeta.flagSrc || curAreaMeta.flag, name: curAreaMeta.name + ' (' + curAreaMeta.id + ')', sub: (curAreaMeta.title || curAreaMeta.name) + ' · ' + curAreaMeta.id + ' Workspace' }
      : { flag: 'assets/flags/mm.svg', name: 'Myanmar (MM)', sub: 'MM Workspace' };

    var adminAreaItemsHtml = availableAreas.map(function (a) {
      var isAct = a.id === curArea;
      return '<button type="button" class="admin-dropdown-item' + (isAct ? ' active' : '') + '" data-area="' + escapeHtml(a.id) + '">' +
        '<img src="' + escapeHtml(a.flagSrc || a.flag) + '" alt="' + escapeHtml(a.id) + '" style="width:16px;height:12px;border-radius:2px;object-fit:cover;"> ' +
        '<span>' + escapeHtml(a.name + ' (' + a.id + ')') + '</span>' +
        '</button>';
    }).join('');
    if (isSuperAdmin) {
      adminAreaItemsHtml += '<div class="admin-dropdown-divider"></div>' +
        '<button type="button" class="admin-dropdown-item admin-dropdown-create-ws" id="btnTopbarCreateWorkspace">' +
        adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.workspaces.createShort', 'New Workspace…')) + '</span>' +
        '</button>';
    }

    var tabMeta = {
      'systems': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.systems', 'Systems') },
      'team': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.team', 'Team Members') },
      'categories': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.categories', 'Categories') },
      'tags': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.tags', 'Tags') },
      'icons': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.icons', 'Icons') },
      'users': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.users', 'Admin Users') },
      'workspaces': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.workspaces', 'Workspaces') },
      'gitlab': { group: isRestricted ? t('admin.nav.workspace', 'WORKSPACE') : t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.gitlab', 'Git Push & Deploy') },
      'export': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.export', 'Sync & Export JSON') },
      'webhook': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.meta', 'Meta & Version_Log') },
      'meta': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.meta', 'Meta & Version_Log') }
    };
    var activeMeta = tabMeta[currentTab] || { group: 'Workspace', title: 'Systems' };

    var workspacesNavHtml = isSuperAdmin
      ? ('        <button type="button" class="admin-nav-item ' + (currentTab === 'workspaces' ? 'active' : '') + '" data-tab="workspaces">' +
         '          <span class="admin-nav-icon">' + adminSvg('globe', 16) + '</span>' +
         '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.workspaces', 'Workspaces')) + '</span>' +
         '          <span class="admin-nav-badge" id="badgeCountWorkspaces">' + wsCount + '</span>' +
         '        </button>')
      : '';

    var operationsSidebarHtml = isRestricted
      ? ''
      : (
        '      <!-- Operations Group -->' +
        '      <div class="admin-nav-section">' +
        '        <div class="admin-nav-heading">' + escapeHtml(t('admin.nav.operations', 'OPERATIONS')) + '</div>' +
        workspacesNavHtml +
        '        <button type="button" class="admin-nav-item ' + (currentTab === 'users' ? 'active' : '') + '" data-tab="users">' +
        '          <span class="admin-nav-icon">' + adminSvg('user-check', 16) + '</span>' +
        '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.users', 'Admin Users')) + '</span>' +
        '          <span class="admin-nav-badge" id="badgeCountUsers">' + userCount + '</span>' +
        '        </button>' +
        '        <button type="button" class="admin-nav-item ' + (currentTab === 'gitlab' ? 'active' : '') + '" data-tab="gitlab">' +
        '          <span class="admin-nav-icon">' + adminSvg('rocket', 16) + '</span>' +
        '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.gitlab', 'Git Push & Deploy')) + '</span>' +
        '        </button>' +
        '        <button type="button" class="admin-nav-item ' + (currentTab === 'export' ? 'active' : '') + '" data-tab="export">' +
        '          <span class="admin-nav-icon">' + adminSvg('download', 16) + '</span>' +
        '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.export', 'Sync & Export JSON')) + '</span>' +
        '        </button>' +
        '        <button type="button" class="admin-nav-item ' + (currentTab === 'webhook' || currentTab === 'meta' ? 'active' : '') + '" data-tab="webhook">' +
        '          <span class="admin-nav-icon">' + adminSvg('settings', 16) + '</span>' +
        '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.meta', 'Meta & Version_Log')) + '</span>' +
        '        </button>' +
        '      </div>'
      );

    var html =
      '<div class="admin-shell" id="adminShell">' +
      '  <!-- Collapsible Left Sidebar (240px) -->' +
      '  <aside class="admin-sidebar" id="adminSidebar">' +
      '    <div class="admin-sidebar-header">' +
      '      <div class="admin-brand-wrap">' +
      '        <img src="assets/LOGO.png" alt="Logo" class="admin-sidebar-logo">' +
      '        <div class="admin-brand-text">' +
      '          <span class="admin-brand-name">' + escapeHtml(t('admin.brand.title', 'Pouchen Admin')) + '</span>' +
      '          <span class="admin-brand-env" id="adminSidebarEnv">' + escapeHtml(areaInfo.sub) + '</span>' +
      '        </div>' +
      '      </div>' +
      '      <button type="button" class="admin-sidebar-collapse-btn" id="btnAdminCollapseSidebar" title="Collapse / Expand Sidebar">' +
      '        ' + adminSvg('chevron-left', 16) +
      '      </button>' +
      '    </div>' +
      '' +
      '    <div class="admin-sidebar-nav">' +
      '      <!-- Workspace Group -->' +
      '      <div class="admin-nav-section">' +
      '        <div class="admin-nav-heading">' + escapeHtml(t('admin.nav.workspace', 'WORKSPACE')) + '</div>' +
      '        <button type="button" class="admin-nav-item ' + (currentTab === 'systems' ? 'active' : '') + '" data-tab="systems">' +
      '          <span class="admin-nav-icon">' + adminSvg('box', 16) + '</span>' +
      '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.systems', 'Systems')) + '</span>' +
      '          <span class="admin-nav-badge" id="badgeCountSystems">' + sysCount + '</span>' +
      '        </button>' +
      '        <button type="button" class="admin-nav-item ' + (currentTab === 'team' ? 'active' : '') + '" data-tab="team">' +
      '          <span class="admin-nav-icon">' + adminSvg('users', 16) + '</span>' +
      '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.team', 'Team Members')) + '</span>' +
      '          <span class="admin-nav-badge" id="badgeCountTeam">' + teamCount + '</span>' +
      '        </button>' +
      '        <button type="button" class="admin-nav-item ' + (currentTab === 'categories' ? 'active' : '') + '" data-tab="categories">' +
      '          <span class="admin-nav-icon">' + adminSvg('folder', 16) + '</span>' +
      '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.categories', 'Categories')) + '</span>' +
      '          <span class="admin-nav-badge" id="badgeCountCategories">' + catCount + '</span>' +
      '        </button>' +
      '        <button type="button" class="admin-nav-item ' + (currentTab === 'tags' ? 'active' : '') + '" data-tab="tags">' +
      '          <span class="admin-nav-icon">' + adminSvg('tag', 16) + '</span>' +
      '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.tags', 'Tags')) + '</span>' +
      '          <span class="admin-nav-badge" id="badgeCountTags">' + tagCount + '</span>' +
      '        </button>' +
      '        <button type="button" class="admin-nav-item ' + (currentTab === 'icons' ? 'active' : '') + '" data-tab="icons">' +
      '          <span class="admin-nav-icon">' + adminSvg('image', 16) + '</span>' +
      '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.icons', 'ICONS')) + '</span>' +
      '          <span class="admin-nav-badge" id="badgeCountIcons">' + iconCount + '</span>' +
      '        </button>' +
      '      </div>' +
      '' +
      operationsSidebarHtml +
      '    </div>' +
      '' +
      '    <!-- Sidebar Footer -->' +
      '    <div class="admin-sidebar-footer">' +
      '      <a href="#/gallery" class="admin-sidebar-foot-btn" id="adminBackGalleryBtn" title="Back to Gallery">' +
      '        <span class="admin-nav-icon">' + adminSvg('arrow-left', 16) + '</span>' +
      '        <span class="admin-nav-label">' + escapeHtml(t('admin.nav.backToGallery', 'Back to Gallery')) + '</span>' +
      '      </a>' +
      '      <button type="button" class="admin-sidebar-foot-btn" id="standaloneLogoutBtn" title="Logout">' +
      '        <span class="admin-nav-icon">' + adminSvg('log-out', 16) + '</span>' +
      '        <span class="admin-nav-label">' + escapeHtml(t('admin.nav.logout', 'Logout')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </aside>' +
      '' +
      '  <!-- Main Column -->' +
      '  <div class="admin-main">' +
      '    <!-- Sticky Topbar (56px) -->' +
      '    <header class="admin-topbar">' +
      '      <div class="admin-topbar-left">' +
      '        <button type="button" class="admin-icon-btn admin-h9" id="btnAdminMobileToggle" title="Toggle Sidebar">' +
      '          ' + adminSvg('menu', 16) +
      '        </button>' +
      '        <div class="admin-breadcrumb">' +
      '          <span class="admin-breadcrumb-section" id="adminCrumbGroup">' + escapeHtml(activeMeta.group) + '</span>' +
      '          <span class="admin-breadcrumb-sep">/</span>' +
      '          <strong class="admin-breadcrumb-title" id="adminCrumbTitle">' + escapeHtml(activeMeta.title) + '</strong>' +
      '        </div>' +
      '      </div>' +
      '' +
      '      <div class="admin-topbar-right">' +
      '        <!-- Single Compact Workspace Switcher -->' +
      '        <div class="admin-dropdown-wrap" id="adminAreaDropdownWrap">' +
      '          <button type="button" class="btn btn-secondary admin-h9" id="adminAreaBtn" aria-expanded="false" title="Switch Workspace">' +
      '            <img src="' + areaInfo.flag + '" alt="' + curArea + '" style="width:16px; height:12px; border-radius:2px; object-fit:cover;">' +
      '            <strong style="font-size:0.82rem;">' + curArea + '</strong>' +
      '            <span style="opacity:0.6;">' + adminSvg('chevron-down', 12) + '</span>' +
      '          </button>' +
      '          <div class="admin-dropdown-menu" id="adminAreaMenu" hidden>' +
      adminAreaItemsHtml +
      '          </div>' +
      '        </div>' +
      '' +
      '        <!-- Subtle Live Session Status Pill -->' +
      '        <div class="admin-status-pill" title="Live Admin Session">' +
      '          <span class="admin-status-dot"></span>' +
      '          <span>' + escapeHtml(t('admin.topbar.liveSession', 'Live Session')) + (activeUserLabel ? (' · @' + escapeHtml(activeUserLabel)) : '') + '</span>' +
      '        </div>' +
      '' +
      '        <!-- Unpushed Git Diff Badge (Shown when local changes exist) -->' +
      '        <button type="button" class="admin-diff-pill admin-h9" id="btnAdminGitDiff" hidden title="' + escapeHtml(t('admin.diff.inspectTitle', 'Inspect unpushed Git diff changes')) + '">' +
      '          ' + adminSvg('git-branch', 14) +
      '          <span>' + escapeHtml(t('admin.diff.pillLabel', 'Git Diff')) + '</span>' +
      '          <span class="admin-diff-count" id="adminDiffCountBadge">0</span>' +
      '        </button>' +
      '' +
      '        <!-- Discard Local Browser Edits (Shown when local changes exist) -->' +
      '        <button type="button" class="admin-discard-pill admin-h9" id="btnAdminDiscardChanges" hidden title="' + escapeHtml(t('admin.topbar.discardTitle', 'Discard local browser modifications and reload server JSON')) + '">' +
      '          ' + adminSvg('rotate-ccw', 14) +
      '          <span>' + escapeHtml(t('admin.topbar.discardChanges', 'Discard Changes')) + '</span>' +
      '        </button>' +
      '' +
      '        <!-- Data / Excel ▾ Dropdown -->' +
      '        <div class="admin-dropdown-wrap" id="adminDataDropdownWrap">' +
      '          <button type="button" class="btn btn-secondary admin-h9" id="adminDataMenuBtn" aria-expanded="false">' +
      '            ' + adminSvg('file-spreadsheet', 15) + ' ' +
      '            <span>' + escapeHtml(t('admin.topbar.dataExcel', 'Data / Excel')) + '</span>' +
      '            <span style="opacity:0.6;">' + adminSvg('chevron-down', 12) + '</span>' +
      '          </button>' +
      '          <div class="admin-dropdown-menu" id="adminDataMenu" hidden>' +
      '            <button type="button" class="admin-dropdown-item" id="btnAdminExportExcel">' +
      '              ' + adminSvg('download', 14) + ' <span>' + escapeHtml(t('admin.topbar.exportExcel', 'Export Excel (.xlsx)')) + '</span>' +
      '            </button>' +
      '            <button type="button" class="admin-dropdown-item" id="btnAdminImportExcel">' +
      '              ' + adminSvg('upload', 14) + ' <span>' + escapeHtml(t('admin.topbar.importExcel', 'Import Excel (.xlsx)')) + '</span>' +
      '            </button>' +
      (!isRestricted
        ? '            <div class="admin-dropdown-divider"></div>' +
          '            <button type="button" class="admin-dropdown-item" id="btnAdminDownloadJson">' +
          '              ' + adminSvg('box', 14) + ' <span>' + escapeHtml(t('admin.topbar.downloadJson', 'Download JSON Files')) + '</span>' +
          '            </button>'
        : '') +
      '          </div>' +
      '          <input type="file" id="adminExcelFileInput" accept=".xlsx" style="display:none;">' +
      '        </div>' +
      '' +
      '        <!-- Push & Sync to GitLab (Primary CTA) -->' +
      '        <button type="button" class="btn btn-primary btn-gitlab-cta admin-h9" id="btnQuickGitSync" title="Push changes to GitLab Pages">' +
      '          ' + adminSvg('zap', 14) + ' ' +
      '          <span>' + escapeHtml(t('admin.topbar.pushGitLab', 'Push & Sync to GitLab')) + '</span>' +
      '        </button>' +
      '' +
      '        <!-- Language Controls -->' +
      '        <div class="admin-lang-group" role="group" aria-label="Language">' +
      '          <button type="button" class="admin-lang-btn ' + (curLang === 'my' ? 'active' : '') + '" data-lang="my" title="မြန်မာ"><img src="assets/flags/mm.svg" alt="MM"></button>' +
      '          <button type="button" class="admin-lang-btn ' + (curLang === 'en' ? 'active' : '') + '" data-lang="en" title="English"><img src="assets/flags/en.svg" alt="EN"></button>' +
      '          <button type="button" class="admin-lang-btn ' + (curLang === 'zh-TW' ? 'active' : '') + '" data-lang="zh-TW" title="繁體中文"><img src="assets/flags/tw.svg" alt="TW"></button>' +
      '          <button type="button" class="admin-lang-btn ' + (curLang === 'vi' ? 'active' : '') + '" data-lang="vi" title="Tiếng Việt"><img src="assets/flags/vn.svg" alt="VI"></button>' +
      '        </div>' +
      '' +
      '        <!-- Theme Toggle -->' +
      '        <button type="button" class="admin-icon-btn admin-h9" id="adminThemeToggle" title="Toggle theme">' +
      '          <span class="icon-sun" style="display:inline-flex;">' + adminSvg('sun', 16) + '</span>' +
      '          <span class="icon-moon" style="display:none;">' + adminSvg('moon', 16) + '</span>' +
      '        </button>' +
      '        <!-- Admin Tutorial Guide -->' +
      '        <a href="#/tutorial?tab=admin" class="admin-icon-btn admin-h9 header-tutorial-btn" id="adminTutorialBtn" title="' + escapeHtml(t('tutorial.btnTitle', 'User & Admin Tutorials')) + '">' +
      '          ' + adminSvg('help-circle', 16) +
      '        </a>' +
      '      </div>' +
      '    </header>' +
      '' +
      '    <!-- Content Canvas -->' +
      '    <main class="admin-canvas">' +
      '      <div id="standaloneTabContent" class="admin-tab-pane"></div>' +
      '    </main>' +
      '  </div>' +
      '</div>' +
      '<div id="workspaceFormModal" class="admin-submodal" hidden></div>';

    wrap.innerHTML = html;

    // Theme toggle sync
    var themeToggleBtn = wrap.querySelector('#adminThemeToggle');
    if (themeToggleBtn) {
      var syncThemeIcons = function () {
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        var sun = themeToggleBtn.querySelector('.icon-sun');
        var moon = themeToggleBtn.querySelector('.icon-moon');
        if (sun) sun.style.display = isDark ? 'none' : 'inline-flex';
        if (moon) moon.style.display = isDark ? 'inline-flex' : 'none';
      };
      syncThemeIcons();
      themeToggleBtn.addEventListener('click', function () {
        if (window.POUCHEN_THEME) {
          window.POUCHEN_THEME.toggle();
          syncThemeIcons();
        }
      });
    }

    // Language buttons
    wrap.querySelectorAll('.admin-lang-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = this.getAttribute('data-lang');
        if (window.POUCHEN_I18N) {
          window.POUCHEN_I18N.setLocale(lang);
          renderStandalone();
        }
      });
    });

    // Sidebar collapse toggles
    var shell = wrap.querySelector('#adminShell');
    var btnCollapse = wrap.querySelector('#btnAdminCollapseSidebar');
    var btnMobile = wrap.querySelector('#btnAdminMobileToggle');
    function toggleCollapse() {
      if (shell) shell.classList.toggle('sidebar-collapsed');
    }
    if (btnCollapse) btnCollapse.addEventListener('click', toggleCollapse);
    if (btnMobile) btnMobile.addEventListener('click', toggleCollapse);

    // Area dropdown
    var areaBtn = wrap.querySelector('#adminAreaBtn');
    var areaMenu = wrap.querySelector('#adminAreaMenu');
    var dataMenu = wrap.querySelector('#adminDataMenu');
    if (areaBtn && areaMenu) {
      areaBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        areaMenu.hidden = !areaMenu.hidden;
        if (dataMenu) dataMenu.hidden = true;
      });
      areaMenu.querySelectorAll('.admin-dropdown-item[data-area]').forEach(function (opt) {
        opt.addEventListener('click', function () {
          var targetArea = this.getAttribute('data-area');
          areaMenu.hidden = true;
          if (window.POUCHEN_DATA_MANAGER) {
            window.POUCHEN_DATA_MANAGER.switchArea(targetArea).then(function () {
              renderStandalone();
            });
          }
        });
      });
      var topbarCreateWsBtn = areaMenu.querySelector('#btnTopbarCreateWorkspace');
      if (topbarCreateWsBtn) {
        topbarCreateWsBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          areaMenu.hidden = true;
          openWorkspaceFormModal(null);
        });
      }
    }

    // Data / Excel dropdown
    var dataBtn = wrap.querySelector('#adminDataMenuBtn');
    if (dataBtn && dataMenu) {
      dataBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        dataMenu.hidden = !dataMenu.hidden;
        if (areaMenu) areaMenu.hidden = true;
      });
    }

    // Close dropdowns on click outside
    document.addEventListener('click', function () {
      if (areaMenu) areaMenu.hidden = true;
      if (dataMenu) dataMenu.hidden = true;
    });

    // Excel Export
    var btnExportXls = wrap.querySelector('#btnAdminExportExcel');
    if (btnExportXls) {
      btnExportXls.addEventListener('click', function (e) {
        e.stopPropagation();
        if (dataMenu) dataMenu.hidden = true;
        var a = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
        var data = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getRawData() : {};
        if (window.POUCHEN_EXCEL) {
          window.POUCHEN_EXCEL.exportToExcel(a, data);
        }
      });
    }

    // Excel Import
    var btnImportXls = wrap.querySelector('#btnAdminImportExcel');
    var fileInputXls = wrap.querySelector('#adminExcelFileInput');
    if (btnImportXls && fileInputXls) {
      btnImportXls.addEventListener('click', function (e) {
        e.stopPropagation();
        if (dataMenu) dataMenu.hidden = true;
        fileInputXls.value = '';
        fileInputXls.click();
      });

      fileInputXls.addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var a = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
        var reader = new FileReader();
        reader.onload = function (evt) {
          if (window.POUCHEN_EXCEL) {
            window.POUCHEN_EXCEL.importFromExcel(evt.target.result).then(function (result) {
              if (window.POUCHEN_DATA_MANAGER) {
                window.POUCHEN_DATA_MANAGER.replaceAllData(result);
              }
              alert(t('admin.export.excelImportOk', 'Successfully imported Excel data for ' + a + ' workspace.') +
                    '\n\n• Systems: ' + result.stats.systems +
                    '\n• Categories: ' + result.stats.categories +
                    '\n• Tags: ' + result.stats.tags +
                    '\n• Members: ' + result.stats.team +
                    '\n• Icons: ' + (result.stats.icons || 0) + '\n\n' +
                    'Click "Push & Sync to GitLab" to deploy to GitLab Pages.');
              renderStandalone();
            }).catch(function (err) {
              alert(t('admin.export.excelImportFail', 'Excel Import Failed:') + ' ' + err.message);
            });
          }
        };
        reader.readAsArrayBuffer(file);
      });
    }

    // Top Download JSON
    var btnDownloadJson = wrap.querySelector('#btnAdminDownloadJson');
    if (btnDownloadJson) {
      btnDownloadJson.addEventListener('click', function (e) {
        e.stopPropagation();
        if (dataMenu) dataMenu.hidden = true;
        currentTab = 'export';
        updateSidebarActive();
        renderAdminTab('export', document.getElementById('standaloneTabContent'));
      });
    }

    // Quick Git Diff Inspector CTA
    var btnAdminDiff = wrap.querySelector('#btnAdminGitDiff');
    if (btnAdminDiff) {
      btnAdminDiff.addEventListener('click', function () {
        openGitDiffModal();
      });
    }
    var btnAdminDiscard = wrap.querySelector('#btnAdminDiscardChanges');
    if (btnAdminDiscard) {
      btnAdminDiscard.addEventListener('click', function () {
        confirmAndDiscardChanges();
      });
    }
    refreshAdminDiffBadge();

    // Quick GitLab Push CTA
    var quickSyncBtn = wrap.querySelector('#btnQuickGitSync');
    if (quickSyncBtn) {
      quickSyncBtn.addEventListener('click', function () {
        renderStandalone._allowRestrictedPush = true;
        currentTab = 'gitlab';
        updateSidebarActive();
        var contentPane = document.getElementById('standaloneTabContent');
        if (contentPane) {
          renderGitLabTab(contentPane, undefined, true);
        }
        var pushBtn = document.getElementById('btnPushToGitLab');
        if (pushBtn) {
          pushBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }

    // Logout
    var logoutBtn = wrap.querySelector('#standaloneLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        renderStandalone._allowRestrictedPush = false;
        setAuthenticated(false);
        renderStandalone();
      });
    }

    // Sidebar navigation items
    function updateSidebarActive() {
      var activeGroup = tabMeta[currentTab] ? tabMeta[currentTab].group : 'Workspace';
      var activeTitle = tabMeta[currentTab] ? tabMeta[currentTab].title : 'Systems';
      var cGroup = wrap.querySelector('#adminCrumbGroup');
      var cTitle = wrap.querySelector('#adminCrumbTitle');
      if (cGroup) cGroup.textContent = activeGroup;
      if (cTitle) cTitle.textContent = activeTitle;

      wrap.querySelectorAll('.admin-nav-item').forEach(function (btn) {
        var t = btn.getAttribute('data-tab');
        btn.classList.toggle('active', t === currentTab || (t === 'webhook' && currentTab === 'meta'));
      });
    }

    wrap.querySelectorAll('.admin-nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        renderStandalone._allowRestrictedPush = false;
        currentTab = this.getAttribute('data-tab');
        updateSidebarActive();
        renderAdminTab(currentTab, document.getElementById('standaloneTabContent'));
      });
    });

    renderAdminTab(currentTab, document.getElementById('standaloneTabContent'));
  }

  function renderAdminTab(tab, container) {
    if (!container) return;
    if (isTestRestrictedUser() && (tab === 'users' || tab === 'workspaces' || tab === 'export' || tab === 'webhook' || tab === 'meta' || (tab === 'gitlab' && !renderStandalone._allowRestrictedPush))) {
      tab = 'systems';
      currentTab = 'systems';
    }
    if (tab === 'workspaces' && !isSuperAdminUser()) {
      tab = 'systems';
      currentTab = 'systems';
    }
    if (tab === 'systems') renderSystemsTab(container);
    else if (tab === 'team') renderTeamTab(container);
    else if (tab === 'gitlab') renderGitLabTab(container);
    else if (tab === 'categories') renderCategoriesTab(container);
    else if (tab === 'tags') renderTagsTab(container);
    else if (tab === 'icons') renderIconsTab(container);
    else if (tab === 'users') renderUsersTab(container);
    else if (tab === 'workspaces') renderWorkspacesTab(container);
    else if (tab === 'webhook' || tab === 'meta') renderWebhookTab(container);
    else if (tab === 'export') renderExportTab(container);
  }

  /* ==========================================================================
     SHARED ADMIN SORTING & SERIAL REORDER HELPERS
     ========================================================================== */

  var adminTableSort = {
    systems: { key: 'serial', dir: 1 },
    team: { key: 'serial', dir: 1 },
    categories: { key: 'serial', dir: 1 },
    tags: { key: 'serial', dir: 1 },
    users: { key: 'serial', dir: 1 }
  };

  function getItemSerialNum(item, fallback) {
    if (item && item.serial !== undefined && item.serial !== null && item.serial !== '') {
      var n = Number(item.serial);
      if (isFinite(n)) return n;
    }
    return fallback;
  }

  function sortRowsForAdminTable(list, tabKey, getterMap, keepAllFirst) {
    var st = adminTableSort[tabKey] || { key: 'serial', dir: 1 };
    var getter = getterMap[st.key] || getterMap.serial;
    return (list || []).map(function (item, idx) {
      return { item: item, idx: idx };
    }).sort(function (a, b) {
      if (keepAllFirst) {
        if (a.item.id === 'all' && b.item.id !== 'all') return -1;
        if (b.item.id === 'all' && a.item.id !== 'all') return 1;
      }
      var va = getter(a.item, a.idx);
      var vb = getter(b.item, b.idx);
      if (typeof va === 'number' && typeof vb === 'number') {
        var numDiff = (va - vb) * st.dir;
        return numDiff !== 0 ? numDiff : (a.idx - b.idx);
      }
      var strDiff = String(va || '').toLowerCase().localeCompare(String(vb || '').toLowerCase()) * st.dir;
      return strDiff !== 0 ? strDiff : (a.idx - b.idx);
    }).map(function (x) { return x.item; });
  }

  function renderSortTh(tabKey, colKey, label, extraAttr) {
    var st = adminTableSort[tabKey] || { key: 'serial', dir: 1 };
    var isAct = st.key === colKey;
    var arrow = isAct ? (st.dir === 1 ? '▲' : '▼') : '↕';
    return '<th class="admin-sort-th" data-sort="' + escapeHtml(colKey) + '"' + (extraAttr ? ' ' + extraAttr : '') + '>' +
      escapeHtml(label) + '<span class="admin-sort-indicator">' + arrow + '</span></th>';
  }

  function bindTableSortAndSerial(container, tbodySelector, tabKey, dmType, fullList, rerenderFn, keepAllFirst) {
    var dm = window.POUCHEN_DATA_MANAGER;
    var st = adminTableSort[tabKey] || { key: 'serial', dir: 1 };
    var canDrag = (st.key === 'serial' && st.dir === 1);

    container.querySelectorAll('.admin-sort-th[data-sort]').forEach(function (th) {
      th.addEventListener('click', function () {
        var col = this.getAttribute('data-sort');
        if (!col) return;
        if (st.key === col) {
          st.dir = st.dir === 1 ? -1 : 1;
        } else {
          st.key = col;
          st.dir = 1;
        }
        adminTableSort[tabKey] = st;
        rerenderFn();
      });
    });

    var renumBtn = container.querySelector('#btnRenumberSerials');
    if (renumBtn && dm && dm.renumberSerials) {
      renumBtn.addEventListener('click', function () {
        adminTableSort[tabKey] = { key: 'serial', dir: 1 };
        dm.renumberSerials(dmType);
        rerenderFn();
        if (window.showToast) window.showToast(t('admin.serial.renumberedToast', 'Serial sequence renumbered 1..N.'));
      });
    }

    container.querySelectorAll('.admin-serial-input').forEach(function (inp) {
      function commitSerial() {
        var id = inp.getAttribute('data-id');
        var val = Number(inp.value);
        if (!id || !isFinite(val) || val < 1 || !dm || !dm.updateSerial) {
          rerenderFn();
          return;
        }
        adminTableSort[tabKey] = { key: 'serial', dir: 1 };
        dm.updateSerial(dmType, id, val);
        rerenderFn();
      }
      inp.addEventListener('change', commitSerial);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          inp.blur();
        }
      });
      inp.addEventListener('click', function (e) { e.stopPropagation(); });
    });

    var tbody = container.querySelector(tbodySelector);
    if (!tbody || !canDrag || !dm || !dm.reorderItems) return;

    var draggedId = null;
    var rows = tbody.querySelectorAll('tr[data-id]');
    rows.forEach(function (row) {
      var rId = row.getAttribute('data-id');
      if (keepAllFirst && rId === 'all') return;
      row.setAttribute('draggable', 'true');

      row.addEventListener('dragstart', function (e) {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.closest('button') || e.target.closest('a'))) {
          e.preventDefault();
          return;
        }
        draggedId = rId;
        this.classList.add('admin-row-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', rId);
        }
      });

      row.addEventListener('dragend', function () {
        this.classList.remove('admin-row-dragging');
        rows.forEach(function (r) { r.classList.remove('admin-row-drag-over'); });
        draggedId = null;
      });

      row.addEventListener('dragover', function (e) {
        if (!draggedId || draggedId === rId) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        this.classList.add('admin-row-drag-over');
      });

      row.addEventListener('dragleave', function () {
        this.classList.remove('admin-row-drag-over');
      });

      row.addEventListener('drop', function (e) {
        e.preventDefault();
        this.classList.remove('admin-row-drag-over');
        if (!draggedId || draggedId === rId) return;

        var allIds = (fullList || []).filter(function (x) {
          return !(keepAllFirst && x.id === 'all');
        }).map(function (x) { return x.id; });

        var fromIdx = allIds.indexOf(draggedId);
        var toIdx = allIds.indexOf(rId);
        if (fromIdx !== -1 && toIdx !== -1) {
          allIds.splice(fromIdx, 1);
          allIds.splice(toIdx, 0, draggedId);
          dm.reorderItems(dmType, allIds);
          rerenderFn();
        }
      });
    });
  }

  /* ==========================================================================
     TAB 1: SYSTEMS MANAGEMENT
     ========================================================================== */

  function renderSystemsTab(container) {
    var isRestricted = isTestRestrictedUser();
    var rawSystems = window.POUCHEN_SYSTEMS || [];
    var systems = sortRowsForAdminTable(rawSystems, 'systems', {
      serial: function (s, idx) { return getItemSerialNum(s, idx + 1); },
      id: function (s) { return s.id || ''; },
      name: function (s) { return (s.name && s.name.en) || s.id || ''; },
      category: function (s) { return s.category || ''; },
      status: function (s) { return s.status || 'active'; }
    }, false);
    var canDrag = adminTableSort.systems.key === 'serial' && adminTableSort.systems.dir === 1;

    var html =
      '<div class="admin-card">' +
      '  <div class="admin-card-toolbar">' +
      '    <div class="admin-toolbar-left">' +
      '      <div class="admin-search-wrap">' +
      '        <span class="admin-search-icon">' + adminSvg('search', 14) + '</span>' +
      '        <input type="search" id="adminSysFilter" class="admin-search-field" placeholder="' + escapeHtml(t('admin.systems.searchPlaceholder', 'Search systems by name, URL, ID, or tag…')) + '">' +
      '      </div>' +
      '      <span class="admin-record-count" id="adminSysCount">' + systems.length + ' systems</span>' +
      '    </div>' +
      '    <div class="admin-toolbar-right">' +
      '      <button type="button" class="btn btn-secondary admin-h9" id="btnRenumberSerials" title="' + escapeHtml(t('admin.serial.renumberTitle', 'Sort by Serial and renumber 1..N')) + '">' +
      '        ' + adminSvg('list-ordered', 14) + ' <span>1..N</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddNewSystem">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.systems.addBtn', 'Add System')) + '</span>' +
      '      </button>' +
      (!isRestricted
        ? '      <button type="button" class="btn btn-outline-danger admin-h9" id="btnDeleteAllSystems" title="Delete All Systems">' +
          '        ' + adminSvg('trash', 14) + ' <span>' + escapeHtml(t('admin.systems.deleteAllBtn', 'Delete All')) + '</span>' +
          '      </button>'
        : '') +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead>' +
      '        <tr>' +
      renderSortTh('systems', 'serial', t('admin.table.serial', 'Serial'), 'style="width:104px;"') +
      '          <th style="width:48px; text-align:center;">Icon</th>' +
      renderSortTh('systems', 'id', t('admin.table.id', 'ID'), 'style="width:130px;"') +
      renderSortTh('systems', 'name', t('admin.table.nameUrl', 'System Name & URL')) +
      renderSortTh('systems', 'category', t('admin.table.category', 'Category'), 'style="width:120px;"') +
      renderSortTh('systems', 'status', t('admin.table.status', 'Status'), 'style="width:90px;"') +
      '          <th>Tags</th>' +
      '          <th class="col-actions" style="width:115px;">Actions</th>' +
      '        </tr>' +
      '      </thead>' +
      '      <tbody id="adminSystemsTbody">';

    systems.forEach(function (sys, idx) {
      var nameEn = (sys.name && sys.name.en) ? sys.name.en : sys.id;
      var serialVal = getItemSerialNum(sys, idx + 1);
      var rawSysIcon = (sys.icon && (sys.icon.indexOf('/') !== -1 || sys.icon.indexOf('.') !== -1 || sys.icon.indexOf('http') === 0 || sys.icon.indexOf('data:') === 0))
        ? sys.icon
        : 'assets/icons/system.png';
      var resolvedSysIcon = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.resolveIconSrc)
        ? window.POUCHEN_DATA_MANAGER.resolveIconSrc(rawSysIcon)
        : rawSysIcon;
      var fallbackSysIcon = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.resolveIconSrc)
        ? window.POUCHEN_DATA_MANAGER.resolveIconSrc('assets/icons/system.png')
        : 'assets/icons/system.png';
      var iconDisplay = '<img src="' + escapeHtml(resolvedSysIcon) + '" style="width:26px; height:26px; border-radius:4px; object-fit:contain;" alt="icon" onerror="if(!this.dataset.fb){this.dataset.fb=\'1\';this.src=\'' + escapeHtml(fallbackSysIcon) + '\';}else{this.style.display=\'none\';}">';

      html += '<tr data-id="' + escapeHtml(sys.id) + '">' +
        '  <td><div class="admin-serial-cell"><span class="admin-drag-handle' + (canDrag ? '' : ' is-disabled') + '" title="' + (canDrag ? 'Drag row to reorder' : 'Sort by Serial ▲ to drag-reorder') + '">' + adminSvg('grip', 14) + '</span><input type="number" min="1" step="1" class="admin-serial-input" data-id="' + escapeHtml(sys.id) + '" value="' + escapeHtml(String(serialVal)) + '" aria-label="Serial"></div></td>' +
        '  <td style="text-align:center;">' + iconDisplay + '</td>' +
        '  <td><span class="admin-mono-badge">' + escapeHtml(sys.id) + '</span>' +
        (sys.crossRegion ? '<br><span class="badge badge-cross-region" style="font-size:0.65rem;margin-top:2px;display:inline-flex;align-items:center;gap:4px;">' + adminSvg('globe', 11) + ' <span>Cross-Region</span></span>' : '') +
        (sys.hideFromAll ? '<br><span style="color:#f97316;font-size:0.7rem;font-weight:600;">[Hidden in ALL]</span>' : '') +
        (sys.hideFromMemberCard ? '<br><span style="color:#64748b;font-size:0.7rem;font-weight:600;">[Hidden on Member]</span>' : '') + '</td>' +
        '  <td><strong>' + escapeHtml(nameEn) + '</strong><br><span class="admin-text-sub">' + escapeHtml(sys.url) + '</span></td>' +
        '  <td><span class="card-category">' + escapeHtml(sys.category) + '</span></td>' +
        '  <td><span class="badge badge-' + (sys.status || 'active') + '">' + escapeHtml(sys.status || 'active') + '</span></td>' +
        '  <td><small>' + escapeHtml((sys.tags || []).join(', ')) + '</small></td>' +
        '  <td class="col-actions">' +
        '    <button type="button" class="admin-action-btn btn-edit-sys" data-id="' + escapeHtml(sys.id) + '" title="Edit system">' + adminSvg('edit', 14) + '</button>' +
        '    <button type="button" class="admin-action-btn btn-clone-sys" data-id="' + escapeHtml(sys.id) + '" title="Clone this system">' + adminSvg('copy', 14) + '</button>' +
        (!isRestricted ? '    <button type="button" class="admin-action-btn admin-action-danger btn-del-sys" data-id="' + escapeHtml(sys.id) + '" title="Delete system">' + adminSvg('trash', 14) + '</button>' : '') +
        '  </td>' +
        '</tr>';
    });

    html += '    </tbody>' +
      '  </table>' +
      '</div>' +
      '</div>' +
      '<div id="systemFormModal" class="admin-submodal" hidden></div>';

    container.innerHTML = html;

    bindTableSortAndSerial(container, '#adminSystemsTbody', 'systems', 'systems', rawSystems, function () {
      renderSystemsTab(container);
    }, false);

    container.querySelector('#btnAddNewSystem').addEventListener('click', function () {
      openSystemForm(null);
    });

    var delAllSysBtn = container.querySelector('#btnDeleteAllSystems');
    if (delAllSysBtn) {
      delAllSysBtn.addEventListener('click', function () {
        if (isRestricted) return;
        var sysCount = (window.POUCHEN_SYSTEMS || []).length;
        if (sysCount === 0) { alert('No systems to delete.'); return; }
        if (confirm('Delete ALL ' + sysCount + ' systems? This cannot be undone.')) {
          var allSys = (window.POUCHEN_SYSTEMS || []).slice();
          allSys.forEach(function (s) { window.POUCHEN_DATA_MANAGER.deleteSystem(s.id); });
          renderSystemsTab(container);
        }
      });
    }

    container.querySelectorAll('.btn-edit-sys').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var sys = (window.POUCHEN_SYSTEMS || []).find(function (s) { return s.id === id; });
        if (sys) openSystemForm(sys);
      });
    });

    container.querySelectorAll('.btn-clone-sys').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var sys = (window.POUCHEN_SYSTEMS || []).find(function (s) { return s.id === id; });
        if (!sys) return;

        var existingIds = (window.POUCHEN_SYSTEMS || []).map(function (s) { return s.id; });
        var baseSlug = sys.id + '-copy';
        var newId = baseSlug;
        var idx = 2;
        while (existingIds.indexOf(newId) !== -1) {
          newId = baseSlug + '-' + idx;
          idx++;
        }

        var clone = JSON.parse(JSON.stringify(sys));
        clone.id = newId;
        if (clone.name) {
          if (typeof clone.name === 'string') {
            clone.name = clone.name + ' (Copy)';
          } else {
            clone.name.en = (clone.name.en || clone.id) + ' (Copy)';
            if (clone.name.my) clone.name.my = clone.name.my + ' (Copy)';
            if (clone.name['zh-TW']) clone.name['zh-TW'] = clone.name['zh-TW'] + ' (Copy)';
            if (clone.name.vi) clone.name.vi = clone.name.vi + ' (Copy)';
          }
        }
        clone.addedAt = new Date().toISOString().split('T')[0];

        window.POUCHEN_DATA_MANAGER.addSystem(clone);
        renderSystemsTab(container);
        openSystemForm(clone);
      });
    });

    container.querySelectorAll('.btn-del-sys').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isRestricted) return;
        var id = this.getAttribute('data-id');
        if (confirm('Are you sure you want to delete system "' + id + '"?')) {
          window.POUCHEN_DATA_MANAGER.deleteSystem(id);
          renderSystemsTab(container);
        }
      });
    });

    var filterInput = container.querySelector('#adminSysFilter');
    if (filterInput) {
      filterInput.addEventListener('input', function () {
        var q = this.value.toLowerCase().trim();
        var rows = container.querySelectorAll('#adminSystemsTbody tr');
        var matched = 0;
        rows.forEach(function (row) {
          var show = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
          row.style.display = show ? '' : 'none';
          if (show) matched++;
        });
        var countEl = container.querySelector('#adminSysCount');
        if (countEl) countEl.textContent = q ? (matched + ' of ' + rows.length + ' systems') : (rows.length + ' systems');
      });
    }
  }

  function openSystemForm(sys) {
    var isEdit = !!sys;
    var formModal = document.getElementById('systemFormModal');
    if (!formModal) return;

    var categories = window.POUCHEN_CATEGORIES || [];
    var tags = window.POUCHEN_TAGS || [];
    var team = window.POUCHEN_TEAM || [];
    var currentTags = sys ? (sys.tags || []) : [];
    var currentHandler = sys ? (sys.handledBy || '') : '';
    var currentBackupBy = sys ? (sys.backupBy || []) : [];

    var defaultSysSerial = sys && sys.serial !== undefined ? sys.serial : ((window.POUCHEN_SYSTEMS || []).length + 1);

    var html =
      '<div class="admin-submodal-content">' +
      '  <div class="admin-modal-header">' +
      '    <h3>' + (isEdit ? 'Edit System: ' + sys.id : 'Add New System') + '</h3>' +
      '    <button type="button" class="admin-close-btn" id="closeSysForm" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
      '  </div>' +
      '  <form id="sysEditForm" class="form admin-form">' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Serial Order (Gallery Sequence)</span>' +
      '        <input type="number" min="1" step="1" id="sysSerial" required value="' + escapeHtml(String(defaultSysSerial)) + '">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">System Slug ID (unique)</span>' +
      '        <input type="text" id="sysId" required value="' + (sys ? escapeHtml(sys.id) : '') + '" placeholder="e.g. spc-dashboard">' +
      '      </label>' +
      '    </div>' +
      '    <div class="form-row">' +
      '      <label class="field" style="grid-column: 1 / -1;">' +
      '        <span class="field-label">System URL (http/https)</span>' +
      '        <input type="url" id="sysUrl" required value="' + (sys ? escapeHtml(sys.url) : 'https://') + '">' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Category</span>' +
      '        <select id="sysCat" required>';
    categories.forEach(function (c) {
      if (c.id === 'all') return;
      var sel = sys && sys.category === c.id ? 'selected' : '';
      html += '<option value="' + c.id + '" ' + sel + '>' + c.id.toUpperCase() + ' (' + c.key + ')</option>';
    });
    html += '   </select>' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Status</span>' +
      '        <select id="sysStatus">' +
      '          <option value="active" ' + (sys && sys.status === 'active' ? 'selected' : '') + '>Active</option>' +
      '          <option value="beta" ' + (sys && sys.status === 'beta' ? 'selected' : '') + '>Beta</option>' +
      '          <option value="maintenance" ' + (sys && sys.status === 'maintenance' ? 'selected' : '') + '>Maintenance</option>' +
      '          <option value="deprecated" ' + (sys && sys.status === 'deprecated' ? 'selected' : '') + '>Deprecated</option>' +
      '        </select>' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">System Icon (Filename auto-prefixed with assets/icons/)</span>' +
      '        <input type="text" id="sysIcon" list="sysIconList" value="' + (sys ? escapeHtml(sys.icon || '') : 'assets/icons/system.png') + '" placeholder="assets/icons/system.png">' +
      '        <datalist id="sysIconList">' +
      ((window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.getIcons) ? window.POUCHEN_DATA_MANAGER.getIcons() : []).map(function (ic) {
        return '<option value="' + escapeHtml(ic.path) + '">' + escapeHtml(ic.name) + '</option>';
      }).join('') +
      '</datalist>' +
      '        <span class="field-hint">Type or select filename from <code>assets/icons/</code> (default: <code>assets/icons/system.png</code>)</span>' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Support Handler (IT Team Contact)</span>' +
      '        <select id="sysHandledBy">' +
      '          <option value="">— Unassigned / General IT —</option>';
    team.forEach(function (m) {
      var sel = currentHandler === m.id ? 'selected' : '';
      html += '<option value="' + m.id + '" ' + sel + '>' + escapeHtml(m.name) + ' (' + escapeHtml(m.extension || m.plant || '') + ')</option>';
    });
    html += '   </select>' +
      '        <span class="field-hint">Team member handling maintenance &amp; user support</span>' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field" style="grid-column: 1 / -1;">' +
      '        <span class="field-label">Backup IT Support (select multiple members)</span>' +
      '        <div class="admin-tags-picker" id="sysBackupByPicker">';
    team.forEach(function (m) {
      var checked = currentBackupBy.indexOf(m.id) !== -1 ? 'checked' : '';
      html += '<label class="admin-chk-label"><input type="checkbox" name="sysBackupByChk" value="' + m.id + '" ' + checked + '> ' + escapeHtml(m.name) + '</label> ';
    });
    html += '        </div>' +
      '        <span class="field-hint">These members can support/cover this system as backup</span>' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field" style="grid-column: 1 / -1;">' +
      '        <span class="field-label">Tags (Select all that apply)</span>' +
      '        <div class="admin-tags-picker">';
    tags.forEach(function (t) {
      var checked = currentTags.indexOf(t.id) !== -1 ? 'checked' : '';
      html += '<label class="admin-chk-label"><input type="checkbox" name="sysTagChk" value="' + t.id + '" ' + checked + '> ' + t.id + '</label> ';
    });
    html += '   </div>' +
      '      </label>' +
      '    </div>' +

      '    <fieldset class="admin-fieldset">' +
      '      <legend>Localized Name</legend>' +
      '      <div class="form-row">' +
      '        <label class="field"><span class="field-label">English (en)</span><input type="text" id="sysNameEn" required value="' + (sys && sys.name ? escapeHtml(sys.name.en) : '') + '"></label>' +
      '        <label class="field"><span class="field-label">Burmese (my)</span><input type="text" id="sysNameMy" value="' + (sys && sys.name ? escapeHtml(sys.name.my) : '') + '"></label>' +
      '        <label class="field"><span class="field-label">Traditional Chinese (zh-TW)</span><input type="text" id="sysNameZh" value="' + (sys && sys.name ? escapeHtml(sys.name['zh-TW']) : '') + '"></label>' +
      '        <label class="field"><span class="field-label">Vietnamese (vi)</span><input type="text" id="sysNameVi" value="' + (sys && sys.name ? escapeHtml(sys.name.vi || '') : '') + '"></label>' +
      '      </div>' +
      '    </fieldset>' +

      '    <fieldset class="admin-fieldset">' +
      '      <legend>Support Scope &amp; Visibility</legend>' +
      '      <div style="display:flex; flex-direction:column; gap:10px;">' +
      '        <label class="admin-chk-label" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;cursor:pointer;">' +
      '          <input type="checkbox" id="sysCrossRegion" ' + (sys && sys.crossRegion ? 'checked' : '') + '>' +
      '          <span>Cross-Region IT Support (Allow assigning maintainer &amp; backup from other regions: MM, TW, VN)</span>' +
      '        </label>' +
      '        <label class="admin-chk-label" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;cursor:pointer;">' +
      '          <input type="checkbox" id="sysHideFromAll" ' + (sys && sys.hideFromAll ? 'checked' : '') + '>' +
      '          <span>Hide from ALL Categories (Only display when filtered by its tagged TAGs)</span>' +
      '        </label>' +
      '        <label class="admin-chk-label" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;cursor:pointer;">' +
      '          <input type="checkbox" id="sysHideFromMemberCard" ' + (sys && sys.hideFromMemberCard ? 'checked' : '') + '>' +
      '          <span>Hide from Member Card (Do not show this system on member cards in IT Team page)</span>' +
      '        </label>' +
      '      </div>' +
      '    </fieldset>' +

      '    <div class="form-footer" style="display:flex; justify-content:flex-end; gap:8px;">' +
      '      <button type="button" class="btn btn-ghost" id="cancelSysForm">Cancel</button>' +
      '      <button type="submit" class="btn btn-primary">' + (isEdit ? 'Save Changes' : 'Create System') + '</button>' +
      '    </div>' +
      '  </form>' +
      '</div>';

    formModal.innerHTML = html;
    formModal.hidden = false;

    var chkCrossRegion = formModal.querySelector('#sysCrossRegion');
    var handledBySelect = formModal.querySelector('#sysHandledBy');
    var backupPicker = formModal.querySelector('#sysBackupByPicker');

    function renderMemberPickersUI(memberList, isCross) {
      var currentSelected = (handledBySelect ? handledBySelect.value : '') || currentHandler;
      var curBackups = [];
      formModal.querySelectorAll('input[name="sysBackupByChk"]:checked').forEach(function (c) {
        curBackups.push(c.value);
      });
      if (curBackups.length === 0) curBackups = currentBackupBy.slice();

      var optHtml = '<option value="">— Unassigned / General IT —</option>';
      var chkHtml = '';

      if (isCross) {
        var regionGroups = {};
        var dm = window.POUCHEN_DATA_MANAGER;
        var availAreas = (dm && dm.getAvailableAreas) ? dm.getAvailableAreas() : [];
        availAreas.forEach(function (ar) {
          regionGroups[ar.id] = { label: ar.id + ' — ' + ar.name + ' IT Team', members: [] };
        });
        regionGroups.OTHER = { label: 'OTHER — Cross-Region IT Team', members: [] };
        memberList.forEach(function (m) {
          var a = (m.area || 'MM').toUpperCase();
          if (regionGroups[a]) regionGroups[a].members.push(m);
          else regionGroups.OTHER.members.push(m);
        });

        // 1. HandledBy Optgroups
        Object.keys(regionGroups).forEach(function (k) {
          var grp = regionGroups[k];
          if (grp.members.length > 0) {
            optHtml += '<optgroup label="' + escapeHtml(grp.label) + '">';
            grp.members.forEach(function (m) {
              var ext = m.extension || m.plant || '';
              var label = '[' + (m.area || k) + '] ' + m.name + (ext ? ' (' + ext + ')' : '');
              var sel = currentSelected === m.id ? 'selected' : '';
              optHtml += '<option value="' + m.id + '" ' + sel + '>' + escapeHtml(label) + '</option>';
            });
            optHtml += '</optgroup>';
          }
        });

        // 2. BackupBy Grouped Checkboxes
        Object.keys(regionGroups).forEach(function (k) {
          var grp = regionGroups[k];
          if (grp.members.length > 0) {
            chkHtml += '<div style="width:100%; margin:8px 0 4px; font-weight:700; font-size:0.75rem; color:var(--accent); border-bottom:1px solid var(--border); padding-bottom:2px;">' + escapeHtml(grp.label) + '</div>';
            grp.members.forEach(function (m) {
              var ext = m.extension || m.plant || '';
              var label = '[' + (m.area || k) + '] ' + m.name + (ext ? ' (' + ext + ')' : '');
              var checked = curBackups.indexOf(m.id) !== -1 ? 'checked' : '';
              chkHtml += '<label class="admin-chk-label"><input type="checkbox" name="sysBackupByChk" value="' + m.id + '" ' + checked + '> ' + escapeHtml(label) + '</label> ';
            });
          }
        });
      } else {
        memberList.forEach(function (m) {
          var ext = m.extension || m.plant || '';
          var label = m.name + (ext ? ' (' + ext + ')' : '');
          var sel = currentSelected === m.id ? 'selected' : '';
          optHtml += '<option value="' + m.id + '" ' + sel + '>' + escapeHtml(label) + '</option>';

          var checked = curBackups.indexOf(m.id) !== -1 ? 'checked' : '';
          chkHtml += '<label class="admin-chk-label"><input type="checkbox" name="sysBackupByChk" value="' + m.id + '" ' + checked + '> ' + escapeHtml(label) + '</label> ';
        });
      }

      if (handledBySelect) handledBySelect.innerHTML = optHtml;
      if (backupPicker) backupPicker.innerHTML = chkHtml;
    }

    function updateMemberPickers(isCross) {
      if (isCross && window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.fetchAllRegionMembers) {
        window.POUCHEN_DATA_MANAGER.fetchAllRegionMembers().then(function (allList) {
          renderMemberPickersUI(allList, true);
        }).catch(function () {
          renderMemberPickersUI(window.POUCHEN_DATA_MANAGER.getAllRegionMembers(), true);
        });
      } else {
        renderMemberPickersUI(team.slice(), false);
      }
    }

    if (chkCrossRegion) {
      if (sys && sys.crossRegion) {
        updateMemberPickers(true);
      }
      chkCrossRegion.addEventListener('change', function () {
        updateMemberPickers(this.checked);
      });
    }

    formModal.querySelector('#closeSysForm').addEventListener('click', function () { formModal.hidden = true; });
    formModal.querySelector('#cancelSysForm').addEventListener('click', function () { formModal.hidden = true; });

    formModal.querySelector('#sysEditForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var oldId = sys ? sys.id : '';
      var id = document.getElementById('sysId').value.trim();
      var url = document.getElementById('sysUrl').value.trim();
      var existingSystems = window.POUCHEN_SYSTEMS || [];
      var dupId = existingSystems.find(function (s) { return s.id === id && (!isEdit || s.id !== oldId); });
      if (dupId) { alert('Duplicate System Slug ID "' + id + '". Please use a unique Slug ID.'); return; }
      var cat = document.getElementById('sysCat').value;
      var status = document.getElementById('sysStatus').value;
      var icon = document.getElementById('sysIcon').value.trim();
      var handledBy = document.getElementById('sysHandledBy') ? document.getElementById('sysHandledBy').value : '';

      // Auto-prefix assets/icons/ if only filename is entered
      if (icon && !icon.includes('/') && !icon.startsWith('http://') && !icon.startsWith('https://')) {
        icon = 'assets/icons/' + icon;
      }

      var chkTags = [];
      formModal.querySelectorAll('input[name="sysTagChk"]:checked').forEach(function (c) {
        chkTags.push(c.value);
      });

      var backupBy = [];
      formModal.querySelectorAll('input[name="sysBackupByChk"]:checked').forEach(function (c) {
        backupBy.push(c.value);
      });

      var crossRegion = !!(document.getElementById('sysCrossRegion') && document.getElementById('sysCrossRegion').checked);
      var nameVi = document.getElementById('sysNameVi') ? document.getElementById('sysNameVi').value.trim() : '';

      var sysSerialEl = document.getElementById('sysSerial');
      var sysSerialVal = sysSerialEl ? Number(sysSerialEl.value) : defaultSysSerial;
      if (!isFinite(sysSerialVal) || sysSerialVal < 1) sysSerialVal = defaultSysSerial;

      var newRecord = {
        serial: sysSerialVal,
        id: id,
        name: {
          en: document.getElementById('sysNameEn').value.trim() || id,
          my: document.getElementById('sysNameMy').value.trim() || document.getElementById('sysNameEn').value.trim(),
          'zh-TW': document.getElementById('sysNameZh').value.trim() || document.getElementById('sysNameEn').value.trim(),
          vi: nameVi || (sys && sys.name ? (sys.name.vi || '') : '') || document.getElementById('sysNameEn').value.trim()
        },
        url: url,
        category: cat,
        tags: chkTags,
        status: status,
        icon: icon,
        handledBy: handledBy,
        backupBy: backupBy,
        crossRegion: crossRegion,
        hideFromAll: !!(document.getElementById('sysHideFromAll') && document.getElementById('sysHideFromAll').checked),
        hideFromMemberCard: !!(document.getElementById('sysHideFromMemberCard') && document.getElementById('sysHideFromMemberCard').checked),
        addedAt: (sys && sys.addedAt) ? sys.addedAt : new Date().toISOString().split('T')[0]
      };

      if (isEdit) {
        window.POUCHEN_DATA_MANAGER.updateSystem(oldId, newRecord);
      } else {
        window.POUCHEN_DATA_MANAGER.addSystem(newRecord);
      }

      formModal.hidden = true;
      var target = document.getElementById('standaloneTabContent');
      if (target) renderSystemsTab(target);
    });
  }

  /* ==========================================================================
     TAB: TEAM MEMBERS MANAGEMENT
     ========================================================================== */

  function renderTeamTab(container) {
    var isRestricted = isTestRestrictedUser();
    var rawTeam = window.POUCHEN_TEAM || [];
    var team = sortRowsForAdminTable(rawTeam, 'team', {
      serial: function (m, idx) { return getItemSerialNum(m, idx + 1); },
      nickname: function (m) { return m.nickname || m.name || m.id || ''; },
      name: function (m) { return m.name || m.id || ''; },
      mainCount: function (m) { return (m.mainSystems || []).length; },
      backupCount: function (m) { return (m.backupSystems || []).length; }
    }, false);
    var canDrag = adminTableSort.team.key === 'serial' && adminTableSort.team.dir === 1;

    var html =
      '<div class="admin-card">' +
      '  <div class="admin-card-toolbar">' +
      '    <div class="admin-toolbar-left">' +
      '      <div class="admin-search-wrap">' +
      '        <span class="admin-search-icon">' + adminSvg('search', 14) + '</span>' +
      '        <input type="search" id="adminTeamFilter" class="admin-search-field" placeholder="' + escapeHtml(t('admin.team.searchPlaceholder', 'Search members by name, plant, or ID…')) + '">' +
      '      </div>' +
      '      <span class="admin-record-count" id="adminTeamCount">' + team.length + ' members</span>' +
      '    </div>' +
      '    <div class="admin-toolbar-right">' +
      '      <button type="button" class="btn btn-secondary admin-h9" id="btnRenumberSerials" title="' + escapeHtml(t('admin.serial.renumberTitle', 'Sort by Serial and renumber 1..N')) + '">' +
      '        ' + adminSvg('list-ordered', 14) + ' <span>1..N</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddNewMember">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.team.addBtn', 'Add Team Member')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead>' +
      '        <tr>' +
      renderSortTh('team', 'serial', t('admin.table.serial', 'Serial'), 'style="width:104px;"') +
      '          <th style="width:48px; text-align:center;">Avatar</th>' +
      renderSortTh('team', 'nickname', t('admin.table.nickname', 'Nickname'), 'style="width:120px;"') +
      renderSortTh('team', 'name', t('admin.table.fullNameId', 'Full Name & ID')) +
      '          <th>Contacts</th>' +
      '          <th>Languages</th>' +
      renderSortTh('team', 'mainCount', t('admin.table.mainSystems', 'Main Systems')) +
      renderSortTh('team', 'backupCount', t('admin.table.backupSupport', 'Backup Support')) +
      '          <th class="col-actions" style="width:100px;">Actions</th>' +
      '        </tr>' +
      '      </thead>' +
      '      <tbody id="adminTeamTbody">';

    team.forEach(function (m, idx) {
      var serialVal = getItemSerialNum(m, idx + 1);
      var color = m.color || '#0b6bcb';
      var resolvedAvatar = m.avatar && window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.resolveIconSrc
        ? window.POUCHEN_DATA_MANAGER.resolveIconSrc(m.avatar)
        : m.avatar;
      var avatarImg = resolvedAvatar
        ? '<img src="' + escapeHtml(resolvedAvatar) + '" style="width:32px; height:32px; border-radius:50%; border:2px solid ' + color + '; object-fit:contain;" alt="avatar">'
        : '<span style="display:inline-flex; width:32px; height:32px; border-radius:50%; background:var(--surface-alt); align-items:center; justify-content:center; color:var(--text-muted);">' + adminSvg('users', 16) + '</span>';

      var flags = (m.languages || []).map(function (code) {
        if (code === 'EN') return 'EN';
        if (code === 'MM') return 'MM';
        if (code === 'TW') return 'TW';
        if (code === 'VI') return 'VI';
        return code;
      }).join(', ');

      var mainSysNames = (m.mainSystems || []).join(', ');
      var backupSysNames = (m.backupSystems || []).join(', ');
      var cleanName = (m.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();

      html += '<tr data-id="' + escapeHtml(m.id) + '">' +
        '  <td><div class="admin-serial-cell"><span class="admin-drag-handle' + (canDrag ? '' : ' is-disabled') + '" title="' + (canDrag ? 'Drag row to reorder' : 'Sort by Serial ▲ to drag-reorder') + '">' + adminSvg('grip', 14) + '</span><input type="number" min="1" step="1" class="admin-serial-input" data-id="' + escapeHtml(m.id) + '" value="' + escapeHtml(String(serialVal)) + '" aria-label="Serial"></div></td>' +
        '  <td style="text-align:center;">' + avatarImg + '</td>' +
        '  <td><strong style="color:' + color + ';">' + escapeHtml(m.nickname || m.name) + '</strong></td>' +
        '  <td><strong>' + escapeHtml(cleanName) + '</strong><br><span class="admin-mono-badge">' + escapeHtml(m.id) + '</span></td>' +
        '  <td>' +
        '    <div style="display:flex; flex-direction:column; gap:2px; font-size:0.78rem;">' +
        '      <span style="display:inline-flex; align-items:center; gap:5px; color:var(--text);">' + adminSvg('mail', 12) + ' ' + escapeHtml(m.email || '—') + '</span>' +
        (m.teams ? '      <span style="display:inline-flex; align-items:center; gap:5px; color:#6366f1;">' + adminSvg('message-square', 12) + ' Teams: ' + escapeHtml(m.teams) + '</span>' : '') +
        (m.website ? '      <span style="display:inline-flex; align-items:center; gap:5px; color:var(--accent);">' + adminSvg('globe', 12) + ' ' + escapeHtml(m.website) + '</span>' : '') +
        '      <span style="display:inline-flex; align-items:center; gap:5px; color:var(--text-muted);">' + adminSvg('phone', 12) + ' ' + escapeHtml(m.mobile || '—') + (m.extension ? ' (ext ' + escapeHtml(m.extension) + ')' : '') + '</span>' +
        '    </div>' +
        '  </td>' +
        '  <td><span class="admin-record-count" style="font-size:0.72rem;">' + escapeHtml(flags || '—') + '</span></td>' +
        '  <td><span class="badge badge-active">' + (m.mainSystems ? m.mainSystems.length : 0) + '</span> <small style="display:block; max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escapeHtml(mainSysNames) + '">' + escapeHtml(mainSysNames) + '</small></td>' +
        '  <td><span class="badge badge-beta">' + (m.backupSystems ? m.backupSystems.length : 0) + '</span> <small style="display:block; max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escapeHtml(backupSysNames) + '">' + escapeHtml(backupSysNames) + '</small></td>' +
        '  <td class="col-actions">' +
        '    <button type="button" class="admin-action-btn btn-edit-member" data-id="' + escapeHtml(m.id) + '" title="Edit member">' + adminSvg('edit', 14) + '</button>' +
        (!isRestricted ? '    <button type="button" class="admin-action-btn admin-action-danger btn-del-member" data-id="' + escapeHtml(m.id) + '" title="Delete member">' + adminSvg('trash', 14) + '</button>' : '') +
        '  </td>' +
        '</tr>';
    });

    html += '    </tbody>' +
      '  </table>' +
      '</div>' +
      '</div>' +
      '<div id="memberFormModal" class="admin-submodal" hidden></div>';

    container.innerHTML = html;

    bindTableSortAndSerial(container, '#adminTeamTbody', 'team', 'team', rawTeam, function () {
      renderTeamTab(container);
    }, false);

    container.querySelector('#btnAddNewMember').addEventListener('click', function () {
      openMemberForm(null);
    });

    container.querySelectorAll('.btn-edit-member').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var member = (window.POUCHEN_TEAM || []).find(function (m) { return m.id === id; });
        if (member) openMemberForm(member);
      });
    });

    container.querySelectorAll('.btn-del-member').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isRestricted) return;
        var id = this.getAttribute('data-id');
        if (confirm('Are you sure you want to delete member "' + id + '"?')) {
          window.POUCHEN_DATA_MANAGER.deleteTeamMember(id);
          renderTeamTab(container);
        }
      });
    });

    var filterInput = container.querySelector('#adminTeamFilter');
    if (filterInput) {
      filterInput.addEventListener('input', function () {
        var q = this.value.toLowerCase().trim();
        var rows = container.querySelectorAll('#adminTeamTbody tr');
        var matched = 0;
        rows.forEach(function (row) {
          var show = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
          row.style.display = show ? '' : 'none';
          if (show) matched++;
        });
        var countEl = container.querySelector('#adminTeamCount');
        if (countEl) countEl.textContent = q ? (matched + ' of ' + rows.length + ' members') : (rows.length + ' members');
      });
    }
  }

  function openMemberForm(member) {
    var isEdit = !!member;
    var formModal = document.getElementById('memberFormModal');
    if (!formModal) return;

    var allSystems = window.POUCHEN_SYSTEMS || [];
    var currentMain = member ? (member.mainSystems || []) : [];
    var currentBackup = member ? (member.backupSystems || []) : [];
    var currentLangs = member ? (member.languages || ['EN', 'MM']) : ['EN', 'MM'];
    var currentCleanName = member ? (member.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim() : '';
    var defaultMemSerial = member && member.serial !== undefined ? member.serial : ((window.POUCHEN_TEAM || []).length + 1);

    var html =
      '<div class="admin-submodal-content" style="max-width:760px;">' +
      '  <div class="admin-modal-header">' +
      '    <h3>' + (isEdit ? 'Edit Member: ' + escapeHtml(member.nickname || member.id) : 'Add New Team Member') + '</h3>' +
      '    <button type="button" class="admin-close-btn" id="closeMemberForm" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
      '  </div>' +
      '  <form id="memberEditForm" class="form admin-form">' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Serial Order (Team Directory Sequence)</span>' +
      '        <input type="number" min="1" step="1" id="memSerial" required value="' + escapeHtml(String(defaultMemSerial)) + '">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Member ID / Slug (unique)</span>' +
      '        <input type="text" id="memId" required ' + (isEdit ? 'readonly' : '') + ' value="' + (member ? escapeHtml(member.id || '') : '') + '" placeholder="e.g. tinghah, harrylihhz, sawdayechan">' +
      '      </label>' +
      '    </div>' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Nickname (Display Callout)</span>' +
      '        <input type="text" id="memNickname" required value="' + (member ? escapeHtml(member.nickname || '') : '') + '" placeholder="e.g. Ting, Henry, DD">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Full Name (Only Full Name)</span>' +
      '        <input type="text" id="memName" required value="' + escapeHtml(currentCleanName) + '" placeholder="e.g. Htet Aung Hlaing">' +
      '        <span class="field-hint">Note: <code>(id)</code> is taken automatically from Member ID</span>' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Email Address (Company Email)</span>' +
      '        <input type="email" id="memEmail" required value="' + (member ? escapeHtml(member.email || '') : '') + '" placeholder="e.g. ting.hah@pouchen.com.mm">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.team.websiteUrlLabel', 'Website URL (Optional)')) + '</span>' +
      '        <input type="url" id="memWebsite" value="' + (member ? escapeHtml(member.website || '') : '') + '" placeholder="https://example.pouchen.com">' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Plant / Factory Location</span>' +
      '        <input type="text" id="memPlant" value="' + (member ? escapeHtml(member.plant || '') : 'B150 ( PMA ) | PCB IT Team') + '" placeholder="e.g. B150 ( PMA ) or B160">' +
      '        <span class="field-hint">Used for Plant filter buttons in Team banner</span>' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Microsoft Teams Email</span>' +
      '        <input type="email" id="memTeams" value="' + (member ? escapeHtml(member.teams || '') : '') + '" placeholder="e.g. ting.hah@pouchen.com">' +
      '        <span class="field-hint">Redirects to: https://teams.microsoft.com/l/chat/0/0?users={teams}</span>' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Extension / Desk Phone (Shows First)</span>' +
      '        <input type="text" id="memExtension" value="' + (member ? escapeHtml(member.extension || '') : 'Ext: ') + '" placeholder="e.g. Ext: 2093">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Mobile Number</span>' +
      '        <input type="text" id="memMobile" value="' + (member ? escapeHtml(member.mobile || '') : '+959 ') + '" placeholder="e.g. +959 786579514">' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field" style="grid-column: 1 / -1;">' +
      '        <span class="field-label">Theme Color &amp; Avatar Path</span>' +
      '        <div style="display:flex; gap:8px;">' +
      '          <input type="color" id="memColor" style="width:48px; height:42px; padding:2px; border:1px solid var(--border); border-radius:6px;" value="' + (member ? escapeHtml(member.color || '#0b6bcb') : '#0b6bcb') + '">' +
      '          <input type="text" id="memAvatar" style="flex:1;" value="' + (member ? escapeHtml(member.avatar || '') : 'assets/icons/avatar.svg') + '" placeholder="e.g. assets/icons/avatar.svg">' +
      '        </div>' +
      '      </label>' +
      '    </div>' +

      '    <div class="field">' +
      '      <span class="field-label">Spoken &amp; Support Languages</span>' +
      '      <div style="display:flex; gap:16px; margin-top:4px;">' +
      '        <label class="admin-chk-label"><input type="checkbox" name="memLangChk" value="EN" ' + (currentLangs.indexOf('EN') !== -1 ? 'checked' : '') + '> English (EN)</label>' +
      '        <label class="admin-chk-label"><input type="checkbox" name="memLangChk" value="MM" ' + (currentLangs.indexOf('MM') !== -1 ? 'checked' : '') + '> Burmese (MM)</label>' +
      '        <label class="admin-chk-label"><input type="checkbox" name="memLangChk" value="TW" ' + (currentLangs.indexOf('TW') !== -1 ? 'checked' : '') + '> Traditional Chinese (TW)</label>' +
      '        <label class="admin-chk-label"><input type="checkbox" name="memLangChk" value="VI" ' + (currentLangs.indexOf('VI') !== -1 ? 'checked' : '') + '> Vietnamese (VI)</label>' +
      '      </div>' +
      '    </div>' +

      '    <fieldset class="admin-fieldset" style="margin-top:12px;">' +
      '      <legend style="display:inline-flex;align-items:center;gap:6px;">' + adminSvg('shield', 14) + ' Main Systems Assigned (One per line or select from catalog)</legend>' +
      '      <textarea id="memMainSystems" rows="4" style="min-height:90px; line-height:1.4;" placeholder="SHOE MES SYSTEM&#10;SHOE MPS SYSTEM&#10;Shoe Legacy report">' + escapeHtml(currentMain.join('\n')) + '</textarea>' +
      '      <div style="margin-top:6px; display:flex; flex-wrap:wrap; gap:4px; max-height:80px; overflow-y:auto;">' +
      '        <small style="opacity:0.7; width:100%;">Click to append system name:</small>';
    allSystems.forEach(function (s) {
      var sName = (s.name && s.name.en) ? s.name.en : s.id;
      html += '<button type="button" class="btn-sm btn-ghost btn-append-main" data-val="' + escapeHtml(sName) + '">+ ' + escapeHtml(sName) + '</button> ';
    });
    html += '   </div>' +
      '    </fieldset>' +

      '    <fieldset class="admin-fieldset" style="margin-top:12px;">' +
      '      <legend style="display:inline-flex;align-items:center;gap:6px;">' + adminSvg('users', 14) + ' Backup Support Systems (One per line or select from catalog)</legend>' +
      '      <textarea id="memBackupSystems" rows="4" style="min-height:90px; line-height:1.4;" placeholder="SOLE MPS SYSTEM&#10;WMS&#10;QMgt">' + escapeHtml(currentBackup.join('\n')) + '</textarea>' +
      '      <div style="margin-top:6px; display:flex; flex-wrap:wrap; gap:4px; max-height:80px; overflow-y:auto;">' +
      '        <small style="opacity:0.7; width:100%;">Click to append system name:</small>';
    allSystems.forEach(function (s) {
      var sName = (s.name && s.name.en) ? s.name.en : s.id;
      html += '<button type="button" class="btn-sm btn-ghost btn-append-backup" data-val="' + escapeHtml(sName) + '">+ ' + escapeHtml(sName) + '</button> ';
    });
    html += '   </div>' +
      '    </fieldset>' +

      '    <div class="form-footer" style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">' +
      '      <button type="button" class="btn btn-ghost" id="cancelMemberForm">Cancel</button>' +
      '      <button type="submit" class="btn btn-primary">' + (isEdit ? 'Save Member' : 'Create Member') + '</button>' +
      '    </div>' +
      '  </form>' +
      '</div>';

    formModal.innerHTML = html;
    formModal.hidden = false;

    formModal.querySelector('#closeMemberForm').addEventListener('click', function () { formModal.hidden = true; });
    formModal.querySelector('#cancelMemberForm').addEventListener('click', function () { formModal.hidden = true; });

    // Quick append buttons
    formModal.querySelectorAll('.btn-append-main').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ta = formModal.querySelector('#memMainSystems');
        var val = this.getAttribute('data-val');
        var lines = ta.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (lines.indexOf(val) === -1) {
          lines.push(val);
          ta.value = lines.join('\n');
        }
      });
    });

    formModal.querySelectorAll('.btn-append-backup').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ta = formModal.querySelector('#memBackupSystems');
        var val = this.getAttribute('data-val');
        var lines = ta.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (lines.indexOf(val) === -1) {
          lines.push(val);
          ta.value = lines.join('\n');
        }
      });
    });

    formModal.querySelector('#memberEditForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var id = document.getElementById('memId').value.trim();
      var nickname = document.getElementById('memNickname').value.trim();
      var name = document.getElementById('memName').value.trim().replace(/\s*\([^)]*\)\s*$/, '').trim();
      var email = document.getElementById('memEmail').value.trim();
      var rawWebsite = document.getElementById('memWebsite') ? document.getElementById('memWebsite').value.trim() : '';
      var website = rawWebsite;
      if (website && !/^https?:\/\//i.test(website)) {
        website = 'https://' + website.replace(/^\/+/, '');
      }
      var teams = document.getElementById('memTeams') ? document.getElementById('memTeams').value.trim() : '';
      var mobile = document.getElementById('memMobile').value.trim();
      var extension = document.getElementById('memExtension').value.trim();
      var plant = document.getElementById('memPlant').value.trim();
      var color = document.getElementById('memColor').value.trim();
      var avatar = document.getElementById('memAvatar').value.trim();

      var langs = [];
      formModal.querySelectorAll('input[name="memLangChk"]:checked').forEach(function (c) {
        langs.push(c.value);
      });

      var mainLines = document.getElementById('memMainSystems').value.split('\n')
        .map(function (s) { return s.trim(); }).filter(Boolean);
      var backupLines = document.getElementById('memBackupSystems').value.split('\n')
        .map(function (s) { return s.trim(); }).filter(Boolean);

      var memSerialEl = document.getElementById('memSerial');
      var memSerialVal = memSerialEl ? Number(memSerialEl.value) : defaultMemSerial;
      if (!isFinite(memSerialVal) || memSerialVal < 1) memSerialVal = defaultMemSerial;

      var newRecord = {
        serial: memSerialVal,
        id: id,
        nickname: nickname,
        name: name,
        email: email,
        teams: teams || '',
        website: website || '',
        mobile: mobile,
        extension: extension,
        plant: plant,
        color: color,
        avatar: avatar || 'assets/icons/avatar.svg',
        languages: langs,
        mainSystems: mainLines,
        backupSystems: backupLines
      };

      if (isEdit) {
        window.POUCHEN_DATA_MANAGER.updateTeamMember(id, newRecord);
      } else {
        window.POUCHEN_DATA_MANAGER.addTeamMember(newRecord);
      }

      formModal.hidden = true;
      var target = document.getElementById('standaloneTabContent');
      if (target) renderTeamTab(target);
    });
  }

  /* ==========================================================================
     TAB 2: CATEGORIES MANAGEMENT
     ========================================================================== */

  function openSimpleTaxonomyForm(kind, item, onSaved) {
    var isCat = kind === 'category';
    var modalId = isCat ? 'categoryFormModal' : 'tagFormModal';
    var formModal = document.getElementById(modalId);
    if (!formModal) return;

    var isEdit = !!item;
    var list = isCat ? (window.POUCHEN_CATEGORIES || []) : (window.POUCHEN_TAGS || []);
    var maxSerial = 0;
    list.forEach(function (x) {
      if (isCat && x.id === 'all') return;
      var s = Number(x.serial);
      if (isFinite(s) && s > maxSerial) maxSerial = s;
    });
    var defaultSerial = (item && item.serial !== undefined) ? item.serial : (maxSerial + 1);
    var lbl = (item && item.label) || {};
    var defEn = lbl.en || (item ? item.id.toUpperCase() : '');
    var initBorderColor = '';
    var initBorderPx = 0;
    if (!isCat) {
      var rawBCol = (item && item.borderColor !== undefined) ? String(item.borderColor || '').trim() : (item && item.id === 'prd' ? '#10b981' : (item && item.id === 'qas' ? '#f59e0b' : ''));
      var rawBPx = (item && item.borderPx !== undefined) ? parseInt(String(item.borderPx || 0), 10) : (item && (item.id === 'prd' || item.id === 'qas') ? 2 : 0);
      if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(rawBCol) && isFinite(rawBPx) && rawBPx > 0) {
        initBorderColor = rawBCol.toLowerCase();
        initBorderPx = Math.min(12, Math.max(1, rawBPx));
      }
    }
    var tagBorderSwatches = ['#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#64748b'];
    var tagBorderPxOpts = [0, 1, 2, 3, 4, 5, 6];
    if (initBorderPx > 0 && tagBorderPxOpts.indexOf(initBorderPx) === -1) tagBorderPxOpts.push(initBorderPx);
    tagBorderPxOpts.sort(function (a, b) { return a - b; });

    var tagBorderSectionHtml = isCat ? '' : (
      '    <div class="admin-tag-border-box">' +
      '      <div class="form-row">' +
      '        <div class="field">' +
      '          <span class="field-label">' + escapeHtml(t('admin.tags.borderColor', 'Card Border Color')) + '</span>' +
      '          <input type="hidden" id="taxBorderColor" value="' + escapeHtml(initBorderColor) + '">' +
      '          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
      '            <button type="button" class="btn btn-secondary btn-sm' + (!initBorderColor ? ' active' : '') + '" id="btnTagBorderNone" style="height:26px;padding:0 8px;font-size:0.74rem;">None</button>' +
      tagBorderSwatches.map(function (hex) {
        return '<button type="button" class="ws-color-swatch tag-border-swatch' + (initBorderColor === hex ? ' active' : '') + '" data-color="' + hex + '" style="background:' + hex + ';" title="' + hex + '"></button>';
      }).join('') +
      '            <input type="color" id="taxBorderColorPicker" value="' + escapeHtml(initBorderColor || '#3b82f6') + '" title="Pick custom border color" style="width:28px;height:26px;padding:1px;border:1px solid var(--border);border-radius:4px;cursor:pointer;">' +
      '            <code id="taxBorderColorText" style="font-size:0.75rem;">' + escapeHtml(initBorderColor || 'none') + '</code>' +
      '          </div>' +
      '        </div>' +
      '        <label class="field">' +
      '          <span class="field-label">' + escapeHtml(t('admin.tags.borderPx', 'Border Width (px)')) + '</span>' +
      '          <select id="taxBorderPx">' +
      tagBorderPxOpts.map(function (pxVal) {
        var lblTxt = pxVal === 0 ? 'None (0px)' : (pxVal + ' px');
        return '<option value="' + pxVal + '"' + (initBorderPx === pxVal ? ' selected' : '') + '>' + lblTxt + '</option>';
      }).join('') +
      '          </select>' +
      '        </label>' +
      '      </div>' +
      '      <div class="admin-tag-border-preview-row">' +
      '        <span class="admin-text-sub">' + escapeHtml(t('admin.tags.borderPreview', 'Card Border Preview:')) + '</span>' +
      '        <span id="taxBorderPreviewPill" class="admin-tag-border-preview-card">System Card</span>' +
      '      </div>' +
      '    </div>'
    );

    formModal.innerHTML =
      '<div class="admin-submodal-content" style="max-width:580px;">' +
      '  <div class="admin-modal-header">' +
      '    <h3>' + (isEdit ? ('Edit ' + (isCat ? 'Category' : 'Tag') + ': ' + escapeHtml(item.id)) : ('Add New ' + (isCat ? 'Category' : 'Tag'))) + '</h3>' +
      '    <button type="button" class="admin-close-btn" id="closeTaxForm" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
      '  </div>' +
      '  <form id="taxEditForm" class="form admin-form">' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Serial Order</span>' +
      '        <input type="number" min="1" step="1" id="taxSerial" required value="' + escapeHtml(String(defaultSerial)) + '">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">' + (isCat ? 'Category ID' : 'Tag ID') + ' (lowercase slug)</span>' +
      '        <input type="text" id="taxId" required value="' + (item ? escapeHtml(item.id) : '') + '" placeholder="' + (isCat ? 'e.g. logistics' : 'e.g. sap') + '">' +
      '      </label>' +
      '    </div>' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">English Name / Label</span>' +
      '        <input type="text" id="taxLabelEn" required value="' + escapeHtml(defEn) + '" placeholder="' + (isCat ? 'e.g. LOGISTICS' : 'e.g. SAP') + '">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Translation Key</span>' +
      '        <input type="text" id="taxKey" value="' + (item ? escapeHtml(item.key || '') : '') + '" placeholder="Auto: ' + (isCat ? 'category.' : 'tag.') + '{id}">' +
      '      </label>' +
      '    </div>' +
      '    <div class="form-row">' +
      '      <label class="field"><span class="field-label">Burmese (my)</span><input type="text" id="taxLabelMy" value="' + escapeHtml(lbl.my || '') + '"></label>' +
      '      <label class="field"><span class="field-label">Traditional Chinese (zh-TW)</span><input type="text" id="taxLabelZh" value="' + escapeHtml(lbl['zh-TW'] || '') + '"></label>' +
      '      <label class="field"><span class="field-label">Vietnamese (vi)</span><input type="text" id="taxLabelVi" value="' + escapeHtml(lbl.vi || '') + '"></label>' +
      '    </div>' +
      tagBorderSectionHtml +
      '    <div class="form-footer" style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">' +
      '      <button type="button" class="btn btn-ghost" id="cancelTaxForm">Cancel</button>' +
      '      <button type="submit" class="btn btn-primary">' + (isEdit ? 'Save Changes' : ('Create ' + (isCat ? 'Category' : 'Tag'))) + '</button>' +
      '    </div>' +
      '  </form>' +
      '</div>';

    formModal.hidden = false;
    formModal.querySelector('#closeTaxForm').addEventListener('click', function () { formModal.hidden = true; });
    formModal.querySelector('#cancelTaxForm').addEventListener('click', function () { formModal.hidden = true; });

    if (!isCat) {
      var bColorInput = formModal.querySelector('#taxBorderColor');
      var bColorPicker = formModal.querySelector('#taxBorderColorPicker');
      var bColorText = formModal.querySelector('#taxBorderColorText');
      var bPxSelect = formModal.querySelector('#taxBorderPx');
      var bNoneBtn = formModal.querySelector('#btnTagBorderNone');
      var bPreviewPill = formModal.querySelector('#taxBorderPreviewPill');

      function syncBorderPreviewUI() {
        var col = (bColorInput ? bColorInput.value : '').trim();
        var px = parseInt(bPxSelect ? bPxSelect.value : '0', 10) || 0;
        if (bColorText) bColorText.textContent = (col && px > 0) ? col : (col || 'none');
        if (bNoneBtn) bNoneBtn.classList.toggle('active', !col || px <= 0);
        formModal.querySelectorAll('.tag-border-swatch').forEach(function (sw) {
          sw.classList.toggle('active', Boolean(col && sw.getAttribute('data-color') === col));
        });
        if (bPreviewPill) {
          if (col && px > 0) {
            bPreviewPill.style.border = px + 'px solid ' + col;
            bPreviewPill.textContent = px + 'px · ' + col;
          } else {
            bPreviewPill.style.border = '2px solid var(--border)';
            bPreviewPill.textContent = 'Default (None)';
          }
        }
      }

      syncBorderPreviewUI();

      if (bNoneBtn) {
        bNoneBtn.addEventListener('click', function () {
          if (bColorInput) bColorInput.value = '';
          if (bPxSelect) bPxSelect.value = '0';
          syncBorderPreviewUI();
        });
      }

      formModal.querySelectorAll('.tag-border-swatch').forEach(function (sw) {
        sw.addEventListener('click', function () {
          var hex = this.getAttribute('data-color') || '';
          if (bColorInput) bColorInput.value = hex;
          if (bColorPicker && hex) bColorPicker.value = hex;
          if (bPxSelect && (parseInt(bPxSelect.value, 10) || 0) <= 0) {
            bPxSelect.value = '2';
          }
          syncBorderPreviewUI();
        });
      });

      if (bColorPicker) {
        bColorPicker.addEventListener('input', function () {
          var hex = this.value;
          if (bColorInput) bColorInput.value = hex;
          if (bPxSelect && (parseInt(bPxSelect.value, 10) || 0) <= 0) {
            bPxSelect.value = '2';
          }
          syncBorderPreviewUI();
        });
      }

      if (bPxSelect) {
        bPxSelect.addEventListener('change', function () {
          var px = parseInt(this.value, 10) || 0;
          if (px <= 0) {
            if (bColorInput) bColorInput.value = '';
          } else if (bColorInput && !bColorInput.value && bColorPicker) {
            bColorInput.value = bColorPicker.value || '#3b82f6';
          }
          syncBorderPreviewUI();
        });
      }
    }

    formModal.querySelector('#taxEditForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var rawId = formModal.querySelector('#taxId').value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
      if (!rawId || (isCat && rawId === 'all')) {
        alert('Please enter a valid unique ID.');
        return;
      }
      var dup = list.find(function (x) { return x.id === rawId && (!isEdit || x.id !== item.id); });
      if (dup) {
        alert('Duplicate ID "' + rawId + '" already exists.');
        return;
      }
      var sVal = Number(formModal.querySelector('#taxSerial').value);
      if (!isFinite(sVal) || sVal < 1) sVal = defaultSerial;
      var enVal = formModal.querySelector('#taxLabelEn').value.trim() || rawId.toUpperCase();
      var myVal = formModal.querySelector('#taxLabelMy').value.trim() || enVal;
      var zhVal = formModal.querySelector('#taxLabelZh').value.trim() || enVal;
      var viVal = formModal.querySelector('#taxLabelVi').value.trim() || enVal;
      var keyVal = formModal.querySelector('#taxKey').value.trim() || ((isCat ? 'category.' : 'tag.') + rawId);

      var payload = {
        serial: sVal,
        id: rawId,
        key: keyVal,
        label: { en: enVal, my: myVal, 'zh-TW': zhVal, vi: viVal }
      };
      if (!isCat) {
        var bCol = (formModal.querySelector('#taxBorderColor') ? formModal.querySelector('#taxBorderColor').value : '').trim();
        var bPx = parseInt(formModal.querySelector('#taxBorderPx') ? formModal.querySelector('#taxBorderPx').value : '0', 10) || 0;
        if (!bCol || bPx <= 0) {
          payload.borderColor = '';
          payload.borderPx = 0;
        } else {
          payload.borderColor = bCol.toLowerCase();
          payload.borderPx = Math.min(12, Math.max(1, bPx));
        }
      }

      var dm = window.POUCHEN_DATA_MANAGER;
      if (isCat) {
        if (isEdit) dm.updateCategory(item.id, payload);
        else dm.addCategory(payload);
      } else {
        if (isEdit) dm.updateTag(item.id, payload);
        else dm.addTag(payload);
      }
      formModal.hidden = true;
      onSaved();
    });
  }

  function renderCategoriesTab(container) {
    var isRestricted = isTestRestrictedUser();
    var rawCategories = window.POUCHEN_CATEGORIES || [];
    var categories = sortRowsForAdminTable(rawCategories, 'categories', {
      serial: function (c, idx) { return c.id === 'all' ? 0 : getItemSerialNum(c, idx); },
      id: function (c) { return c.id || ''; },
      label: function (c) { return (c.label && c.label.en) || c.id || ''; }
    }, true);
    var canDrag = adminTableSort.categories.key === 'serial' && adminTableSort.categories.dir === 1;

    var html =
      '<div class="admin-card">' +
      '  <div class="admin-card-toolbar">' +
      '    <div class="admin-toolbar-left">' +
      '      <div class="admin-search-wrap">' +
      '        <span class="admin-search-icon">' + adminSvg('search', 14) + '</span>' +
      '        <input type="search" id="adminCatFilter" class="admin-search-field" placeholder="' + escapeHtml(t('admin.categories.searchPlaceholder', 'Search categories…')) + '">' +
      '      </div>' +
      '      <span class="admin-record-count" id="adminCatCount">' + categories.length + ' categories</span>' +
      '    </div>' +
      '    <div class="admin-toolbar-right">' +
      '      <button type="button" class="btn btn-secondary admin-h9" id="btnRenumberSerials" title="' + escapeHtml(t('admin.serial.renumberTitle', 'Sort by Serial and renumber 1..N')) + '">' +
      '        ' + adminSvg('list-ordered', 14) + ' <span>1..N</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddCat">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.categories.addBtn', 'Add Category')) + '</span>' +
      '      </button>' +
      (!isRestricted
        ? '      <button type="button" class="btn btn-outline-danger admin-h9" id="btnDeleteAllCats" title="Delete All Categories">' +
          '        ' + adminSvg('trash', 14) + ' <span>' + escapeHtml(t('admin.systems.deleteAllBtn', 'Delete All')) + '</span>' +
          '      </button>'
        : '') +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead><tr>' +
      renderSortTh('categories', 'serial', t('admin.table.serial', 'Serial'), 'style="width:104px;"') +
      renderSortTh('categories', 'id', t('admin.table.id', 'ID'), 'style="width:180px;"') +
      renderSortTh('categories', 'label', t('admin.table.labelKey', 'Label & Translation Key')) +
      '<th class="col-actions" style="width:140px;">Actions</th></tr></thead>' +
      '      <tbody id="adminCatsTbody">';

    categories.forEach(function (c, idx) {
      var labelEn = (c.label && c.label.en) || c.id.toUpperCase();
      var serialVal = c.id === 'all' ? 0 : getItemSerialNum(c, idx);
      var serialCell = c.id === 'all'
        ? '<span class="admin-lock-badge" title="Fixed first">0</span>'
        : '<div class="admin-serial-cell"><span class="admin-drag-handle' + (canDrag ? '' : ' is-disabled') + '" title="' + (canDrag ? 'Drag row to reorder' : 'Sort by Serial ▲ to drag-reorder') + '">' + adminSvg('grip', 14) + '</span><input type="number" min="1" step="1" class="admin-serial-input" data-id="' + escapeHtml(c.id) + '" value="' + escapeHtml(String(serialVal)) + '" aria-label="Serial"></div>';

      html += '<tr data-id="' + escapeHtml(c.id) + '">' +
        '  <td>' + serialCell + '</td>' +
        '  <td><span class="admin-mono-badge">' + escapeHtml(c.id) + '</span></td>' +
        '  <td><strong>' + escapeHtml(labelEn) + '</strong> <span class="admin-text-sub">(' + escapeHtml(c.key || '') + ')</span></td>' +
        '  <td class="col-actions">' +
        (c.id === 'all'
          ? '<span class="admin-lock-badge">' + adminSvg('lock', 12) + ' <span>' + escapeHtml(t('admin.categories.systemDefault', 'System Default')) + '</span></span>'
          : '<button type="button" class="admin-action-btn btn-edit-cat" data-id="' + escapeHtml(c.id) + '" title="Edit category">' + adminSvg('edit', 14) + '</button>' +
            (!isRestricted ? '<button type="button" class="admin-action-btn admin-action-danger btn-del-cat" data-id="' + escapeHtml(c.id) + '" title="Delete category">' + adminSvg('trash', 14) + '</button>' : '')) +
        '  </td>' +
        '</tr>';
    });

    html += '</tbody></table></div></div><div id="categoryFormModal" class="admin-submodal" hidden></div>';
    container.innerHTML = html;

    bindTableSortAndSerial(container, '#adminCatsTbody', 'categories', 'categories', rawCategories, function () {
      renderCategoriesTab(container);
    }, true);

    container.querySelector('#btnAddCat').addEventListener('click', function () {
      openSimpleTaxonomyForm('category', null, function () { renderCategoriesTab(container); });
    });

    var delAllCatsBtn = container.querySelector('#btnDeleteAllCats');
    if (delAllCatsBtn) {
      delAllCatsBtn.addEventListener('click', function () {
        if (isRestricted) return;
        if (confirm('Delete ALL categories (except system "all")? This cannot be undone.')) {
          var cats = (window.POUCHEN_CATEGORIES || []).filter(function (c) { return c.id !== 'all'; });
          cats.forEach(function (c) { window.POUCHEN_DATA_MANAGER.deleteCategory(c.id); });
          renderCategoriesTab(container);
        }
      });
    }

    container.querySelectorAll('.btn-edit-cat').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var cat = rawCategories.find(function (c) { return c.id === id; });
        if (cat) openSimpleTaxonomyForm('category', cat, function () { renderCategoriesTab(container); });
      });
    });

    container.querySelectorAll('.btn-del-cat').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isRestricted) return;
        var id = this.getAttribute('data-id');
        if (confirm('Delete category "' + id + '"?')) {
          window.POUCHEN_DATA_MANAGER.deleteCategory(id);
          renderCategoriesTab(container);
        }
      });
    });

    var catFilter = container.querySelector('#adminCatFilter');
    if (catFilter) {
      catFilter.addEventListener('input', function () {
        var q = this.value.toLowerCase().trim();
        var rows = container.querySelectorAll('#adminCatsTbody tr');
        var matched = 0;
        rows.forEach(function (row) {
          var show = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
          row.style.display = show ? '' : 'none';
          if (show) matched++;
        });
        var countEl = container.querySelector('#adminCatCount');
        if (countEl) countEl.textContent = q ? (matched + ' of ' + rows.length + ' categories') : (rows.length + ' categories');
      });
    }
  }

  function renderTagsTab(container) {
    var isRestricted = isTestRestrictedUser();
    var rawTags = window.POUCHEN_TAGS || [];
    var tags = sortRowsForAdminTable(rawTags, 'tags', {
      serial: function (tg, idx) { return getItemSerialNum(tg, idx + 1); },
      id: function (tg) { return tg.id || ''; },
      label: function (tg) { return (tg.label && tg.label.en) || tg.id || ''; }
    }, false);
    var canDrag = adminTableSort.tags.key === 'serial' && adminTableSort.tags.dir === 1;

    var html =
      '<div class="admin-card">' +
      '  <div class="admin-card-toolbar">' +
      '    <div class="admin-toolbar-left">' +
      '      <div class="admin-search-wrap">' +
      '        <span class="admin-search-icon">' + adminSvg('search', 14) + '</span>' +
      '        <input type="search" id="adminTagFilter" class="admin-search-field" placeholder="' + escapeHtml(t('admin.tags.searchPlaceholder', 'Search tags…')) + '">' +
      '      </div>' +
      '      <span class="admin-record-count" id="adminTagCount">' + tags.length + ' tags</span>' +
      '    </div>' +
      '    <div class="admin-toolbar-right">' +
      '      <button type="button" class="btn btn-secondary admin-h9" id="btnRenumberSerials" title="' + escapeHtml(t('admin.serial.renumberTitle', 'Sort by Serial and renumber 1..N')) + '">' +
      '        ' + adminSvg('list-ordered', 14) + ' <span>1..N</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddTag">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.tags.addBtn', 'Add Tag')) + '</span>' +
      '      </button>' +
      (!isRestricted
        ? '      <button type="button" class="btn btn-outline-danger admin-h9" id="btnDeleteAllTags" title="Delete All Tags">' +
          '        ' + adminSvg('trash', 14) + ' <span>' + escapeHtml(t('admin.systems.deleteAllBtn', 'Delete All')) + '</span>' +
          '      </button>'
        : '') +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead><tr>' +
      renderSortTh('tags', 'serial', t('admin.table.serial', 'Serial'), 'style="width:104px;"') +
      renderSortTh('tags', 'id', t('admin.table.id', 'ID'), 'style="width:180px;"') +
      renderSortTh('tags', 'label', t('admin.table.labelKey', 'Label & Translation Key')) +
      '<th style="width:180px;">' + escapeHtml(t('admin.tags.colBorder', 'Card Border')) + '</th>' +
      '<th class="col-actions" style="width:140px;">Actions</th></tr></thead>' +
      '      <tbody id="adminTagsTbody">';

    tags.forEach(function (tag, idx) {
      var labelEn = (tag.label && tag.label.en) || tag.id.toUpperCase();
      var serialVal = getItemSerialNum(tag, idx + 1);
      var bCol = String(tag.borderColor || '').trim();
      var bPx = parseInt(String(tag.borderPx || 0), 10) || 0;
      var borderCellHtml = (bCol && bPx > 0)
        ? '<span class="admin-tag-border-badge"><span class="admin-tag-border-dot" style="border-color:' + escapeHtml(bCol) + ';border-width:' + Math.min(4, bPx) + 'px;background:' + escapeHtml(bCol) + '22;"></span><code>' + bPx + 'px · ' + escapeHtml(bCol) + '</code></span>'
        : '<span class="admin-text-sub">None</span>';
      html += '<tr data-id="' + escapeHtml(tag.id) + '">' +
        '  <td><div class="admin-serial-cell"><span class="admin-drag-handle' + (canDrag ? '' : ' is-disabled') + '" title="' + (canDrag ? 'Drag row to reorder' : 'Sort by Serial ▲ to drag-reorder') + '">' + adminSvg('grip', 14) + '</span><input type="number" min="1" step="1" class="admin-serial-input" data-id="' + escapeHtml(tag.id) + '" value="' + escapeHtml(String(serialVal)) + '" aria-label="Serial"></div></td>' +
        '  <td><span class="admin-mono-badge">' + escapeHtml(tag.id) + '</span></td>' +
        '  <td><strong>' + escapeHtml(labelEn) + '</strong> <span class="admin-text-sub">(' + escapeHtml(tag.key || '') + ')</span></td>' +
        '  <td>' + borderCellHtml + '</td>' +
        '  <td class="col-actions">' +
        '    <button type="button" class="admin-action-btn btn-edit-tag" data-id="' + escapeHtml(tag.id) + '" title="Edit tag">' + adminSvg('edit', 14) + '</button>' +
        (!isRestricted ? '    <button type="button" class="admin-action-btn admin-action-danger btn-del-tag" data-id="' + escapeHtml(tag.id) + '" title="Delete tag">' + adminSvg('trash', 14) + '</button>' : '') +
        '  </td>' +
        '</tr>';
    });

    html += '</tbody></table></div></div><div id="tagFormModal" class="admin-submodal" hidden></div>';
    container.innerHTML = html;

    bindTableSortAndSerial(container, '#adminTagsTbody', 'tags', 'tags', rawTags, function () {
      renderTagsTab(container);
    }, false);

    container.querySelector('#btnAddTag').addEventListener('click', function () {
      openSimpleTaxonomyForm('tag', null, function () { renderTagsTab(container); });
    });

    var delAllTagsBtn = container.querySelector('#btnDeleteAllTags');
    if (delAllTagsBtn) {
      delAllTagsBtn.addEventListener('click', function () {
        if (isRestricted) return;
        if (confirm('Delete ALL tags? This cannot be undone.')) {
          var tagsList = (window.POUCHEN_TAGS || []).slice();
          tagsList.forEach(function (t) { window.POUCHEN_DATA_MANAGER.deleteTag(t.id); });
          renderTagsTab(container);
        }
      });
    }

    container.querySelectorAll('.btn-edit-tag').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var tag = rawTags.find(function (t) { return t.id === id; });
        if (tag) openSimpleTaxonomyForm('tag', tag, function () { renderTagsTab(container); });
      });
    });

    container.querySelectorAll('.btn-del-tag').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isRestricted) return;
        var id = this.getAttribute('data-id');
        if (confirm('Delete tag "' + id + '"?')) {
          window.POUCHEN_DATA_MANAGER.deleteTag(id);
          renderTagsTab(container);
        }
      });
    });

    var tagFilter = container.querySelector('#adminTagFilter');
    if (tagFilter) {
      tagFilter.addEventListener('input', function () {
        var q = this.value.toLowerCase().trim();
        var rows = container.querySelectorAll('#adminTagsTbody tr');
        var matched = 0;
        rows.forEach(function (row) {
          var show = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
          row.style.display = show ? '' : 'none';
          if (show) matched++;
        });
        var countEl = container.querySelector('#adminTagCount');
        if (countEl) countEl.textContent = q ? (matched + ' of ' + rows.length + ' tags') : (rows.length + ' tags');
      });
    }
  }

  function getIconUsagesForCard(ic) {
    var dm = window.POUCHEN_DATA_MANAGER;
    if (dm && dm.getIconUsages) {
      return dm.getIconUsages(ic.path || ic.name);
    }
    var curArea = (dm && dm.getCurrentArea) ? dm.getCurrentArea().toLowerCase() : 'mm';
    var list = [];
    (window.POUCHEN_SYSTEMS || []).forEach(function (s) {
      if (s && (s.icon === ic.path || s.icon === ic.name)) {
        list.push({ kind: 'system', file: 'data/' + curArea + 'systems.json', id: s.id, label: (s.name && s.name.en) || s.id });
      }
    });
    (window.POUCHEN_TEAM || []).forEach(function (m) {
      if (m && (m.avatar === ic.path || m.avatar === ic.name)) {
        list.push({ kind: 'member', file: 'data/' + curArea + 'members.json', id: m.id, label: m.nickname ? (m.nickname + ' (' + m.id + ')') : (m.name || m.id) });
      }
    });
    return list;
  }

  function renderIconsTab(container) {
    var isRestricted = isTestRestrictedUser();
    var dm = window.POUCHEN_DATA_MANAGER;
    var icons = (dm && dm.getIcons) ? dm.getIcons() : [];
    var pending = (dm && dm.getPendingIconChanges) ? dm.getPendingIconChanges() : { uploads: [], deletes: [], hasChanges: false };

    if (dm && !renderIconsTab._crossFetched && dm.fetchAllRegionMembers && dm.fetchAllRegionSystems) {
      renderIconsTab._crossFetched = true;
      Promise.all([dm.fetchAllRegionMembers(), dm.fetchAllRegionSystems()]).then(function () {
        if (currentTab === 'icons') renderIconsTab(container);
      });
    }

    refreshAdminDiffBadge();

    var pendingNotice = '';
    if (pending.hasChanges) {
      pendingNotice =
        '<div class="admin-icons-pending-banner">' +
        '  <span style="display:inline-flex;align-items:center;gap:8px;">' + adminSvg('git-branch', 15) + ' <span>Pending GitLab sync: <strong>' + pending.uploads.length + ' upload(s)</strong>, <strong>' + pending.deletes.length + ' delete(s)</strong> to <code>main</code></span></span>' +
        '  <div style="display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnIconsViewDiff">' + adminSvg('git-branch', 13) + ' <span>' + escapeHtml(t('admin.diff.viewDiffBtn', 'View Git Diff')) + '</span></button>' +
        '    <button type="button" class="btn btn-primary btn-sm" id="btnIconsGoGitSync">' + adminSvg('zap', 13) + ' <span>' + escapeHtml(t('admin.icons.pushMainBtn', 'Push & Deploy to main')) + '</span></button>' +
        '  </div>' +
        '</div>';
    }

    var html =
      '<div class="admin-card">' +
      '  <div class="admin-card-toolbar">' +
      '    <div class="admin-toolbar-left">' +
      '      <div class="admin-search-wrap">' +
      '        <span class="admin-search-icon">' + adminSvg('search', 14) + '</span>' +
      '        <input type="search" id="adminIconFilter" class="admin-search-field" placeholder="' + escapeHtml(t('admin.icons.searchPlaceholder', 'Search icons by file name…')) + '">' +
      '      </div>' +
      '      <span class="admin-record-count" id="adminIconCount">' + icons.length + ' icons</span>' +
      '    </div>' +
      '    <div class="admin-toolbar-right">' +
      '      <button type="button" class="btn btn-secondary admin-h9" id="btnSyncRepoIcons" title="Refresh icon list from GitLab repository assets/icons/">' +
      '        ' + adminSvg('refresh', 14) + ' <span>' + escapeHtml(t('admin.icons.syncRepoBtn', 'Sync Repo')) + '</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-primary admin-h9" id="btnUploadIcon">' +
      '        ' + adminSvg('upload', 14) + ' <span>' + escapeHtml(t('admin.icons.uploadBtn', 'Upload Icon')) + '</span>' +
      '      </button>' +
      '      <input type="file" id="adminIconFileInput" accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif,image/x-icon,.png,.jpg,.jpeg,.svg,.webp,.ico" multiple style="display:none;">' +
      '    </div>' +
      '  </div>' +
      pendingNotice +
      '  <div class="admin-icons-grid" id="adminIconsGrid">';

    if (icons.length === 0) {
      html += '<div class="admin-icons-empty">No icon files found in <code>assets/icons/</code>. Click <strong>Upload Icon</strong> to add one.</div>';
    } else {
      icons.forEach(function (ic) {
        var usages = getIconUsagesForCard(ic);
        var usedCount = usages.length;
        var grouped = groupIconUsagesByFile(usages);
        var fileListText = grouped.map(function (g) { return g.file.split('/').pop(); }).join(', ');
        var usageTip = grouped.map(function (g) {
          return g.file + ': ' + g.items.map(function (u) { return u.label; }).join(', ');
        }).join(' | ');
        var statusTag = ic.status === 'new'
          ? '<span class="admin-icon-status is-new">New (Pending Push)</span>'
          : (ic.status === 'updated' ? '<span class="admin-icon-status is-updated">Updated (Pending Push)</span>' : '<span class="admin-icon-status is-synced">Repo</span>');

        html +=
          '<div class="admin-icon-card" data-name="' + escapeHtml(ic.name.toLowerCase()) + '">' +
          '  <button type="button" class="admin-icon-thumb-box btn-view-icon-full" data-icon-name="' + escapeHtml(ic.name) + '" title="' + escapeHtml(t('admin.icons.viewFullTitle', 'Click to view full-size image')) + '">' +
          '    <img src="' + escapeHtml(ic.previewSrc) + '" alt="' + escapeHtml(ic.name) + '" class="admin-icon-thumb-img" loading="lazy">' +
          '    <span class="admin-icon-thumb-zoom" aria-hidden="true">' + adminSvg('maximize-2', 13) + '</span>' +
          '  </button>' +
          '  <div class="admin-icon-meta">' +
          '    <div class="admin-icon-filename" title="' + escapeHtml(ic.name) + '">' + escapeHtml(ic.name) + '</div>' +
          '    <div class="admin-icon-path" title="' + escapeHtml(ic.path) + '">' + escapeHtml(ic.path) + '</div>' +
          '    <div class="admin-icon-foot">' +
          '      <span class="admin-icon-usage" title="' + escapeHtml(usageTip || 'Unused') + '">' + (usedCount > 0 ? ('Used: ' + usedCount) : 'Unused') + '</span>' +
          '      ' + statusTag +
          '    </div>' +
          (fileListText ? '    <div class="admin-icon-files-hint" title="' + escapeHtml(usageTip) + '">' + escapeHtml(fileListText) + '</div>' : '') +
          '  </div>' +
          '  <div class="admin-icon-actions">' +
          '    <button type="button" class="admin-action-btn btn-view-icon-full" data-icon-name="' + escapeHtml(ic.name) + '" title="' + escapeHtml(t('admin.icons.viewFullTitle', 'View full-size image')) + '">' + adminSvg('maximize-2', 14) + '</button>' +
          '    <button type="button" class="admin-action-btn btn-copy-icon-path" data-path="' + escapeHtml(ic.path) + '" title="Copy path: ' + escapeHtml(ic.path) + '">' + adminSvg('copy', 14) + '</button>' +
          (!isRestricted ? '    <button type="button" class="admin-action-btn admin-action-danger btn-del-icon" data-name="' + escapeHtml(ic.name) + '" data-used="' + usedCount + '" data-files="' + escapeHtml(grouped.map(function (g) { return g.file; }).join(', ')) + '" title="Delete icon file">' + adminSvg('trash', 14) + '</button>' : '') +
          '  </div>' +
          '</div>';
      });
    }

    html +=
      '  </div>' +
      '</div>';

    container.innerHTML = html;

    var btnViewDiff = container.querySelector('#btnIconsViewDiff');
    if (btnViewDiff) {
      btnViewDiff.addEventListener('click', function () {
        openGitDiffModal('data/icons.json');
      });
    }

    var btnGoGit = container.querySelector('#btnIconsGoGitSync');
    if (btnGoGit) {
      btnGoGit.addEventListener('click', function () {
        var quickSync = document.getElementById('btnQuickGitSync');
        if (quickSync) quickSync.click();
      });
    }

    container.querySelectorAll('.btn-view-icon-full').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var name = this.getAttribute('data-icon-name');
        var icObj = icons.find(function (x) { return x.name === name; });
        if (!icObj) return;
        openIconLightbox(icObj, getIconUsagesForCard(icObj));
      });
    });

    var uploadBtn = container.querySelector('#btnUploadIcon');
    var fileInput = container.querySelector('#adminIconFileInput');
    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener('click', function () {
        fileInput.value = '';
        fileInput.click();
      });
      fileInput.addEventListener('change', function (e) {
        var files = e.target.files;
        if (!files || !files.length) return;
        uploadBtn.disabled = true;
        dm.uploadIconFiles(files).then(function () {
          uploadBtn.disabled = false;
          renderIconsTab(container);
          refreshAdminDiffBadge();
          if (window.showToast) window.showToast('Added ' + files.length + ' icon(s). Push & Sync to deploy to GitLab main.');
        }).catch(function (err) {
          uploadBtn.disabled = false;
          alert('Upload failed: ' + err.message);
        });
      });
    }

    var syncRepoBtn = container.querySelector('#btnSyncRepoIcons');
    if (syncRepoBtn) {
      syncRepoBtn.addEventListener('click', function () {
        syncRepoBtn.disabled = true;
        dm.syncIconsFromGitLab().then(function (list) {
          syncRepoBtn.disabled = false;
          renderIconsTab(container);
          refreshAdminDiffBadge();
          if (window.showToast) window.showToast('Synced ' + list.length + ' repo icons from GitLab.');
        }).catch(function (err) {
          syncRepoBtn.disabled = false;
          alert('Could not fetch GitLab repository tree: ' + err.message + '\nEnsure GitLab URL, Project ID, and Token (for private repos) are set in Git Push & Deploy.');
        });
      });
    }

    var filterInput = container.querySelector('#adminIconFilter');
    if (filterInput) {
      filterInput.addEventListener('input', function () {
        var q = this.value.toLowerCase().trim();
        var cards = container.querySelectorAll('.admin-icon-card');
        var matched = 0;
        cards.forEach(function (card) {
          var nameAttr = card.getAttribute('data-name') || '';
          var show = !q || nameAttr.indexOf(q) !== -1;
          card.style.display = show ? '' : 'none';
          if (show) matched++;
        });
        var countEl = container.querySelector('#adminIconCount');
        if (countEl) countEl.textContent = q ? (matched + ' of ' + cards.length + ' icons') : (cards.length + ' icons');
      });
    }

    container.querySelectorAll('.btn-copy-icon-path').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = this.getAttribute('data-path');
        if (navigator.clipboard && p) {
          navigator.clipboard.writeText(p).then(function () {
            if (window.showToast) window.showToast('Copied ' + p);
          });
        }
      });
    });

    container.querySelectorAll('.btn-del-icon').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (isRestricted) return;
        var name = this.getAttribute('data-name');
        var used = parseInt(this.getAttribute('data-used') || '0', 10);
        var files = this.getAttribute('data-files') || '';
        var msg = 'Delete icon "' + name + '" from assets/icons/?';
        if (used > 0) msg += '\n\nWarning: ' + used + ' reference(s) currently use this icon' + (files ? (' in:\n' + files) : '.');
        if (confirm(msg)) {
          dm.deleteIconFile(name);
          renderIconsTab(container);
          refreshAdminDiffBadge();
        }
      });
    });
  }

  /* ==========================================================================
     TAB: ADMIN USERS MANAGEMENT (data/user.json)
     ========================================================================== */

  function renderUsersTab(container) {
    var dm = window.POUCHEN_DATA_MANAGER;
    var rawUsers = (dm && dm.getUsers) ? dm.getUsers() : [];
    var users = sortRowsForAdminTable(rawUsers, 'users', {
      serial: function (u, idx) { return getItemSerialNum(u, idx + 1); },
      username: function (u) { return u.username || u.id || ''; },
      displayName: function (u) { return u.displayName || u.username || ''; },
      role: function (u) { return u.role || 'admin'; },
      status: function (u) { return u.active === false ? 'disabled' : 'active'; }
    }, false);
    var canDrag = adminTableSort.users.key === 'serial' && adminTableSort.users.dir === 1;
    var curSessionUser = getCurrentUser();

    var html =
      '<div class="admin-card">' +
      '  <div class="admin-card-toolbar">' +
      '    <div class="admin-toolbar-left">' +
      '      <div class="admin-search-wrap">' +
      '        <span class="admin-search-icon">' + adminSvg('search', 14) + '</span>' +
      '        <input type="search" id="adminUserFilter" class="admin-search-field" placeholder="' + escapeHtml(t('admin.users.searchPlaceholder', 'Search admin users by username, name, or role…')) + '">' +
      '      </div>' +
      '      <span class="admin-record-count" id="adminUserCount">' + users.length + ' ' + escapeHtml(t('admin.users.countSuffix', 'users')) + '</span>' +
      '    </div>' +
      '    <div class="admin-toolbar-right">' +
      '      <button type="button" class="btn btn-secondary admin-h9" id="btnRenumberSerials" title="' + escapeHtml(t('admin.serial.renumberTitle', 'Sort by Serial and renumber 1..N')) + '">' +
      '        ' + adminSvg('list-ordered', 14) + ' <span>1..N</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddNewUser">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.users.addBtn', 'Add Admin User')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-users-security-note">' +
      '    ' + adminSvg('key', 14) +
      '    <span>' + escapeHtml(t('admin.users.securityNote', 'Passwords are stored only as salted PBKDF2-SHA256 hashes inside data/user.json — zero plaintext passwords exist in code or JSON. Push data/user.json via Git Push & Deploy so new admins can log in after redeployment.')) + '</span>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead>' +
      '        <tr>' +
      renderSortTh('users', 'serial', t('admin.table.serial', 'Serial'), 'style="width:104px;"') +
      renderSortTh('users', 'username', t('admin.users.colUsername', 'Username')) +
      renderSortTh('users', 'displayName', t('admin.users.colDisplayName', 'Display Name')) +
      renderSortTh('users', 'role', t('admin.users.colRole', 'Role')) +
      renderSortTh('users', 'status', t('admin.table.status', 'Status')) +
      '          <th>' + escapeHtml(t('admin.users.colHash', 'Credential Hash')) + '</th>' +
      '          <th class="col-actions" style="width:100px;">' + escapeHtml(t('admin.table.actions', 'Actions')) + '</th>' +
      '        </tr>' +
      '      </thead>' +
      '      <tbody id="adminUsersTbody">';

    users.forEach(function (u, idx) {
      var serialVal = getItemSerialNum(u, idx + 1);
      var isSelf = curSessionUser && curSessionUser.id === u.id;
      var isActive = u.active !== false;
      var statusBadge = isActive
        ? '<span class="badge badge-active">' + escapeHtml(t('admin.users.statusActive', 'Active')) + '</span>'
        : '<span class="badge badge-deprecated">' + escapeHtml(t('admin.users.statusDisabled', 'Disabled')) + '</span>';
      var hashPreview = (u.passwordHash || '').slice(0, 14) + '…';

      html +=
        '<tr data-id="' + escapeHtml(u.id) + '">' +
        '  <td><div class="admin-serial-cell"><span class="admin-drag-handle' + (canDrag ? '' : ' is-disabled') + '" title="' + (canDrag ? 'Drag row to reorder' : 'Sort by Serial ▲ to drag-reorder') + '">' + adminSvg('grip', 14) + '</span><input type="number" min="1" step="1" class="admin-serial-input" data-id="' + escapeHtml(u.id) + '" value="' + escapeHtml(String(serialVal)) + '" aria-label="Serial"></div></td>' +
        '  <td><strong class="admin-mono-badge">@' + escapeHtml(u.username || u.id) + '</strong>' + (isSelf ? ' <span class="badge badge-beta" style="font-size:0.68rem;">You</span>' : '') + '</td>' +
        '  <td><strong>' + escapeHtml(u.displayName || u.username) + '</strong></td>' +
        '  <td><span class="badge">' + escapeHtml(u.role || 'admin') + '</span></td>' +
        '  <td>' + statusBadge + '</td>' +
        '  <td><code class="admin-user-hash-code" title="PBKDF2-SHA256 salted digest">' + adminSvg('lock', 12) + ' ' + escapeHtml(hashPreview) + '</code></td>' +
        '  <td class="col-actions">' +
        '    <button type="button" class="admin-action-btn btn-edit-user" data-id="' + escapeHtml(u.id) + '" title="' + escapeHtml(t('admin.actions.edit', 'Edit')) + '">' + adminSvg('edit', 14) + '</button>' +
        '    <button type="button" class="admin-action-btn admin-action-danger btn-del-user" data-id="' + escapeHtml(u.id) + '" title="' + escapeHtml(t('admin.actions.delete', 'Delete')) + '">' + adminSvg('trash', 14) + '</button>' +
        '  </td>' +
        '</tr>';
    });

    html +=
      '      </tbody>' +
      '    </table>' +
      '  </div>' +
      '</div>' +
      '<div id="userFormModal" class="admin-submodal" hidden></div>';

    container.innerHTML = html;

    bindTableSortAndSerial(container, '#adminUsersTbody', 'users', 'users', rawUsers, function () {
      renderUsersTab(container);
      refreshAdminDiffBadge();
    }, false);

    container.querySelector('#btnAddNewUser').addEventListener('click', function () {
      openUserForm(null);
    });

    container.querySelectorAll('.btn-edit-user').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var u = (dm && dm.getUsers ? dm.getUsers() : []).find(function (x) { return x.id === id; });
        if (u) openUserForm(u);
      });
    });

    container.querySelectorAll('.btn-del-user').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        if (!confirm(t('admin.users.confirmDelete', 'Delete administrator account "' + id + '"?'))) return;
        var res = dm.deleteUser(id);
        if (!res || !res.ok) {
          alert((res && res.error) || 'Could not delete user.');
          return;
        }
        renderUsersTab(container);
        refreshAdminDiffBadge();
      });
    });

    var filterInput = container.querySelector('#adminUserFilter');
    if (filterInput) {
      filterInput.addEventListener('input', function () {
        var q = this.value.toLowerCase().trim();
        var rows = container.querySelectorAll('#adminUsersTbody tr');
        var matched = 0;
        rows.forEach(function (row) {
          var show = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
          row.style.display = show ? '' : 'none';
          if (show) matched++;
        });
        var countEl = container.querySelector('#adminUserCount');
        if (countEl) countEl.textContent = q ? (matched + ' of ' + rows.length + ' users') : (rows.length + ' users');
      });
    }
  }

  function openUserForm(userObj) {
    var dm = window.POUCHEN_DATA_MANAGER;
    var formModal = document.getElementById('userFormModal');
    if (!formModal || !dm) return;

    var isEdit = !!userObj;
    var defaultSerial = (userObj && userObj.serial !== undefined) ? userObj.serial : ((dm.getUsers ? dm.getUsers().length : 0) + 1);
    var curRole = (userObj && userObj.role) || 'admin';
    var isActive = userObj ? (userObj.active !== false) : true;

    formModal.innerHTML =
      '<div class="admin-submodal-content" style="max-width:540px;">' +
      '  <div class="admin-modal-header">' +
      '    <h3>' + (isEdit ? (escapeHtml(t('admin.users.editTitle', 'Edit Admin User')) + ': @' + escapeHtml(userObj.username)) : escapeHtml(t('admin.users.addBtn', 'Add Admin User'))) + '</h3>' +
      '    <button type="button" class="admin-close-btn" id="closeUserForm" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
      '  </div>' +
      '  <form id="userEditForm" class="form admin-form">' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.table.serial', 'Serial')) + '</span>' +
      '        <input type="number" min="1" step="1" id="usrSerial" required value="' + escapeHtml(String(defaultSerial)) + '">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.login.username', 'Username')) + '</span>' +
      '        <input type="text" id="usrUsername" required value="' + (userObj ? escapeHtml(userObj.username || '') : '') + '" placeholder="' + escapeHtml(t('admin.login.usernamePlaceholder', 'Enter username')) + '" autocomplete="off">' +
      '      </label>' +
      '    </div>' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.users.colDisplayName', 'Display Name')) + '</span>' +
      '        <input type="text" id="usrDisplayName" required value="' + (userObj ? escapeHtml(userObj.displayName || '') : '') + '" placeholder="e.g. Ting (PCB Admin)">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.users.colRole', 'Role')) + '</span>' +
      '        <select id="usrRole">' +
      '          <option value="superadmin" ' + (curRole === 'superadmin' ? 'selected' : '') + '>superadmin</option>' +
      '          <option value="admin" ' + (curRole === 'admin' ? 'selected' : '') + '>admin</option>' +
      '          <option value="editor" ' + (curRole === 'editor' ? 'selected' : '') + '>editor</option>' +
      '        </select>' +
      '      </label>' +
      '    </div>' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(isEdit ? t('admin.users.newPasswordLabel', 'New Password (Optional)') : t('admin.login.password', 'Password')) + '</span>' +
      '        <input type="password" id="usrPassword" ' + (isEdit ? '' : 'required') + ' autocomplete="new-password" placeholder="' + escapeHtml(isEdit ? t('admin.users.keepPassHint', 'Leave blank to keep current password') : t('admin.login.passwordPlaceholder', 'Enter password')) + '">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.users.confirmPasswordLabel', 'Confirm Password')) + '</span>' +
      '        <input type="password" id="usrPasswordConfirm" ' + (isEdit ? '' : 'required') + ' autocomplete="new-password" placeholder="' + escapeHtml(t('admin.users.confirmPasswordPlaceholder', 'Re-enter password')) + '">' +
      '      </label>' +
      '    </div>' +
      '    <div class="field" style="margin-top:6px;">' +
      '      <label class="admin-chk-label"><input type="checkbox" id="usrActive" ' + (isActive ? 'checked' : '') + '> ' + escapeHtml(t('admin.users.activeCheckbox', 'Account Enabled (can sign in to Admin Hub)')) + '</label>' +
      '    </div>' +
      '    <div class="field-err" id="userFormErr" style="display:none; margin-top:8px;"></div>' +
      '    <div class="form-footer" style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">' +
      '      <button type="button" class="btn btn-ghost" id="cancelUserForm">Cancel</button>' +
      '      <button type="submit" id="saveUserFormBtn" class="btn btn-primary">' + (isEdit ? 'Save User' : 'Create User') + '</button>' +
      '    </div>' +
      '  </form>' +
      '</div>';

    formModal.hidden = false;
    formModal.querySelector('#closeUserForm').addEventListener('click', function () { formModal.hidden = true; });
    formModal.querySelector('#cancelUserForm').addEventListener('click', function () { formModal.hidden = true; });

    formModal.querySelector('#userEditForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = formModal.querySelector('#userFormErr');
      var saveBtn = formModal.querySelector('#saveUserFormBtn');
      errEl.style.display = 'none';

      var pwd = document.getElementById('usrPassword').value;
      var pwd2 = document.getElementById('usrPasswordConfirm').value;
      if ((pwd || !isEdit) && pwd !== pwd2) {
        errEl.textContent = t('admin.users.passwordMismatch', 'Passwords do not match.');
        errEl.style.display = 'block';
        return;
      }

      var payload = {
        serial: Number(document.getElementById('usrSerial').value) || defaultSerial,
        username: document.getElementById('usrUsername').value.trim(),
        displayName: document.getElementById('usrDisplayName').value.trim(),
        role: document.getElementById('usrRole').value,
        active: !!document.getElementById('usrActive').checked,
        password: pwd
      };

      if (saveBtn) saveBtn.disabled = true;
      var promise = isEdit ? dm.updateUser(userObj.id, payload) : dm.addUser(payload);
      promise.then(function () {
        if (saveBtn) saveBtn.disabled = false;
        formModal.hidden = true;
        refreshAdminDiffBadge();
        var target = document.getElementById('standaloneTabContent');
        if (target) renderUsersTab(target);
        if (window.showToast) {
          window.showToast(t('admin.users.savedToast', 'Admin user saved in local workspace. Push to deploy data/user.json.'));
        }
      }).catch(function (err) {
        if (saveBtn) saveBtn.disabled = false;
        errEl.textContent = (err && err.message) || 'Could not save user.';
        errEl.style.display = 'block';
      });
    });
  }

  /* ==========================================================================
     SUPERADMIN: WORKSPACES (COUNTRY / REGION MANAGEMENT)
     ========================================================================== */

  function renderWorkspacesTab(container) {
    if (!isSuperAdminUser()) {
      currentTab = 'systems';
      renderSystemsTab(container);
      return;
    }
    var dm = window.POUCHEN_DATA_MANAGER;
    var areas = (dm && dm.getAvailableAreas) ? dm.getAvailableAreas() : [];
    var curArea = (dm && dm.getCurrentArea) ? dm.getCurrentArea() : 'MM';

    var rowsHtml = areas.map(function (a) {
      var isAct = a.id === curArea;
      var isBuiltIn = Boolean(a.isDefault);
      var prefix = a.filePrefix || a.id.toLowerCase();
      var subnetDisplay = a.ipPrefix ? (a.ipPrefix + 'x.x') : 'Manual';
      var typeBadge = isBuiltIn
        ? '<span class="badge badge-active">' + escapeHtml(t('admin.workspaces.builtIn', 'Built-in')) + '</span>'
        : '<span class="badge badge-beta">' + escapeHtml(t('admin.workspaces.custom', 'Custom')) + '</span>';
      var activePill = isAct
        ? ' <span class="badge badge-active" style="font-size:0.68rem;">' + escapeHtml(t('admin.workspaces.activeBadge', 'Active')) + '</span>'
        : '';

      return '<tr data-area-id="' + escapeHtml(a.id) + '">' +
        '  <td><img src="' + escapeHtml(a.flagSrc || a.flag) + '" alt="' + escapeHtml(a.id) + '" style="width:28px;height:19px;border-radius:3px;object-fit:cover;border:1px solid var(--border);vertical-align:middle;"></td>' +
        '  <td><strong class="admin-mono-badge">' + escapeHtml(a.id) + '</strong>' + activePill + '</td>' +
        '  <td><strong>' + escapeHtml(a.name) + '</strong></td>' +
        '  <td><div style="font-weight:600;">' + escapeHtml(a.title || a.name) + '</div><small style="color:var(--text-muted);">' + escapeHtml(a.org || '') + '</small></td>' +
        '  <td><code>' + escapeHtml(subnetDisplay) + '</code></td>' +
        '  <td><code>data/' + escapeHtml(prefix) + '*.json</code></td>' +
        '  <td>' + typeBadge + '</td>' +
        '  <td class="col-actions" style="white-space:nowrap;">' +
        (!isAct ? '<button type="button" class="admin-action-btn btn-switch-ws" data-area="' + escapeHtml(a.id) + '" title="' + escapeHtml(t('admin.workspaces.switchBtn', 'Switch to workspace')) + '">' + adminSvg('arrow-left', 14) + '</button>' : '') +
        (!isBuiltIn
          ? '<button type="button" class="admin-action-btn btn-edit-ws" data-area="' + escapeHtml(a.id) + '" title="' + escapeHtml(t('admin.actions.edit', 'Edit')) + '">' + adminSvg('edit', 14) + '</button>' +
            '<button type="button" class="admin-action-btn admin-action-danger btn-del-ws" data-area="' + escapeHtml(a.id) + '" title="' + escapeHtml(t('admin.actions.delete', 'Delete')) + '">' + adminSvg('trash', 14) + '</button>'
          : '<span style="font-size:0.75rem;color:var(--text-muted);padding:0 6px;">Locked</span>') +
        '  </td>' +
        '</tr>';
    }).join('');

    container.innerHTML =
      '<div class="admin-card">' +
      '  <div class="admin-card-toolbar">' +
      '    <div class="admin-toolbar-left">' +
      '      <span style="display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:0.95rem;">' + adminSvg('globe', 17) + ' ' + escapeHtml(t('admin.workspaces.title', 'Country & Region Workspaces')) + '</span>' +
      '      <span class="admin-record-count">' + areas.length + ' ' + escapeHtml(t('admin.workspaces.countSuffix', 'workspaces')) + '</span>' +
      '    </div>' +
      '    <div class="admin-toolbar-right">' +
      '      <button type="button" class="btn btn-primary admin-h9" id="btnOpenCreateWorkspace">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.workspaces.createBtn', 'Create New Workspace')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-users-security-note">' +
      '    ' + adminSvg('shield', 14) +
      '    <span>' + escapeHtml(t('admin.workspaces.superadminNote', 'Superadmin Only: Create isolated country/region workspaces with dedicated JSON datasets (data/{code}systems.json, categories, tags, members), optional LAN IPv4 subnet auto-routing, and flag badge. Push & Sync to GitLab to publish globally.')) + '</span>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead>' +
      '        <tr>' +
      '          <th style="width:56px;">' + escapeHtml(t('admin.workspaces.colFlag', 'Flag')) + '</th>' +
      '          <th style="width:120px;">' + escapeHtml(t('admin.workspaces.colCode', 'Code')) + '</th>' +
      '          <th>' + escapeHtml(t('admin.workspaces.colCountry', 'Country / Region')) + '</th>' +
      '          <th>' + escapeHtml(t('admin.workspaces.colOrg', 'Organization / Title')) + '</th>' +
      '          <th>' + escapeHtml(t('admin.workspaces.colSubnet', 'LAN Subnet')) + '</th>' +
      '          <th>' + escapeHtml(t('admin.workspaces.colDataset', 'Dataset Files')) + '</th>' +
      '          <th style="width:90px;">' + escapeHtml(t('admin.workspaces.colType', 'Type')) + '</th>' +
      '          <th class="col-actions" style="width:120px;">' + escapeHtml(t('admin.table.actions', 'Actions')) + '</th>' +
      '        </tr>' +
      '      </thead>' +
      '      <tbody>' + rowsHtml + '</tbody>' +
      '    </table>' +
      '  </div>' +
      '</div>';

    var createBtn = container.querySelector('#btnOpenCreateWorkspace');
    if (createBtn) {
      createBtn.addEventListener('click', function () {
        openWorkspaceFormModal(null);
      });
    }

    container.querySelectorAll('.btn-switch-ws').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var code = this.getAttribute('data-area');
        if (code && dm && dm.switchArea) {
          dm.switchArea(code).then(function () {
            renderStandalone();
          });
        }
      });
    });

    container.querySelectorAll('.btn-edit-ws').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var code = this.getAttribute('data-area');
        var meta = (dm && dm.getAreaMeta) ? dm.getAreaMeta(code) : null;
        if (meta && !meta.isDefault) openWorkspaceFormModal(meta);
      });
    });

    container.querySelectorAll('.btn-del-ws').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var code = this.getAttribute('data-area');
        if (!confirm(t('admin.workspaces.confirmDelete', 'Delete custom workspace "' + code + '" and its local dataset?'))) return;
        if (dm && dm.deleteCustomWorkspace) {
          Promise.resolve(dm.deleteCustomWorkspace(code)).then(function (res) {
            if (!res || !res.ok) {
              alert((res && res.error) || 'Could not delete workspace.');
              return;
            }
            refreshAdminDiffBadge();
            renderStandalone();
            if (window.showToast) {
              window.showToast(t('admin.workspaces.deletedToast', 'Workspace deleted. Push & Sync to GitLab to remove from repository.'));
            }
          });
        }
      });
    });
  }

  function openWorkspaceFormModal(areaObj) {
    if (!isSuperAdminUser()) return;
    var dm = window.POUCHEN_DATA_MANAGER;
    var modal = document.getElementById('workspaceFormModal');
    if (!modal || !dm) return;

    var isEdit = Boolean(areaObj && areaObj.id);
    var initColor = (areaObj && areaObj.flagColor) || '#0b6bcb';
    var pendingFlagUpload = null;
    var presetColors = ['#0b6bcb', '#059669', '#dc2626', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#334155'];

    function buildAutoPreviewDataUrl(codeStr, colorHex) {
      var c = String(codeStr || 'ID').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'NEW';
      var fs = c.length <= 2 ? 15 : (c.length === 3 ? 12 : 9.5);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 28" width="42" height="28">' +
        '<rect width="42" height="28" rx="4" fill="' + colorHex + '"/>' +
        '<rect x="0.75" y="0.75" width="40.5" height="26.5" rx="3.25" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="1.5"/>' +
        '<text x="21" y="14.5" fill="#ffffff" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="' + fs + '" font-weight="800" text-anchor="middle" dominant-baseline="central">' + c + '</text>' +
        '</svg>';
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    var initPreviewSrc = isEdit ? (areaObj.flagSrc || areaObj.flag) : buildAutoPreviewDataUrl('ID', initColor);
    var swatchesHtml = presetColors.map(function (hex) {
      return '<button type="button" class="ws-color-swatch' + (hex.toLowerCase() === initColor.toLowerCase() ? ' active' : '') + '" data-color="' + hex + '" style="background:' + hex + ';" title="' + hex + '"></button>';
    }).join('');

    modal.innerHTML =
      '<div class="admin-submodal-content" style="max-width:580px;">' +
      '  <div class="admin-modal-header">' +
      '    <div style="display:flex;align-items:center;gap:8px;">' + adminSvg('globe', 18) + ' <h3 style="margin:0;">' + escapeHtml(isEdit ? (t('admin.workspaces.editTitle', 'Edit Workspace') + ': ' + areaObj.id) : t('admin.workspaces.createTitle', 'Create New Country / Region Workspace')) + '</h3></div>' +
      '    <button type="button" class="admin-close-btn" id="closeWsForm" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
      '  </div>' +
      '  <form id="workspaceEditForm" class="form admin-form">' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.workspaces.fieldCode', 'Country / Region Code')) + ' *</span>' +
      '        <input type="text" id="wsCode" required maxlength="6" value="' + (isEdit ? escapeHtml(areaObj.id) : '') + '" placeholder="e.g. ID, KH, BD, CN, JP" ' + (isEdit ? 'readonly' : '') + ' style="text-transform:uppercase;font-family:var(--font-mono);font-weight:700;">' +
      '        <span class="field-hint">' + escapeHtml(t('admin.workspaces.codeHint', '2-6 letters/digits. Generates data/{code}systems.json etc.')) + '</span>' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.workspaces.fieldCountry', 'Country / Region Name')) + ' *</span>' +
      '        <input type="text" id="wsName" required value="' + (isEdit ? escapeHtml(areaObj.name || '') : '') + '" placeholder="e.g. Indonesia, Cambodia, Bangladesh">' +
      '      </label>' +
      '    </div>' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.workspaces.fieldTitle', 'Organization / Factory Title')) + '</span>' +
      '        <input type="text" id="wsTitle" value="' + (isEdit ? escapeHtml(areaObj.title || '') : '') + '" placeholder="e.g. Pouchen Indonesia">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.workspaces.fieldOrg', 'IT Team Label')) + '</span>' +
      '        <input type="text" id="wsOrg" value="' + (isEdit ? escapeHtml(areaObj.org || '') : '') + '" placeholder="e.g. Pouchen Indonesia · ID-IT Team">' +
      '      </label>' +
      '    </div>' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.workspaces.fieldSubnet', 'LAN IPv4 Subnet Prefix (Optional)')) + '</span>' +
      '        <input type="text" id="wsIpPrefix" value="' + (isEdit ? escapeHtml(areaObj.ipPrefix || '') : '') + '" placeholder="e.g. 172.24. or 172.24.x.x">' +
      '        <span class="field-hint">' + escapeHtml(t('admin.workspaces.subnetHint', 'Auto-routes users matching this IPv4 prefix on startup.')) + '</span>' +
      '      </label>' +
      '      <div class="field">' +
      '        <span class="field-label">' + escapeHtml(t('admin.workspaces.fieldFlag', 'Flag / Region Badge')) + '</span>' +
      '        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
      '          <img id="wsFlagPreview" src="' + escapeHtml(initPreviewSrc) + '" alt="Flag preview" style="width:42px;height:28px;border-radius:4px;border:1px solid var(--border);object-fit:cover;">' +
      '          <div class="ws-color-swatches">' + swatchesHtml + '</div>' +
      '          <input type="color" id="wsFlagColor" value="' + escapeHtml(initColor) + '" title="Custom badge color" style="width:30px;height:28px;padding:1px;border:1px solid var(--border);border-radius:4px;cursor:pointer;">' +
      '          <button type="button" class="btn btn-secondary btn-sm" id="btnWsUploadFlag">' + adminSvg('upload', 13) + ' <span>' + escapeHtml(t('admin.workspaces.uploadFlagBtn', 'Upload Flag')) + '</span></button>' +
      '          <input type="file" id="wsFlagFileInput" accept=".svg,.png,.jpg,.jpeg,.webp" style="display:none;">' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      (!isEdit
        ? '    <div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;">' +
          '      <label class="admin-chk-label"><input type="checkbox" id="wsIncludeStarter" checked> ' + escapeHtml(t('admin.workspaces.starterCheck', 'Initialize with starter Categories & Tags (PRODUCTION, UAT-TEST, IT, OTHER + PRD, QAS)')) + '</label>' +
          '      <label class="admin-chk-label"><input type="checkbox" id="wsSwitchNow" checked> ' + escapeHtml(t('admin.workspaces.switchNowCheck', 'Switch to the new workspace immediately after creation')) + '</label>' +
          '    </div>'
        : '') +
      '    <div class="field-err" id="wsFormErr" style="display:none; margin-top:8px;"></div>' +
      '    <div class="form-footer" style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">' +
      '      <button type="button" class="btn btn-ghost" id="cancelWsForm">Cancel</button>' +
      '      <button type="submit" id="saveWsFormBtn" class="btn btn-primary">' + escapeHtml(isEdit ? t('admin.workspaces.saveBtn', 'Save Workspace') : t('admin.workspaces.createSubmitBtn', 'Create Workspace')) + '</button>' +
      '    </div>' +
      '  </form>' +
      '</div>';

    modal.hidden = false;

    var closeModal = function () { modal.hidden = true; };
    modal.querySelector('#closeWsForm').addEventListener('click', closeModal);
    modal.querySelector('#cancelWsForm').addEventListener('click', closeModal);
    modal.addEventListener('click', function (ev) {
      if (ev.target === modal) closeModal();
    });

    var codeEl = modal.querySelector('#wsCode');
    var nameEl = modal.querySelector('#wsName');
    var titleEl = modal.querySelector('#wsTitle');
    var orgEl = modal.querySelector('#wsOrg');
    var colorEl = modal.querySelector('#wsFlagColor');
    var previewEl = modal.querySelector('#wsFlagPreview');
    var uploadBtn = modal.querySelector('#btnWsUploadFlag');
    var fileInput = modal.querySelector('#wsFlagFileInput');

    function refreshFlagPreview() {
      if (pendingFlagUpload && pendingFlagUpload.dataUrl) {
        if (previewEl) previewEl.src = pendingFlagUpload.dataUrl;
        return;
      }
      if (!isEdit || (areaObj.flag && areaObj.flag.indexOf('.svg') !== -1)) {
        if (previewEl) previewEl.src = buildAutoPreviewDataUrl((codeEl && codeEl.value) || 'ID', colorEl ? colorEl.value : initColor);
      }
    }

    if (codeEl && !isEdit) {
      codeEl.addEventListener('input', function () {
        this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        refreshFlagPreview();
      });
    }

    if (nameEl && !isEdit) {
      nameEl.addEventListener('input', function () {
        var n = this.value.trim();
        var c = (codeEl ? codeEl.value.trim() : '') || 'XX';
        if (titleEl && !titleEl.dataset.touched) {
          titleEl.placeholder = n ? ('Pouchen ' + n) : 'e.g. Pouchen Indonesia';
        }
        if (orgEl && !orgEl.dataset.touched) {
          orgEl.placeholder = n ? ('Pouchen ' + n + ' · ' + c + '-IT Team') : 'e.g. Pouchen Indonesia · ID-IT Team';
        }
      });
    }
    if (titleEl) titleEl.addEventListener('input', function () { this.dataset.touched = '1'; });
    if (orgEl) orgEl.addEventListener('input', function () { this.dataset.touched = '1'; });

    modal.querySelectorAll('.ws-color-swatch').forEach(function (sw) {
      sw.addEventListener('click', function () {
        pendingFlagUpload = null;
        var col = this.getAttribute('data-color');
        if (colorEl) colorEl.value = col;
        modal.querySelectorAll('.ws-color-swatch').forEach(function (x) { x.classList.remove('active'); });
        this.classList.add('active');
        refreshFlagPreview();
      });
    });

    if (colorEl) {
      colorEl.addEventListener('input', function () {
        pendingFlagUpload = null;
        modal.querySelectorAll('.ws-color-swatch').forEach(function (x) { x.classList.remove('active'); });
        refreshFlagPreview();
      });
    }

    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener('click', function () {
        fileInput.value = '';
        fileInput.click();
      });
      fileInput.addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function (evt) {
          var dataUrl = String(evt.target.result || '');
          var commaIdx = dataUrl.indexOf(',');
          var base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : '';
          if (!base64) return;
          pendingFlagUpload = { name: f.name, dataUrl: dataUrl, base64: base64 };
          if (previewEl) previewEl.src = dataUrl;
        };
        reader.readAsDataURL(f);
      });
    }

    modal.querySelector('#workspaceEditForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = modal.querySelector('#wsFormErr');
      if (errEl) errEl.style.display = 'none';

      var codeVal = (codeEl ? codeEl.value : '').trim().toUpperCase();
      var nameVal = (nameEl ? nameEl.value : '').trim();
      var titleVal = (titleEl ? titleEl.value : '').trim();
      var orgVal = (orgEl ? orgEl.value : '').trim();
      var ipVal = (modal.querySelector('#wsIpPrefix') ? modal.querySelector('#wsIpPrefix').value : '').trim();
      var colorVal = colorEl ? colorEl.value : initColor;

      var res;
      if (isEdit) {
        res = dm.updateCustomWorkspace(areaObj.id, {
          name: nameVal,
          title: titleVal,
          org: orgVal,
          ipPrefix: ipVal,
          flagColor: colorVal,
          flagUpload: pendingFlagUpload
        });
      } else {
        var includeStarter = modal.querySelector('#wsIncludeStarter') ? !!modal.querySelector('#wsIncludeStarter').checked : true;
        res = dm.createWorkspace({
          id: codeVal,
          name: nameVal,
          title: titleVal,
          org: orgVal,
          ipPrefix: ipVal,
          flagColor: colorVal,
          flagUpload: pendingFlagUpload,
          includeStarterData: includeStarter
        });
      }

      if (!res || !res.ok) {
        if (errEl) {
          errEl.textContent = (res && res.error) || 'Could not save workspace.';
          errEl.style.display = 'block';
        }
        return;
      }

      closeModal();
      refreshAdminDiffBadge();

      var switchNowEl = modal.querySelector('#wsSwitchNow');
      if (!isEdit && switchNowEl && switchNowEl.checked && res.area && res.area.id) {
        dm.switchArea(res.area.id).then(function () {
          currentTab = 'systems';
          renderStandalone();
          if (window.showToast) {
            window.showToast('Created & switched to workspace ' + res.area.name + ' (' + res.area.id + '). Push & Sync to GitLab to publish.');
          }
        });
      } else {
        renderStandalone();
        if (window.showToast) {
          window.showToast((isEdit ? 'Updated' : 'Created') + ' workspace ' + res.area.name + ' (' + res.area.id + '). Push & Sync to GitLab to publish.');
        }
      }
    });
  }

  function renderGitLabTab(container, preservedLog, highlightPush) {
    var dm = window.POUCHEN_DATA_MANAGER;
    var isRestricted = isTestRestrictedUser();
    var gitCfg = dm.getGitLabConfig();
    if (isRestricted && !gitCfg.isDefault && dm.setActiveGitLabProfile) {
      dm.setActiveGitLabProfile('default');
      gitCfg = dm.getGitLabConfig();
    }
    var profiles = dm.getGitLabProfiles ? dm.getGitLabProfiles() : [];
    var diffSummary = dm.getGitDiffSummary ? dm.getGitDiffSummary() : { hasChanges: false, totalFiles: 0, files: [] };
    var webhookUrl = window.POUCHEN_WEBHOOK_URL || (window.POUCHEN_CONFIG ? window.POUCHEN_CONFIG.teamsWebhookUrl : '');

    var diffBannerHtml = diffSummary.hasChanges
      ? '<div class="admin-icons-pending-banner" style="margin-bottom:16px;">' +
        '  <span style="display:inline-flex;align-items:center;gap:8px;">' + adminSvg('git-branch', 15) + ' <span><strong>' + diffSummary.totalFiles + '</strong> ' + escapeHtml(t('admin.diff.filesChanged', 'file(s) changed')) + ' (<span class="c-add">+' + diffSummary.totalAdded + '</span> <span class="c-del">-' + diffSummary.totalRemoved + '</span>) ready to push to <code>' + escapeHtml(gitCfg.branch || 'main') + '</code></span></span>' +
        '  <button type="button" class="btn btn-secondary btn-sm" id="btnGitLabInspectDiff">' + adminSvg('git-branch', 13) + ' <span>' + escapeHtml(t('admin.diff.viewDiffBtn', 'View Git Diff')) + '</span></button>' +
        '</div>'
      : '<div class="admin-git-clean-banner">' + adminSvg('check-circle', 15) + ' <span>' + escapeHtml(t('admin.diff.noChanges', 'Working tree is clean — no pending data or icon changes.')) + '</span></div>';

    var profileOptionsHtml = profiles.map(function (p) {
      var sel = p.id === gitCfg.profileId ? ' selected' : '';
      var label = p.isDefault
        ? (p.name + ' (main only)')
        : (p.name + ' → ' + p.branch);
      return '<option value="' + escapeHtml(p.id) + '"' + sel + '>' + escapeHtml(label) + '</option>';
    }).join('');

    var defaultLogText =
      '--- GitLab CI/CD Auto-Deploy Console ready ---\n' +
      'Active Profile    : ' + gitCfg.profileName + (gitCfg.isDefault ? ' (Encrypted Project Token)' : ' (Personal Token)') + '\n' +
      'Target Repository : ' + gitCfg.url + '/' + gitCfg.projectId + '.git\n' +
      'Target Branch     : ' + (gitCfg.branch || 'main') + (gitCfg.isDefault ? ' [locked to main]' : ' [auto-created if new]') + '\n' +
      'Click [Push & Trigger Auto-Redeploy] to commit ALL changed data/*.json files and assets/icons/* to ' + (gitCfg.branch || 'main') + '.';

    var html =
      '<div class="admin-card" style="padding:24px;">' +
      '  <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:8px;">' +
      '    <div style="display:flex; align-items:center; gap:10px;">' + adminSvg('rocket', 20) + ' <h3 style="margin:0; font-size:1.15rem; font-weight:700;">' + escapeHtml(t('admin.gitlab.title', 'Git Push & GitLab Workflow Auto-Deployment')) + '</h3></div>' +
      (isRestricted ? '    <button type="button" class="btn btn-secondary btn-sm" id="btnGitBackToSystems">' + adminSvg('arrow-left', 13) + ' <span>' + escapeHtml(t('admin.gitlab.backToWorkspace', 'Back to Systems')) + '</span></button>' : '') +
      '  </div>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin:8px 0 16px;">' +
      '    Sync your live systems, team assignments, and uploaded/deleted icons directly into branch <code>' + escapeHtml(gitCfg.branch || 'main') + '</code> on internal GitLab ' +
      '    (<code>' + escapeHtml(gitCfg.url) + '/' + escapeHtml(gitCfg.projectId) + '</code>). ' +
      (isRestricted
        ? 'Click <strong>Push &amp; Trigger Auto-Redeploy</strong> below to push your workspace updates directly to <code>main</code>.'
        : 'The Default Profile pushes directly to <code>main</code> (triggering GitLab Pages deploy). Custom profiles push with your own token to a new branch.') +
      '  </p>' +
      diffBannerHtml +

      (!isRestricted
        ? '  <div class="admin-git-profile-bar">' +
          '    <div class="admin-git-profile-select-group">' +
          '      <label for="gitProfileSelect" class="admin-git-profile-label">' + escapeHtml(t('admin.gitlab.profileLabel', 'Active Push Profile')) + '</label>' +
          '      <select id="gitProfileSelect" class="admin-git-profile-select">' + profileOptionsHtml + '</select>' +
          (gitCfg.isDefault
            ? '<span class="badge badge-active" style="font-size:0.7rem;">' + escapeHtml(t('admin.gitlab.defaultProfileBadge', 'Default · main only · Encrypted Token')) + '</span>'
            : '<span class="badge badge-beta" style="font-size:0.7rem;">' + escapeHtml(t('admin.gitlab.customProfileBadge', 'Custom Profile · New Branch')) + '</span>') +
          '    </div>' +
          '    <div class="admin-git-profile-actions">' +
          '      <button type="button" class="btn btn-secondary btn-sm" id="btnNewGitProfile">' + adminSvg('plus', 13) + ' <span>' + escapeHtml(t('admin.gitlab.newProfileBtn', 'New Profile')) + '</span></button>' +
          (!gitCfg.isDefault ? '      <button type="button" class="btn btn-ghost btn-sm" id="btnResetGitSettings"><span>' + escapeHtml(t('admin.gitlab.useDefaultBtn', 'Use Default Profile')) + '</span></button>' : '') +
          (!gitCfg.isDefault ? '      <button type="button" class="btn btn-ghost btn-sm" id="btnDeleteGitProfile" style="color:var(--danger);">' + adminSvg('trash', 13) + ' <span>' + escapeHtml(t('admin.gitlab.deleteProfileBtn', 'Delete')) + '</span></button>' : '') +
          '    </div>' +
          '  </div>'
        : '') +

      (!gitCfg.isDefault
        ? '  <div class="form-row" style="margin-bottom:12px;">' +
          '    <label class="field" style="grid-column: 1 / -1;">' +
          '      <span class="field-label">' + escapeHtml(t('admin.gitlab.profileName', 'Profile Name')) + '</span>' +
          '      <input type="text" id="gitProfileName" value="' + escapeHtml(gitCfg.profileName || '') + '" placeholder="e.g. Ting Feature Branch">' +
          '    </label>' +
          '  </div>'
        : '') +

      '  <div class="form-row">' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.gitlab.instanceUrl', 'GitLab Instance URL')) + '</span>' +
      '      <input type="text" id="gitUrl" value="' + escapeHtml(gitCfg.url) + '" placeholder="https://pcggit.pouchen.com"' + (gitCfg.isDefault ? ' readonly' : '') + '>' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.gitlab.projectId', 'GitLab Project ID / Path')) + '</span>' +
      '      <input type="text" id="gitProjectId" value="' + escapeHtml(gitCfg.projectId) + '" placeholder="pmait/link_portal"' + (gitCfg.isDefault ? ' readonly' : '') + '>' +
      '    </label>' +
      '  </div>' +

      '  <div class="form-row" style="margin-top:12px;">' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.gitlab.token', 'GitLab Personal Access Token / Trigger Token')) +
      (gitCfg.isDefault
        ? ' <span class="badge badge-active" style="margin-left:6px; font-size:0.68rem;">Encrypted Default Token</span>'
        : ' <span class="badge badge-beta" style="margin-left:6px; font-size:0.68rem;">Encrypted Personal Token</span>') +
      '</span>' +
      (gitCfg.isDefault
        ? '<input type="password" id="gitToken" value="" readonly disabled placeholder="•••••••••••••••••••••••••••••••• (Encrypted Project Token Active)">'
        : '<input type="password" id="gitToken" value="" placeholder="' + (gitCfg.hasPersonalToken ? 'Saved encrypted token active (enter new glpat-... to replace)' : 'glpat-xxxxxxxxxxxxxxxxxxxx') + '">') +
      '      <span class="field-hint">' +
      (gitCfg.isDefault
        ? escapeHtml(t('admin.gitlab.defaultTokenHint', 'Encrypted project token active. Default profile pushes directly to main only. Click "+ New Profile" to push with your own token to a new branch.'))
        : escapeHtml(t('admin.gitlab.customTokenHint', 'Your personal token is encrypted locally in browser storage. Leave blank to keep your saved token.'))) +
      '</span>' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.gitlab.branch', 'Target Git Branch')) +
      (gitCfg.isDefault ? ' <span class="badge badge-active" style="margin-left:6px; font-size:0.68rem;">Locked: main only</span>' : '') +
      '</span>' +
      (gitCfg.isDefault
        ? '<input type="text" id="gitBranch" value="main" readonly disabled>'
        : '<input type="text" id="gitBranch" value="' + escapeHtml(gitCfg.branch || '') + '" placeholder="e.g. feat/catalog-update">') +
      '      <span class="field-hint">' +
      (gitCfg.isDefault
        ? escapeHtml(t('admin.gitlab.defaultBranchHint', 'Default profile can push directly to main branch only (triggers GitLab Pages deploy).'))
        : escapeHtml(t('admin.gitlab.customBranchHint', 'Must be a new or non-main branch (e.g. feat/my-update). Created automatically from main if missing.'))) +
      '</span>' +
      '    </label>' +
      '  </div>' +

      '  <div style="display:flex; gap:10px; margin-top:20px; flex-wrap:wrap; align-items:center;">' +
      '    <button type="button" class="btn btn-primary btn-gitlab-cta admin-h9' + ((isRestricted || highlightPush) ? ' btn-push-spotlight' : '') + '" id="btnPushToGitLab">' + adminSvg('zap', 14) + ' <span>' + (gitCfg.isDefault ? escapeHtml(t('admin.gitlab.pushBtn', 'Push & Trigger Auto-Redeploy')) : escapeHtml(t('admin.gitlab.pushNewBranchBtn', 'Push to Branch'))) + '</span></button>' +
      ((!gitCfg.isDefault && !isRestricted) ? '    <button type="button" class="btn btn-secondary admin-h9" id="btnSaveGitSettings">' + adminSvg('save', 14) + ' <span>' + escapeHtml(t('admin.gitlab.saveProfileBtn', 'Save Profile')) + '</span></button>' : '') +
      '    <button type="button" class="btn btn-secondary admin-h9' + (isRestricted ? ' admin-btn-restricted' : '') + '" id="btnTriggerWebhookSync"' + (isRestricted ? ' disabled aria-disabled="true" title="Restricted for TEST account"' : '') + '>' + adminSvg('message-square', 14) + ' <span>' + escapeHtml(t('admin.gitlab.syncTeamsBtn', 'Sync to Teams')) + '</span></button>' +
      '    <button type="button" class="btn btn-secondary admin-h9' + (isRestricted ? ' admin-btn-restricted' : '') + '" id="btnDownloadAllJson"' + (isRestricted ? ' disabled aria-disabled="true" title="Restricted for TEST account"' : '') + '>' + adminSvg('download', 14) + ' <span>' + escapeHtml(t('admin.gitlab.downloadBtn', 'Download JSON')) + '</span></button>' +
      '    <button type="button" class="btn btn-secondary admin-h9' + (isRestricted ? ' admin-btn-restricted' : '') + '" id="btnCopyGitCli"' + (isRestricted ? ' disabled aria-disabled="true" title="Restricted for TEST account"' : '') + '>' + adminSvg('clipboard', 14) + ' <span>' + escapeHtml(t('admin.gitlab.copyCliBtn', 'Copy Git CLI')) + '</span></button>' +
      '  </div>' +

      '  <div class="sync-status-terminal" id="gitlabSyncLog">' + escapeHtml(preservedLog || defaultLogText) + '</div>' +
      '</div>' +
      '<div id="gitProfileModal" class="admin-submodal" hidden></div>';

    container.innerHTML = html;

    var backSysBtn = container.querySelector('#btnGitBackToSystems');
    if (backSysBtn) {
      backSysBtn.addEventListener('click', function () {
        renderStandalone._allowRestrictedPush = false;
        currentTab = 'systems';
        renderStandalone();
      });
    }

    var inspectBtn = container.querySelector('#btnGitLabInspectDiff');
    if (inspectBtn) {
      inspectBtn.addEventListener('click', function () {
        openGitDiffModal();
      });
    }

    function appendLog(msg) {
      var logEl = document.getElementById('gitlabSyncLog');
      if (logEl) {
        var time = new Date().toLocaleTimeString();
        logEl.textContent += '\n[' + time + '] ' + msg;
        logEl.scrollTop = logEl.scrollHeight;
      }
    }

    function getCurrentLogText() {
      var logEl = document.getElementById('gitlabSyncLog');
      return logEl ? logEl.textContent : '';
    }

    function openNewGitProfileModal() {
      var modal = container.querySelector('#gitProfileModal');
      if (!modal) return;
      var todayTag = new Date().toISOString().split('T')[0].replace(/-/g, '');
      var suggestedBranch = 'feat/catalog-' + todayTag;

      modal.innerHTML =
        '<div class="admin-submodal-content" style="max-width:540px;">' +
        '  <div class="admin-modal-header">' +
        '    <h3>' + escapeHtml(t('admin.gitlab.newProfileTitle', 'Create Custom GitLab Push Profile')) + '</h3>' +
        '    <button type="button" class="admin-close-btn" id="closeGitProfModal" aria-label="Close">' + adminSvg('x', 16) + '</button>' +
        '  </div>' +
        '  <form id="newGitProfileForm" class="form admin-form">' +
        '    <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:4px;">Push with your own GitLab token to a new or feature branch (never directly to <code>main</code>). Your token is encrypted locally in browser storage.</p>' +
        '    <label class="field">' +
        '      <span class="field-label">' + escapeHtml(t('admin.gitlab.profileName', 'Profile Name')) + ' *</span>' +
        '      <input type="text" id="newGitProfName" required placeholder="e.g. My Dev Branch">' +
        '    </label>' +
        '    <div class="form-row">' +
        '      <label class="field">' +
        '        <span class="field-label">' + escapeHtml(t('admin.gitlab.instanceUrl', 'GitLab Instance URL')) + '</span>' +
        '        <input type="text" id="newGitProfUrl" required value="' + escapeHtml(gitCfg.url || 'https://pcggit.pouchen.com') + '">' +
        '      </label>' +
        '      <label class="field">' +
        '        <span class="field-label">' + escapeHtml(t('admin.gitlab.projectId', 'GitLab Project ID / Path')) + '</span>' +
        '        <input type="text" id="newGitProfProjectId" required value="' + escapeHtml(gitCfg.projectId || 'pmait/link_portal') + '">' +
        '      </label>' +
        '    </div>' +
        '    <label class="field">' +
        '      <span class="field-label">Your GitLab Personal Access Token *</span>' +
        '      <input type="password" id="newGitProfToken" required placeholder="glpat-xxxxxxxxxxxxxxxxxxxx" autocomplete="off">' +
        '      <span class="field-hint">Needs <code>api</code> or <code>write_repository</code> scope. Encrypted before saving.</span>' +
        '    </label>' +
        '    <label class="field">' +
        '      <span class="field-label">New Target Branch (non-main) *</span>' +
        '      <input type="text" id="newGitProfBranch" required value="' + escapeHtml(suggestedBranch) + '" placeholder="e.g. feat/my-update">' +
        '      <span class="field-hint">Cannot be <code>main</code>. If this branch does not exist on GitLab yet, it will be created from <code>main</code> when you push.</span>' +
        '    </label>' +
        '    <div id="newGitProfErr" style="display:none; color:var(--danger); font-size:0.84rem; font-weight:600; padding:8px 10px; border-radius:6px; background:var(--danger-bg);"></div>' +
        '    <div class="form-footer" style="display:flex; justify-content:flex-end; gap:8px; margin-top:8px;">' +
        '      <button type="button" class="btn btn-secondary" id="cancelGitProfModal">Cancel</button>' +
        '      <button type="submit" class="btn btn-primary">' + adminSvg('plus', 14) + ' <span>Create &amp; Use Profile</span></button>' +
        '    </div>' +
        '  </form>' +
        '</div>';

      modal.hidden = false;
      var closeFn = function () { modal.hidden = true; };
      modal.querySelector('#closeGitProfModal').addEventListener('click', closeFn);
      modal.querySelector('#cancelGitProfModal').addEventListener('click', closeFn);
      modal.addEventListener('click', function (ev) {
        if (ev.target === modal) closeFn();
      });

      modal.querySelector('#newGitProfileForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var errBox = modal.querySelector('#newGitProfErr');
        var res = dm.saveGitLabProfile({
          name: modal.querySelector('#newGitProfName').value.trim(),
          url: modal.querySelector('#newGitProfUrl').value.trim(),
          projectId: modal.querySelector('#newGitProfProjectId').value.trim(),
          token: modal.querySelector('#newGitProfToken').value.trim(),
          branch: modal.querySelector('#newGitProfBranch').value.trim()
        });
        if (!res || !res.ok) {
          errBox.textContent = (res && res.error) || 'Could not create profile.';
          errBox.style.display = 'block';
          return;
        }
        closeFn();
        renderGitLabTab(container);
        appendLog('[OK] Created and activated custom profile "' + res.config.profileName + '" targeting branch "' + res.config.branch + '".');
      });
    }

    var profSelect = container.querySelector('#gitProfileSelect');
    if (profSelect) {
      profSelect.addEventListener('change', function () {
        if (dm.setActiveGitLabProfile) {
          dm.setActiveGitLabProfile(this.value);
        }
        renderGitLabTab(container);
      });
    }

    var newProfBtn = container.querySelector('#btnNewGitProfile');
    if (newProfBtn) {
      newProfBtn.addEventListener('click', openNewGitProfileModal);
    }

    var delProfBtn = container.querySelector('#btnDeleteGitProfile');
    if (delProfBtn && dm.deleteGitLabProfile) {
      delProfBtn.addEventListener('click', function () {
        if (!gitCfg.isDefault && confirm('Delete custom GitLab profile "' + gitCfg.profileName + '"?')) {
          dm.deleteGitLabProfile(gitCfg.profileId);
          renderGitLabTab(container);
          appendLog('[OK] Deleted custom profile and switched back to Default Project Profile (main).');
        }
      });
    }

    var saveGitBtn = container.querySelector('#btnSaveGitSettings');
    if (saveGitBtn) {
      saveGitBtn.addEventListener('click', function () {
        var profNameEl = document.getElementById('gitProfileName');
        var enteredToken = document.getElementById('gitToken').value.trim();
        var enteredBranch = document.getElementById('gitBranch').value.trim();
        var res = dm.saveGitLabProfile({
          id: gitCfg.profileId,
          name: profNameEl ? profNameEl.value.trim() : gitCfg.profileName,
          url: document.getElementById('gitUrl').value.trim() || gitCfg.url || 'https://pcggit.pouchen.com',
          projectId: document.getElementById('gitProjectId').value.trim() || gitCfg.projectId || 'pmait/link_portal',
          token: enteredToken,
          branch: enteredBranch
        });
        if (!res || !res.ok) {
          alert((res && res.error) || 'Could not save GitLab profile.');
          return;
        }
        refreshAdminDiffBadge();
        renderGitLabTab(container);
        appendLog('[OK] Saved custom profile "' + res.config.profileName + '" (branch: ' + res.config.branch + ', token encrypted).');
      });
    }

    var resetGitBtn = container.querySelector('#btnResetGitSettings');
    if (resetGitBtn && dm.resetGitLabConfig) {
      resetGitBtn.addEventListener('click', function () {
        dm.resetGitLabConfig();
        renderGitLabTab(container);
        appendLog('[OK] Switched to Default Project Profile (main branch only).');
      });
    }

    container.querySelector('#btnPushToGitLab').addEventListener('click', function () {
      var resolvedCfg = dm.getGitLabConfig();
      var cfg;

      if (resolvedCfg.isDefault) {
        // Default profile is strictly locked to main branch and encrypted project token
        cfg = {
          profileId: 'default',
          profileName: resolvedCfg.profileName,
          isDefault: true,
          url: resolvedCfg.url || 'https://pcggit.pouchen.com',
          projectId: resolvedCfg.projectId || 'pmait/link_portal',
          token: resolvedCfg.token || '',
          branch: 'main'
        };
      } else {
        var profNameEl = document.getElementById('gitProfileName');
        var enteredToken = document.getElementById('gitToken').value.trim();
        var enteredBranch = document.getElementById('gitBranch').value.trim();
        var saveRes = dm.saveGitLabProfile({
          id: resolvedCfg.profileId,
          name: profNameEl ? profNameEl.value.trim() : resolvedCfg.profileName,
          url: document.getElementById('gitUrl').value.trim() || resolvedCfg.url || 'https://pcggit.pouchen.com',
          projectId: document.getElementById('gitProjectId').value.trim() || resolvedCfg.projectId || 'pmait/link_portal',
          token: enteredToken,
          branch: enteredBranch
        });
        if (!saveRes || !saveRes.ok) {
          var errMsg = (saveRes && saveRes.error) || 'Invalid custom GitLab profile settings.';
          appendLog('[ERR] ' + errMsg);
          alert(errMsg);
          return;
        }
        cfg = dm.getGitLabConfig();
      }

      if (cfg.isDefault && cfg.branch !== 'main') {
        appendLog('[ERR] Default profile can push directly to main branch only.');
        return;
      }
      if (!cfg.isDefault && cfg.branch.toLowerCase() === 'main') {
        appendLog('[ERR] Custom profiles must push to a new/non-main branch.');
        return;
      }

      appendLog('Starting synchronization to GitLab (' + cfg.profileName + ' → ' + cfg.branch + ')...');
      var curArea = dm.getCurrentArea ? dm.getCurrentArea() : 'MM';
      var areaPaths = dm.getAreaFilePaths ? dm.getAreaFilePaths(curArea) : { systems: 'data/mmsystems.json', members: 'data/mmmembers.json', categories: 'data/mmcategories.json', tags: 'data/mmtags.json', meta: 'data/meta.json' };
      appendLog('1/4 Preparing ' + curArea + ' workspace data files (' + (window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0) + ' systems, ' + (window.POUCHEN_TEAM ? window.POUCHEN_TEAM.length : 0) + ' members)...');

      var systemsJson = dm.exportJson();
      var membersJson = dm.exportMembersJson();
      var categoriesJson = dm.exportCategoriesJson();
      var tagsJson = dm.exportTagsJson();
      var pendingIcons = dm.getPendingIconChanges
        ? dm.getPendingIconChanges()
        : { uploads: [], deletes: [], hasChanges: false, manifestJson: '' };

      if (pendingIcons.hasChanges) {
        appendLog('  * Including ' + pendingIcons.uploads.length + ' icon upload(s) and ' + pendingIcons.deletes.length + ' icon deletion(s) in assets/icons/ + data/icons.json...');
      }

      if (!cfg.token) {
        appendLog('[WARN] GitLab Access Token not provided.');
        appendLog('[INFO] Create a custom profile with your token or use the Default Project Profile.');
        return;
      }

      var baseUrl = cfg.url.replace(/\/+$/, '');
      var encodedProj = encodeURIComponent(cfg.projectId);
      var commitUrl = baseUrl + '/api/v4/projects/' + encodedProj + '/repository/commits';
      appendLog('2/4 Checking target branch "' + cfg.branch + '" & pending changes...');

      var diffNow = dm.getGitDiffSummary ? dm.getGitDiffSummary() : null;
      var changedPaths = {};
      if (diffNow && diffNow.files) {
        diffNow.files.forEach(function (f) { changedPaths[f.path] = f.status || 'modified'; });
      }
      var curAreaMeta = (dm.getAreaMeta) ? dm.getAreaMeta(curArea) : null;
      var isCurCustom = Boolean(curAreaMeta && !curAreaMeta.isDefault);
      var wsBundle = (dm.getPendingWorkspacePushBundle) ? dm.getPendingWorkspacePushBundle() : { extraAreaFiles: [], flagUploads: [], deletedPaths: [] };

      var commitActions = [];
      if (!diffNow || changedPaths[areaPaths.systems]) {
        commitActions.push({ action: 'update', file_path: areaPaths.systems, content: systemsJson, _checkRepo: isCurCustom || changedPaths[areaPaths.systems] === 'added' });
      }
      if (!diffNow || changedPaths[areaPaths.members]) {
        commitActions.push({ action: 'update', file_path: areaPaths.members, content: membersJson, _checkRepo: isCurCustom || changedPaths[areaPaths.members] === 'added' });
      }
      if (!diffNow || changedPaths[areaPaths.categories]) {
        commitActions.push({ action: 'update', file_path: areaPaths.categories, content: categoriesJson, _checkRepo: isCurCustom || changedPaths[areaPaths.categories] === 'added' });
      }
      if (!diffNow || changedPaths[areaPaths.tags]) {
        commitActions.push({ action: 'update', file_path: areaPaths.tags, content: tagsJson, _checkRepo: isCurCustom || changedPaths[areaPaths.tags] === 'added' });
      }

      wsBundle.extraAreaFiles.forEach(function (ef) {
        commitActions.push({ action: ef.isNew ? 'create' : 'update', file_path: ef.path, content: ef.content, _checkRepo: true });
      });
      wsBundle.flagUploads.forEach(function (fu) {
        commitActions.push({ action: fu.action || 'create', file_path: fu.path, content: fu.base64, encoding: 'base64', _checkRepo: true });
      });
      wsBundle.deletedPaths.forEach(function (dp) {
        commitActions.push({ action: 'delete', file_path: dp, _checkRepo: true });
      });

      if (pendingIcons.hasChanges) {
        commitActions.push({
          action: 'update',
          file_path: 'data/icons.json',
          content: pendingIcons.manifestJson
        });
        pendingIcons.uploads.forEach(function (u) {
          commitActions.push({
            action: u.action,
            file_path: u.path,
            content: u.base64,
            encoding: 'base64'
          });
        });
        pendingIcons.deletes.forEach(function (delName) {
          commitActions.push({
            action: 'delete',
            file_path: 'assets/icons/' + delName
          });
        });
      }

      if (changedPaths['data/user.json'] && dm.exportUsersJson) {
        commitActions.push({
          action: (dm.isUsersInRepo && dm.isUsersInRepo()) ? 'update' : 'create',
          file_path: 'data/user.json',
          content: dm.exportUsersJson(),
          _checkRepo: true
        });
      }

      var hasAnyChanges = commitActions.length > 0 || !diffNow || Boolean(changedPaths['data/meta.json']);
      if (!hasAnyChanges) {
        appendLog('[OK] Working tree is clean — no changed files to commit.');
        return;
      }

      var ipResolvePromise = (dm.getResolvedClientIp && dm.getResolvedClientIp())
        ? Promise.resolve(dm.getResolvedClientIp())
        : ((dm.detectLocalIp) ? dm.detectLocalIp(false).catch(function () { return ''; }) : Promise.resolve(''));

      var pushMetaSnapshot = null;

      var checkBranchPromise = cfg.isDefault
        ? Promise.resolve(false)
        : fetch(baseUrl + '/api/v4/projects/' + encodedProj + '/repository/branches/' + encodeURIComponent(cfg.branch), {
            headers: { 'PRIVATE-TOKEN': cfg.token },
            cache: 'no-store'
          }).then(function (r) {
            if (r.status === 404) {
              appendLog('  * Branch "' + cfg.branch + '" does not exist yet — creating new branch from "main"...');
              return true;
            }
            return false;
          }).catch(function () {
            return false;
          });

      var isNewBranchFlag = false;
      Promise.all([checkBranchPromise, ipResolvePromise]).then(function (pair) {
        var isNewBranch = pair[0];
        var resolvedIp = pair[1];
        if (resolvedIp && dm.setClientIp) {
          dm.setClientIp(resolvedIp);
        }
        isNewBranchFlag = isNewBranch;
        var checkRef = isNewBranch ? 'main' : (cfg.branch || 'main');

        pushMetaSnapshot = dm.preparePushMeta ? dm.preparePushMeta(resolvedIp) : null;
        var metaJson = pushMetaSnapshot ? pushMetaSnapshot.json : dm.exportMetaJson();
        commitActions.push({ action: 'update', file_path: 'data/meta.json', content: metaJson });

        if (pushMetaSnapshot) {
          appendLog('3/4 Auto-versioned release: ' + pushMetaSnapshot.version + ' · IP: ' + pushMetaSnapshot.updatedIp);
          appendLog('    Adjusted: ' + pushMetaSnapshot.entry.adjusted);
        }

        var repoChecks = commitActions.map(function (actObj) {
          if (!actObj._checkRepo) return Promise.resolve(actObj);
          var fileCheckUrl = baseUrl +
            '/api/v4/projects/' + encodedProj +
            '/repository/files/' + encodeURIComponent(actObj.file_path) +
            '?ref=' + encodeURIComponent(checkRef);
          return fetch(fileCheckUrl, {
            headers: { 'PRIVATE-TOKEN': cfg.token },
            cache: 'no-store'
          }).then(function (r) {
            if (actObj.action === 'delete') {
              return r.ok ? actObj : null;
            }
            actObj.action = r.ok ? 'update' : 'create';
            return actObj;
          }).catch(function () {
            return actObj;
          });
        });

        return Promise.all(repoChecks).then(function (resolvedActions) {
          commitActions = resolvedActions.filter(Boolean).map(function (a) {
            var clean = Object.assign({}, a);
            delete clean._checkRepo;
            return clean;
          });
        });
      }).then(function () {
        if (commitActions.length === 0) {
          appendLog('[OK] Working tree is clean — no changed files to commit.');
          return null;
        }
        if (webhookUrl) {
          appendLog('4/4 Notifying Power Automate & Teams channel...');
          postWebhook(webhookUrl, {
            title: '[Admin Sync] ' + (pushMetaSnapshot ? pushMetaSnapshot.version : 'Catalog Auto-Sync'),
            type: 'git_sync',
            system: 'Internal System Gallery',
            contact: 'Admin Portal',
            message: pushMetaSnapshot ? pushMetaSnapshot.entry.adjusted : 'Updated system catalog, categories, tags, meta, icons, and IT team assignments.',
            timestamp: new Date().toISOString(),
            facts: [
              { name: 'Version', value: pushMetaSnapshot ? pushMetaSnapshot.version : '' },
              { name: 'Updated IP', value: pushMetaSnapshot ? pushMetaSnapshot.updatedIp : 'Not detected' },
              { name: 'Profile', value: cfg.profileName },
              { name: 'Target Branch', value: cfg.branch },
              { name: 'Systems Count', value: String(window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0) },
              { name: 'Team Members Count', value: String(window.POUCHEN_TEAM ? window.POUCHEN_TEAM.length : 0) },
              { name: 'Icons Synced', value: String(pendingIcons.uploads.length + ' added/updated, ' + pendingIcons.deletes.length + ' deleted') },
              { name: 'GitLab Repo', value: cfg.url + '/' + cfg.projectId }
            ]
          }).then(function (res) {
            appendLog('[OK] Webhook notification delivered (' + res.mode + ').');
          }).catch(function (e) {
            appendLog('[WARN] Webhook notice warning: ' + e.message);
          });
        }
        var commitMsgVer = pushMetaSnapshot ? (pushMetaSnapshot.version + ' — ') : '';
        var commitSummary = pushMetaSnapshot && pushMetaSnapshot.entry ? pushMetaSnapshot.entry.adjusted : ('auto-update ' + curArea + ' area catalog');
        if (commitSummary.length > 140) commitSummary = commitSummary.slice(0, 137) + '...';
        var commitPayload = {
          branch: cfg.branch,
          commit_message: 'chore(catalog): ' + commitMsgVer + commitSummary,
          actions: commitActions
        };
        if (isNewBranchFlag && !cfg.isDefault) {
          commitPayload.start_branch = 'main';
        }

        return fetch(commitUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'PRIVATE-TOKEN': cfg.token
          },
          body: JSON.stringify(commitPayload)
        });
      })
        .then(function (r) {
          if (!r) return;
          if (r.ok || r.status === 201 || r.status === 200) {
            if (dm.applyPushedMeta && pushMetaSnapshot) dm.applyPushedMeta(pushMetaSnapshot);
            if (dm.markPushed) dm.markPushed();
            if (pendingIcons.hasChanges && dm.clearPendingIconChanges) {
              dm.clearPendingIconChanges();
            }
            refreshAdminDiffBadge();
            return r.json().then(function (res) {
              appendLog('[OK] SUCCESS! Commit ' + (res.short_id || res.id || 'ok') + ' pushed to ' + (isNewBranchFlag ? 'new branch ' : 'branch ') + cfg.branch + (pushMetaSnapshot ? (' (' + pushMetaSnapshot.version + ')') : '') + '.');
              if (cfg.isDefault) {
                appendLog('[DEPLOY] GitLab CI/CD Pipeline has started on main! Portal will automatically redeploy in 1-2 minutes.');
              } else {
                var mrUrl = baseUrl + '/' + cfg.projectId + '/-/merge_requests/new?merge_request%5Bsource_branch%5D=' + encodeURIComponent(cfg.branch);
                appendLog('[MR] Open Merge Request to main: ' + mrUrl);
              }
              renderGitLabTab(container, getCurrentLogText());
            });
          } else {
            return r.text().then(function (txt) {
              appendLog('[WARN] GitLab API returned HTTP ' + r.status + ': ' + txt);
              appendLog('[INFO] If CORS is blocked or token lacks write permission, please run the CLI push command.');
            });
          }
        })
        .catch(function (err) {
          appendLog('[ERR] Network error: ' + err.message);
          appendLog('[INFO] You can push manually using Git CLI: git add data/ assets/icons/ && git commit -m "sync" && git push origin ' + cfg.branch);
        });
    });

    container.querySelector('#btnTriggerWebhookSync').addEventListener('click', function () {
      if (isRestricted) return;
      if (!webhookUrl) {
        alert('Please configure the webhook URL first in the config.');
        return;
      }
      appendLog('Dispatching sync alert to Microsoft Teams channel...');
      postWebhook(webhookUrl, {
        title: '[Admin Sync] Live Catalog & Team Sync Notice',
        type: 'sync',
        system: 'Admin Portal',
        contact: 'Admin Hub',
        message: 'Admin triggered manual sync of internal catalog and team assignments.',
        timestamp: new Date().toISOString(),
        facts: [
          { name: 'Systems Count', value: String(window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0) },
          { name: 'Team Members', value: String(window.POUCHEN_TEAM ? window.POUCHEN_TEAM.length : 0) }
        ]
      }).then(function (res) {
        appendLog('[OK] Sync alert delivered (' + res.mode + (res.status ? ', HTTP ' + res.status : '') + ')');
      }).catch(function (err) {
        appendLog('[ERR] Webhook failed: ' + err.message);
      });
    });

    container.querySelector('#btnDownloadAllJson').addEventListener('click', function () {
      if (isRestricted) return;
      var curArea = dm.getCurrentArea ? dm.getCurrentArea() : 'MM';
      var paths = dm.getAreaFilePaths ? dm.getAreaFilePaths(curArea) : { systems: 'data/mmsystems.json', members: 'data/mmmembers.json', categories: 'data/mmcategories.json', tags: 'data/mmtags.json' };
      var files = [
        { name: paths.systems.split('/').pop(),    content: dm.exportJson() },
        { name: paths.members.split('/').pop(),    content: dm.exportMembersJson() },
        { name: paths.categories.split('/').pop(), content: dm.exportCategoriesJson() },
        { name: paths.tags.split('/').pop(),       content: dm.exportTagsJson() },
        { name: 'meta.json',                       content: dm.exportMetaJson() },
        { name: 'icons.json',                      content: dm.exportIconsManifestJson ? dm.exportIconsManifestJson() : '{"icons":[]}' },
        { name: 'user.json',                       content: dm.exportUsersJson ? dm.exportUsersJson() : '{"users":[]}' }
      ];
      files.forEach(function (f, i) {
        setTimeout(function () {
          var blob = new Blob([f.content], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url; a.download = f.name;
          document.body.appendChild(a); a.click();
          document.body.removeChild(a); URL.revokeObjectURL(url);
        }, i * 320);
      });
      appendLog('[OK] Triggered download for all 7 ' + curArea + ' data/*.json files.');
    });

    container.querySelector('#btnCopyGitCli').addEventListener('click', function () {
      if (isRestricted) return;
      var branch = document.getElementById('gitBranch') ? document.getElementById('gitBranch').value.trim() : 'main';
      var cmd = 'git add data/ assets/icons/ && git commit -m "chore(catalog): sync data and icons" && git push origin ' + (branch || 'main');
      navigator.clipboard.writeText(cmd).then(function () {
        appendLog('[OK] Copied to clipboard: ' + cmd);
      });
    });
  }

  /* ==========================================================================
     TAB 4: WEBHOOK, ALERTS & META SETTINGS (data/meta.json)
     ========================================================================== */

  function formatLogDate(isoStr) {
    if (!isoStr) return '—';
    try {
      var d = new Date(isoStr);
      if (isNaN(d.getTime())) return String(isoStr);
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    } catch (e) {
      return String(isoStr);
    }
  }

  function renderWebhookTab(container) {
    var dm = window.POUCHEN_DATA_MANAGER;
    var raw = dm.getRawData();
    var curVer = raw.version || 'Beta - 0.1.0';
    var curUpdatedAt = raw.updatedAt || new Date().toISOString();
    var resolvedIp = (dm.getResolvedClientIp && dm.getResolvedClientIp()) || '';
    var curUpdatedIp = resolvedIp || raw.updatedIp || '';
    var nextAutoVer = (dm.incrementVersionNumber && !raw.manualVersionOverride)
      ? dm.incrementVersionNumber(curVer)
      : curVer;
    var logs = Array.isArray(raw.logs) ? raw.logs.slice().reverse() : [];

    var logRowsHtml = logs.length
      ? logs.map(function (entry, idx) {
          var rowNum = logs.length - idx;
          return '<tr>' +
            '  <td><span class="admin-mono-badge">' + rowNum + '</span></td>' +
            '  <td style="white-space:nowrap;" title="' + escapeHtml(entry.date || '') + '"><code>' + escapeHtml(formatLogDate(entry.date)) + '</code></td>' +
            '  <td><span class="badge badge-beta" style="white-space:nowrap;">' + escapeHtml(entry.version || '—') + '</span></td>' +
            '  <td class="admin-log-adjusted-cell">' + escapeHtml(entry.adjusted || '—') + '</td>' +
            '  <td style="white-space:nowrap;"><code>' + escapeHtml(entry.ip || 'Not detected') + '</code></td>' +
            '</tr>';
        }).join('')
      : '<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">' +
        escapeHtml(t('admin.meta.logEmpty', 'No push history recorded yet. Every GitLab push will automatically increment the version and log details here.')) +
        '</td></tr>';

    container.innerHTML =
      '<div class="admin-card" style="padding:24px; margin-bottom:18px;">' +
      '  <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">' + adminSvg('settings', 20) + ' <h3 style="margin:0; font-size:1.15rem; font-weight:700;">' + escapeHtml(t('admin.meta.title', 'Meta & Version_Log')) + ' (<code>data/meta.json</code>)</h3></div>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:16px;">' +
      '    ' + escapeHtml(t('admin.meta.desc', 'Manage System Version and track update history in data/meta.json. Every GitLab push automatically increments the patch number unless manually overridden here.')) +
      '  </p>' +
      '  <div class="admin-meta-fields-grid">' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.meta.version', 'System Version')) + '</span>' +
      '      <input type="text" id="metaVersionInput" value="' + escapeHtml(curVer) + '" placeholder="Beta - 0.1.0">' +
      '      <span class="field-hint" id="metaVersionHint">' +
      (raw.manualVersionOverride
        ? escapeHtml(t('admin.meta.manualOverrideHint', 'Manual override active — next push will publish: ')) + '<code>' + escapeHtml(curVer) + '</code>'
        : escapeHtml(t('admin.meta.autoBumpHint', 'Next GitLab push auto-increments to: ')) + '<code>' + escapeHtml(nextAutoVer) + '</code>') +
      '</span>' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.meta.updatedAt', 'Last Modified Timestamp')) + ' (<code>updatedAt</code>)</span>' +
      '      <input type="text" id="metaUpdatedAtDisplay" value="' + escapeHtml(curUpdatedAt) + '" readonly style="background:var(--surface-alt); font-family:var(--font-mono); font-size:0.85rem;">' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.meta.updatedIp', 'Updated IP Address')) + ' (<code>updatedIp</code>)</span>' +
      '      <div style="display:flex; gap:8px; align-items:center;">' +
      '        <input type="text" id="metaUpdatedIpInput" value="' + escapeHtml(curUpdatedIp) + '" placeholder="' + escapeHtml(t('admin.meta.ipPlaceholder', 'Auto-detected IPv4 or manual')) + '" style="font-family:var(--font-mono); font-size:0.85rem; flex:1;">' +
      '        <button type="button" class="btn btn-secondary btn-sm admin-h9" id="btnMetaDetectIp" title="' + escapeHtml(t('admin.meta.detectIpTitle', 'Detect local IPv4 via WebRTC')) + '">' + adminSvg('refresh', 13) + ' <span>' + escapeHtml(t('clientIp.btnDetect', 'Detect')) + '</span></button>' +
      '      </div>' +
      '      <span class="field-hint">' + escapeHtml(t('admin.meta.ipHint', 'Recorded into data/meta.json and Update Log on save/push.')) + '</span>' +
      '    </label>' +
      '  </div>' +
      '  <div style="display:flex; gap:12px; margin-top:16px; align-items:center; flex-wrap:wrap;">' +
      '    <button type="button" class="btn btn-primary admin-h9" id="btnSaveMeta">' + adminSvg('save', 14) + ' <span>' + escapeHtml(t('admin.meta.saveBtn', 'Save Meta Settings')) + '</span></button>' +
      '    <span id="metaSaveResult" style="font-size:0.9rem; font-weight:600;"></span>' +
      '  </div>' +
      '</div>' +

      '<div class="admin-card">' +
      '  <div class="admin-card-toolbar">' +
      '    <div class="admin-toolbar-left">' +
      '      <span style="display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:0.95rem;">' + adminSvg('history', 16) + ' ' + escapeHtml(t('admin.meta.logTitle', 'Update Log')) + '</span>' +
      '      <span class="admin-record-count">' + logs.length + ' ' + escapeHtml(t('admin.meta.logCountSuffix', 'entries')) + '</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table admin-meta-log-table">' +
      '      <thead>' +
      '        <tr>' +
      '          <th style="width:56px;">#</th>' +
      '          <th style="width:170px;">' + escapeHtml(t('admin.meta.colDate', 'Date')) + '</th>' +
      '          <th style="width:140px;">' + escapeHtml(t('admin.meta.colVersion', 'Version')) + '</th>' +
      '          <th>' + escapeHtml(t('admin.meta.colAdjusted', 'Adjusted Things')) + '</th>' +
      '          <th style="width:155px;">' + escapeHtml(t('admin.meta.colIp', 'Updated IP Address')) + '</th>' +
      '        </tr>' +
      '      </thead>' +
      '      <tbody id="metaUpdateLogTbody">' + logRowsHtml + '</tbody>' +
      '    </table>' +
      '  </div>' +
      '</div>';

    var detectBtn = container.querySelector('#btnMetaDetectIp');
    if (detectBtn && dm.detectLocalIp) {
      detectBtn.addEventListener('click', function () {
        detectBtn.disabled = true;
        dm.detectLocalIp(true, { forceFresh: true, explicit: true }).then(function (ip) {
          detectBtn.disabled = false;
          var ipInp = container.querySelector('#metaUpdatedIpInput');
          if (ip) {
            if (dm.setClientIp) dm.setClientIp(ip);
            if (ipInp) ipInp.value = ip;
          } else if (window.showToast) {
            window.showToast(t('clientIp.notDetected', 'IP not detected'));
          }
        }).catch(function () {
          detectBtn.disabled = false;
        });
      });
    }

    container.querySelector('#btnSaveMeta').addEventListener('click', function () {
      var ver = container.querySelector('#metaVersionInput').value.trim() || 'Beta - 0.1.0';
      var ipVal = container.querySelector('#metaUpdatedIpInput').value.trim();
      var manualOverride = ver !== curVer || Boolean(raw.manualVersionOverride);
      dm.updateMeta({
        version: ver,
        updatedIp: ipVal,
        manualOverride: manualOverride
      });
      refreshAdminDiffBadge();
      var tsInput = container.querySelector('#metaUpdatedAtDisplay');
      var d = dm.getRawData();
      if (tsInput) tsInput.value = d.updatedAt || '';
      var hintEl = container.querySelector('#metaVersionHint');
      if (hintEl) {
        var nextVer = (dm.incrementVersionNumber && !d.manualVersionOverride) ? dm.incrementVersionNumber(ver) : ver;
        hintEl.innerHTML = d.manualVersionOverride
          ? escapeHtml(t('admin.meta.manualOverrideHint', 'Manual override active — next push will publish: ')) + '<code>' + escapeHtml(ver) + '</code>'
          : escapeHtml(t('admin.meta.autoBumpHint', 'Next GitLab push auto-increments to: ')) + '<code>' + escapeHtml(nextVer) + '</code>';
      }
      var res = container.querySelector('#metaSaveResult');
      if (res) {
        res.textContent = t('admin.meta.savedNotice', 'Saved! Version: ') + ver + ' · IP: ' + (ipVal || 'Not detected');
        res.style.color = 'var(--success)';
        setTimeout(function () { if (res) res.textContent = ''; }, 4000);
      }
    });
  }

  /* ==========================================================================
     TAB 5: EXPORT & SYNC JSON
     ========================================================================== */

  function renderExportTab(container) {
    var dm = window.POUCHEN_DATA_MANAGER;
    var activePreview = 'systems';

    function getJsonByKey(key) {
      if (key === 'categories') return dm.exportCategoriesJson();
      if (key === 'tags') return dm.exportTagsJson();
      if (key === 'members') return dm.exportMembersJson();
      if (key === 'meta') return dm.exportMetaJson();
      if (key === 'icons') return dm.exportIconsManifestJson ? dm.exportIconsManifestJson() : '{"icons":[]}';
      if (key === 'user') return dm.exportUsersJson ? dm.exportUsersJson() : '{"users":[]}';
      return dm.exportJson();
    }

    function triggerDownload(filename, content) {
      var blob = new Blob([content], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    var curArea = dm.getCurrentArea ? dm.getCurrentArea() : 'MM';
    var areaPaths = dm.getAreaFilePaths ? dm.getAreaFilePaths(curArea) : { systems: 'data/mmsystems.json', categories: 'data/mmcategories.json', tags: 'data/mmtags.json', members: 'data/mmmembers.json' };
    var sysFile = areaPaths.systems.split('/').pop();
    var catFile = areaPaths.categories.split('/').pop();
    var tagFile = areaPaths.tags.split('/').pop();
    var memFile = areaPaths.members.split('/').pop();
    var isExcelMode = exportSubMode === 'excel';

    var topSwitchHtml =
      '<div class="admin-export-topbar">' +
      '  <div class="admin-export-mode-switch" role="tablist" aria-label="' + escapeHtml(t('admin.export.switchLabel', 'Sync & Export Guide Mode')) + '">' +
      '    <button type="button" class="admin-export-mode-btn' + (!isExcelMode ? ' active' : '') + '" data-mode="json" role="tab" aria-selected="' + (!isExcelMode ? 'true' : 'false') + '">' +
      '      ' + adminSvg('code', 15) + ' <span>' + escapeHtml(t('admin.export.modeJson', 'JSON Data Guide')) + '</span>' +
      '    </button>' +
      '    <button type="button" class="admin-export-mode-btn' + (isExcelMode ? ' active' : '') + '" data-mode="excel" role="tab" aria-selected="' + (isExcelMode ? 'true' : 'false') + '">' +
      '      ' + adminSvg('file-spreadsheet', 15) + ' <span>' + escapeHtml(t('admin.export.modeExcel', 'EXCEL (.xlsx) Guide')) + '</span>' +
      '    </button>' +
      '  </div>' +
      '  <span class="admin-auth-badge" style="background:var(--accent); color:#fff;">' + escapeHtml(t('area.workspace', 'Workspace')) + ': <strong>' + escapeHtml(curArea) + '</strong></span>' +
      '</div>';

    var bodyHtml = '';

    if (isExcelMode) {
      var cliExportCmd = 'python scripts/excel_sync.py export ALL';
      var cliImportCmd = 'python scripts/excel_sync.py import ALL';

      bodyHtml =
        '<div class="admin-card admin-guide-card">' +
        '  <div class="admin-guide-head">' +
        '    <div class="admin-guide-icon">' + adminSvg('file-spreadsheet', 22) + '</div>' +
        '    <div>' +
        '      <h3>' + escapeHtml(t('admin.export.excelTitle', 'Excel (.xlsx) Two-Way Spreadsheet Guide')) + '</h3>' +
        '      <p>' + escapeHtml(t('admin.export.excelDesc', 'Manage Systems, Categories, Tags, and IT Team Members offline in Microsoft Excel, then import cleanly back into the portal.')) + '</p>' +
        '    </div>' +
        '  </div>' +

        '  <div class="admin-guide-actions">' +
        '    <button type="button" class="btn btn-primary" id="btnExportExcelTab">' + adminSvg('download', 14) + ' <span>' + escapeHtml(t('admin.export.exportExcelBtn', 'Export Excel (.xlsx)')) + ' (' + escapeHtml(curArea) + ')</span></button>' +
        '    <button type="button" class="btn btn-secondary" id="btnImportExcelTab">' + adminSvg('upload', 14) + ' <span>' + escapeHtml(t('admin.export.importExcelBtn', 'Import Excel (.xlsx)')) + '</span></button>' +
        '    <input type="file" id="excelTabFileInput" accept=".xlsx" style="display:none;">' +
        '  </div>' +

        '  <div class="admin-guide-steps">' +
        '    <div class="admin-guide-step">' +
        '      <span class="guide-step-num">01</span>' +
        '      <div><strong>' + escapeHtml(t('admin.export.excelStep1Title', 'Export Workspace Workbook')) + '</strong><p>' + escapeHtml(t('admin.export.excelStep1Desc', 'Download the live .xlsx template containing all 5 synchronized sheets for the active area workspace.')) + '</p></div>' +
        '    </div>' +
        '    <div class="admin-guide-step">' +
        '      <span class="guide-step-num">02</span>' +
        '      <div><strong>' + escapeHtml(t('admin.export.excelStep2Title', 'Edit 5 Standardized Sheets')) + '</strong><p>' + escapeHtml(t('admin.export.excelStep2Desc', 'Update rows cleanly in Excel without altering header names. Keep Slug IDs and URLs unique across systems.')) + '</p></div>' +
        '    </div>' +
        '    <div class="admin-guide-step">' +
        '      <span class="guide-step-num">03</span>' +
        '      <div><strong>' + escapeHtml(t('admin.export.excelStep3Title', 'Import Back into Browser')) + '</strong><p>' + escapeHtml(t('admin.export.excelStep3Desc', 'Import the saved .xlsx file here to preview changes immediately in Gallery, Team, and Git Diff.')) + '</p></div>' +
        '    </div>' +
        '    <div class="admin-guide-step">' +
        '      <span class="guide-step-num">04</span>' +
        '      <div><strong>' + escapeHtml(t('admin.export.excelStep4Title', 'Commit & Push to GitLab main')) + '</strong><p>' + escapeHtml(t('admin.export.excelStep4Desc', 'Inspect the pending diff badge in the topbar, then click Push & Sync to deploy via GitLab CI/CD.')) + '</p></div>' +
        '    </div>' +
        '  </div>' +

        '  <div class="admin-guide-subblock">' +
        '    <h4>' + adminSvg('book-open', 15) + ' <span>' + escapeHtml(t('admin.export.excelSheetsTitle', 'Workbook Sheet Structure (5 Sheets)')) + '</span></h4>' +
        '    <div class="admin-sheet-grid">' +
        '      <div class="admin-sheet-box"><code>Systems</code><span>' + escapeHtml(t('admin.export.sheetSystemsDesc', 'Serial, Slug ID, Multi-language Names, Category, URL, Icon path, Status, Tags, Main/Backup IT, Flags.')) + '</span></div>' +
        '      <div class="admin-sheet-box"><code>Categories</code><span>' + escapeHtml(t('admin.export.sheetCatsDesc', 'Serial, Category ID, translation key, and localized display labels (EN/MY/ZH-TW/VI).')) + '</span></div>' +
        '      <div class="admin-sheet-box"><code>Tags</code><span>' + escapeHtml(t('admin.export.sheetTagsDesc', 'Serial, Filter tag IDs and badge labels such as QAS, PRD, MES, MPS, and plant tags.')) + '</span></div>' +
        '      <div class="admin-sheet-box"><code>Members</code><span>' + escapeHtml(t('admin.export.sheetMembersDesc', 'Serial, Member ID, Nickname, Name, Email, Teams, Website, Ext/Mobile, Plant, Assigned Systems.')) + '</span></div>' +
        '      <div class="admin-sheet-box"><code>Icons</code><span>' + escapeHtml(t('admin.export.sheetIconsDesc', 'Serial, Icon Name, assets/icons/ Path, Repo Status, Used By references, and Used JSON Files.')) + '</span></div>' +
        '    </div>' +
        '  </div>' +

        '  <div class="admin-guide-subblock">' +
        '    <h4>' + adminSvg('terminal', 15) + ' <span>' + escapeHtml(t('admin.export.excelCliTitle', 'Offline Repository Sync via Python CLI')) + '</span></h4>' +
        '    <p class="admin-text-sub">' + escapeHtml(t('admin.export.excelCliDesc', 'When maintaining templates directly inside the git repository, run the included Python script from the project root:')) + '</p>' +
        '    <div class="admin-cli-row">' +
        '      <code>' + cliExportCmd + ' &amp;&amp; ' + cliImportCmd + '</code>' +
        '      <button type="button" class="btn btn-secondary btn-sm" id="btnCopyExcelCli">' + adminSvg('copy', 13) + ' <span>' + escapeHtml(t('admin.export.copyCliBtn', 'Copy Command')) + '</span></button>' +
        '    </div>' +
        '  </div>' +
        '</div>';
    } else {
      bodyHtml =
        '<div class="admin-card admin-guide-card">' +
        '  <div class="admin-guide-head">' +
        '    <div class="admin-guide-icon">' + adminSvg('code', 22) + '</div>' +
        '    <div>' +
        '      <h3>' + escapeHtml(t('admin.export.jsonTitle', 'Workspace JSON Files & Git Deployment Guide')) + ' (' + escapeHtml(curArea) + ')</h3>' +
        '      <p>' + escapeHtml(t('admin.export.jsonDesc', 'Inspect, copy, or download live workspace JSON files under data/, or reload clean server snapshots before committing to GitLab main.')) + '</p>' +
        '    </div>' +
        '  </div>' +

        '  <div class="admin-guide-steps">' +
        '    <div class="admin-guide-step">' +
        '      <span class="guide-step-num">01</span>' +
        '      <div><strong>' + escapeHtml(t('admin.export.jsonStep1Title', 'Inspect Workspace Files')) + '</strong><p>' + escapeHtml(t('admin.export.jsonStep1Desc', 'Select any JSON file below to verify generated structure, slug IDs, tags, and regional assignments.')) + '</p></div>' +
        '    </div>' +
        '    <div class="admin-guide-step">' +
        '      <span class="guide-step-num">02</span>' +
        '      <div><strong>' + escapeHtml(t('admin.export.jsonStep2Title', 'Download or Review Git Diff')) + '</strong><p>' + escapeHtml(t('admin.export.jsonStep2Desc', 'Download individual JSON files for manual git commit, or click the topbar Git Diff badge to inspect exact changed lines.')) + '</p></div>' +
        '    </div>' +
        '    <div class="admin-guide-step">' +
        '      <span class="guide-step-num">03</span>' +
        '      <div><strong>' + escapeHtml(t('admin.export.jsonStep3Title', 'Deploy via GitLab CI/CD')) + '</strong><p>' + escapeHtml(t('admin.export.jsonStep3Desc', 'Use Git Push & Deploy to commit modified JSONs directly to main, or copy files into data/ and push via CLI.')) + '</p></div>' +
        '    </div>' +
        '  </div>' +

        '  <div class="admin-guide-actions">' +
        '    <button type="button" class="btn btn-primary btn-sm" id="btnDownloadJson">' + adminSvg('download', 13) + ' <span>' + escapeHtml(sysFile) + '</span></button>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadCategoriesJson">' + adminSvg('download', 13) + ' <span>' + escapeHtml(catFile) + '</span></button>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadTagsJson">' + adminSvg('download', 13) + ' <span>' + escapeHtml(tagFile) + '</span></button>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadMembersJson">' + adminSvg('download', 13) + ' <span>' + escapeHtml(memFile) + '</span></button>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadMetaJson">' + adminSvg('download', 13) + ' <span>meta.json</span></button>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadIconsJson">' + adminSvg('download', 13) + ' <span>icons.json</span></button>' +
        '    <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadUserJson">' + adminSvg('download', 13) + ' <span>user.json</span></button>' +
        '    <span style="flex:1;"></span>' +
        '    <button type="button" class="btn btn-ghost btn-sm" id="btnCopyJson">' + adminSvg('copy', 13) + ' <span>' + escapeHtml(t('admin.export.copyPreviewBtn', 'Copy Preview')) + '</span></button>' +
        '    <button type="button" class="btn btn-ghost btn-sm" id="btnReloadServerJson">' + adminSvg('refresh', 13) + ' <span>' + escapeHtml(t('admin.export.reloadServerBtn', 'Reload Server JSON')) + '</span></button>' +
        '    <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger);" id="btnResetDefaults">' + adminSvg('trash', 13) + ' <span>' + escapeHtml(t('admin.export.resetBtn', 'Reset Workspace')) + '</span></button>' +
        '    <span id="exportResult" style="font-size:0.84rem; font-weight:600; align-self:center;"></span>' +
        '  </div>' +

        '  <div class="admin-json-preview-tabs">' +
        '    <span class="admin-text-sub" style="font-weight:700;">' + escapeHtml(t('admin.export.previewFileLabel', 'Preview file:')) + '</span>' +
        '    <button type="button" class="btn btn-sm btn-preview-json" data-file="systems">' + escapeHtml(sysFile) + '</button>' +
        '    <button type="button" class="btn btn-sm btn-preview-json" data-file="categories">' + escapeHtml(catFile) + '</button>' +
        '    <button type="button" class="btn btn-sm btn-preview-json" data-file="tags">' + escapeHtml(tagFile) + '</button>' +
        '    <button type="button" class="btn btn-sm btn-preview-json" data-file="members">' + escapeHtml(memFile) + '</button>' +
        '    <button type="button" class="btn btn-sm btn-preview-json" data-file="meta">meta.json</button>' +
        '    <button type="button" class="btn btn-sm btn-preview-json" data-file="icons">icons.json</button>' +
        '    <button type="button" class="btn btn-sm btn-preview-json" data-file="user">user.json</button>' +
        '  </div>' +
        '  <textarea id="adminJsonView" rows="16" class="admin-json-preview-area" readonly>' + escapeHtml(getJsonByKey('systems')) + '</textarea>' +
        '</div>';
    }

    container.innerHTML = topSwitchHtml + bodyHtml;

    container.querySelectorAll('.admin-export-mode-btn[data-mode]').forEach(function (modeBtn) {
      modeBtn.addEventListener('click', function () {
        var nextMode = this.getAttribute('data-mode');
        if (nextMode !== exportSubMode) {
          exportSubMode = nextMode;
          renderExportTab(container);
        }
      });
    });

    if (isExcelMode) {
      var btnExpTab = container.querySelector('#btnExportExcelTab');
      if (btnExpTab) {
        btnExpTab.addEventListener('click', function () {
          if (window.POUCHEN_EXCEL) {
            window.POUCHEN_EXCEL.exportToExcel(curArea, dm.getRawData());
          }
        });
      }

      var btnImpTab = container.querySelector('#btnImportExcelTab');
      var fileImpTab = container.querySelector('#excelTabFileInput');
      if (btnImpTab && fileImpTab) {
        btnImpTab.addEventListener('click', function () {
          fileImpTab.value = '';
          fileImpTab.click();
        });

        fileImpTab.addEventListener('change', function (e) {
          var file = e.target.files && e.target.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function (evt) {
            if (window.POUCHEN_EXCEL) {
              window.POUCHEN_EXCEL.importFromExcel(evt.target.result).then(function (result) {
                dm.replaceAllData(result);
                refreshAdminDiffBadge();
                alert(t('admin.export.excelImportOk', 'Successfully imported Excel data for ' + curArea + ' workspace.') +
                  '\n\n• Systems: ' + result.stats.systems +
                  '\n• Categories: ' + result.stats.categories +
                  '\n• Tags: ' + result.stats.tags +
                  '\n• Members: ' + result.stats.team +
                  '\n• Icons: ' + (result.stats.icons || 0));
                renderExportTab(container);
              }).catch(function (err) {
                alert(t('admin.export.excelImportFail', 'Excel Import Failed:') + ' ' + err.message);
              });
            }
          };
          reader.readAsArrayBuffer(file);
        });
      }

      var btnCopyCli = container.querySelector('#btnCopyExcelCli');
      if (btnCopyCli) {
        btnCopyCli.addEventListener('click', function () {
          var cmd = 'python scripts/excel_sync.py export ALL && python scripts/excel_sync.py import ALL';
          if (navigator.clipboard) {
            navigator.clipboard.writeText(cmd).then(function () {
              if (window.showToast) window.showToast(t('admin.export.cliCopiedToast', 'Copied Python CLI commands.'));
            });
          }
        });
      }
      return;
    }

    function setPreview(key) {
      activePreview = key;
      var ta = container.querySelector('#adminJsonView');
      if (ta) ta.value = getJsonByKey(key);
      container.querySelectorAll('.btn-preview-json').forEach(function (b) {
        b.classList.toggle('btn-primary', b.getAttribute('data-file') === key);
      });
    }
    setPreview('systems');

    container.querySelectorAll('.btn-preview-json').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setPreview(this.getAttribute('data-file'));
      });
    });

    container.querySelector('#btnDownloadJson').addEventListener('click', function () {
      triggerDownload(sysFile, dm.exportJson());
    });
    container.querySelector('#btnDownloadCategoriesJson').addEventListener('click', function () {
      triggerDownload(catFile, dm.exportCategoriesJson());
    });
    container.querySelector('#btnDownloadTagsJson').addEventListener('click', function () {
      triggerDownload(tagFile, dm.exportTagsJson());
    });
    container.querySelector('#btnDownloadMembersJson').addEventListener('click', function () {
      triggerDownload(memFile, dm.exportMembersJson());
    });
    container.querySelector('#btnDownloadMetaJson').addEventListener('click', function () {
      triggerDownload('meta.json', dm.exportMetaJson());
    });
    container.querySelector('#btnDownloadIconsJson').addEventListener('click', function () {
      triggerDownload('icons.json', dm.exportIconsManifestJson ? dm.exportIconsManifestJson() : '{"icons":[]}');
    });
    container.querySelector('#btnDownloadUserJson').addEventListener('click', function () {
      triggerDownload('user.json', dm.exportUsersJson ? dm.exportUsersJson() : '{"users":[]}');
    });

    container.querySelector('#btnCopyJson').addEventListener('click', function () {
      var res = document.getElementById('exportResult');
      navigator.clipboard.writeText(getJsonByKey(activePreview)).then(function () {
        res.textContent = t('admin.export.copiedLabel', 'Copied!') + ' (' + activePreview + '.json)';
        res.style.color = 'var(--success)';
        setTimeout(function () { res.textContent = ''; }, 3000);
      });
    });

    container.querySelector('#btnReloadServerJson').addEventListener('click', function () {
      confirmAndDiscardChanges();
    });

    container.querySelector('#btnResetDefaults').addEventListener('click', function () {
      if (confirm(t('admin.export.confirmReset', 'Clear ALL systems, categories, tags, and members in this workspace?'))) {
        dm.resetToDefaults().then(function () {
          refreshAdminDiffBadge();
          renderStandalone();
        });
      }
    });
  }

  window.addEventListener('pouchen:datachange', refreshAdminDiffBadge);
  window.addEventListener('pouchen:iconschange', refreshAdminDiffBadge);
  window.addEventListener('pouchen:userschange', refreshAdminDiffBadge);

  /* ==========================================================================
     GLOBAL SHORTCUT LISTENER & INITIALIZATION
     ========================================================================== */

  window.addEventListener('pouchen:localechange', function () {
    if (window.location.hash === '#/admin' || window.location.hash.indexOf('#/admin') === 0) {
      renderStandalone();
    }
  });

  function init() {
    window.addEventListener('keydown', function (e) {
      // Shortcut: Ctrl + Alt + L
      if (e.ctrlKey && e.altKey && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        if (isAuthenticated()) {
          window.location.hash = '#/admin';
          renderStandalone();
        } else {
          openLoginModal();
        }
      }
    });

    // Header/Footer version click trigger
    function bindVersionClick(id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', function () {
          if (isAuthenticated()) {
            window.location.hash = '#/admin';
            renderStandalone();
          } else {
            openLoginModal();
          }
        });
      }
    }
    bindVersionClick('headerAdminBtn');
    bindVersionClick('aboutVersionBadge');

    // Check if on #/admin hash
    if (window.location.hash === '#/admin') {
      renderStandalone();
    }
  }

  window.POUCHEN_ADMIN = {
    init: init,
    open: function () {
      if (isAuthenticated()) {
        window.location.hash = '#/admin';
        renderStandalone();
      } else {
        openLoginModal();
      }
    },
    renderStandalone: renderStandalone
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
