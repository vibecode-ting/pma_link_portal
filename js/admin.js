/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Admin Panel & Dynamic Management Controller (Standalone Fullscreen & Modal)
 * Shortcut: Ctrl + Alt + L
 * Route: #/admin
 * Auth: admin / 1@admin
 */

(function () {
  'use strict';

  var AUTH_KEY = 'pouchen.admin_auth';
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

  function setAuthenticated(val) {
    try {
      if (val) {
        sessionStorage.setItem(AUTH_KEY, 'true');
      } else {
        sessionStorage.removeItem(AUTH_KEY);
      }
    } catch (e) {}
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
      '    <button type="button" class="admin-close-btn" id="closeLoginModal" aria-label="Close">✕</button>' +
      '  </div>' +
      '  <form id="adminLoginForm" class="form admin-form">' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.login.username', 'Username')) + '</span>' +
      '      <input type="text" id="adminUser" autocomplete="username" required value="admin">' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">' + escapeHtml(t('admin.login.password', 'Password')) + '</span>' +
      '      <input type="password" id="adminPass" autocomplete="current-password" required placeholder="Enter admin password">' +
      '    </label>' +
      '    <div class="field-err" id="loginErr" style="display:none;"></div>' +
      '    <div class="form-footer" style="margin-top:16px;">' +
      '      <button type="submit" class="btn btn-primary" style="width:100%;">' + escapeHtml(t('admin.login.submitBtn', 'Sign In to Admin Hub')) + '</button>' +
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

      if (u === 'admin' && p === '1@admin') {
        setAuthenticated(true);
        closeLoginModal();
        window.location.hash = '#/admin';
        renderStandalone();
      } else {
        errEl.textContent = t('admin.login.invalidCreds', 'Invalid username or password.');
        errEl.style.display = 'block';
      }
    });

    loginModal = overlay;
  }

  function openLoginModal() {
    createLoginModal();
    var errEl = document.getElementById('loginErr');
    if (errEl) errEl.style.display = 'none';
    var passEl = document.getElementById('adminPass');
    if (passEl) passEl.value = '';
    loginModal.hidden = false;
    setTimeout(function () {
      if (passEl) passEl.focus();
    }, 100);
  }

  function closeLoginModal() {
    if (loginModal) loginModal.hidden = true;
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
        '  <p style="color:var(--text-muted); font-size:0.88rem; line-height:1.5; margin-bottom:24px;">' + escapeHtml(t('admin.login.requiredDesc', 'Please authenticate with your administrator credentials to access the system administration portal.')) + '</p>' +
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

    var curArea = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
    var curLang = window.POUCHEN_I18N ? window.POUCHEN_I18N.getLocale() : 'en';

    var areaInfo = {
      'MM': { flag: 'assets/flags/mm.svg', name: 'Myanmar (MM)', sub: 'PMA · MM Workspace' },
      'TW': { flag: 'assets/flags/tw.svg', name: 'Taiwan (TW)', sub: 'Pouchen Taiwan · TW Workspace' },
      'VN': { flag: 'assets/flags/vn.svg', name: 'Vietnam (VN)', sub: 'Pouchen Vietnam · VN Workspace' }
    }[curArea] || { flag: 'assets/flags/mm.svg', name: 'Myanmar (MM)', sub: 'MM Workspace' };

    var tabMeta = {
      'systems': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.systems', 'Systems') },
      'team': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.team', 'Team Members') },
      'categories': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.categories', 'Categories') },
      'tags': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.tags', 'Tags') },
      'icons': { group: t('admin.nav.workspace', 'WORKSPACE'), title: t('admin.nav.icons', 'Icons') },
      'gitlab': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.gitlab', 'Git Push & Deploy') },
      'export': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.export', 'Sync & Export JSON') },
      'webhook': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.meta', 'Meta & Version') },
      'meta': { group: t('admin.nav.operations', 'OPERATIONS'), title: t('admin.nav.meta', 'Meta & Version') }
    };
    var activeMeta = tabMeta[currentTab] || { group: 'Workspace', title: 'Systems' };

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
      '      <!-- Operations Group -->' +
      '      <div class="admin-nav-section">' +
      '        <div class="admin-nav-heading">' + escapeHtml(t('admin.nav.operations', 'OPERATIONS')) + '</div>' +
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
      '          <span class="admin-nav-label">' + escapeHtml(t('admin.nav.meta', 'Meta & Version')) + '</span>' +
      '        </button>' +
      '      </div>' +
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
      '            <button type="button" class="admin-dropdown-item" data-area="MM">' +
      '              <img src="assets/flags/mm.svg" style="width:16px;height:12px;border-radius:2px;"> <span>Myanmar (MM)</span>' +
      '            </button>' +
      '            <button type="button" class="admin-dropdown-item" data-area="TW">' +
      '              <img src="assets/flags/tw.svg" style="width:16px;height:12px;border-radius:2px;"> <span>Taiwan (TW)</span>' +
      '            </button>' +
      '            <button type="button" class="admin-dropdown-item" data-area="VN">' +
      '              <img src="assets/flags/vn.svg" style="width:16px;height:12px;border-radius:2px;"> <span>Vietnam (VN)</span>' +
      '            </button>' +
      '          </div>' +
      '        </div>' +
      '' +
      '        <!-- Subtle Live Session Status Pill -->' +
      '        <div class="admin-status-pill" title="Live Admin Session">' +
      '          <span class="admin-status-dot"></span>' +
      '          <span>' + escapeHtml(t('admin.topbar.liveSession', 'Live Session')) + '</span>' +
      '        </div>' +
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
      '            <div class="admin-dropdown-divider"></div>' +
      '            <button type="button" class="admin-dropdown-item" id="btnAdminDownloadJson">' +
      '              ' + adminSvg('box', 14) + ' <span>' + escapeHtml(t('admin.topbar.downloadJson', 'Download JSON Files')) + '</span>' +
      '            </button>' +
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
      '      </div>' +
      '    </header>' +
      '' +
      '    <!-- Content Canvas -->' +
      '    <main class="admin-canvas">' +
      '      <div id="standaloneTabContent" class="admin-tab-pane"></div>' +
      '    </main>' +
      '  </div>' +
      '</div>';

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
      areaMenu.querySelectorAll('.admin-dropdown-item').forEach(function (opt) {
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
              alert('✓ Successfully imported Excel data for ' + a + ' workspace:\n\n' +
                    '• Systems: ' + result.stats.systems + '\n' +
                    '• Categories: ' + result.stats.categories + '\n' +
                    '• Tags: ' + result.stats.tags + '\n' +
                    '• Members: ' + result.stats.team + '\n\n' +
                    'The data is now live in browser storage. Click "Push & Sync to GitLab" to deploy to GitLab Pages.');
              renderStandalone();
            }).catch(function (err) {
              alert('✕ Excel Import Failed: ' + err.message);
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

    // Quick GitLab Push CTA
    var quickSyncBtn = wrap.querySelector('#btnQuickGitSync');
    if (quickSyncBtn) {
      quickSyncBtn.addEventListener('click', function () {
        currentTab = 'gitlab';
        updateSidebarActive();
        renderAdminTab('gitlab', document.getElementById('standaloneTabContent'));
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
        currentTab = this.getAttribute('data-tab');
        updateSidebarActive();
        renderAdminTab(currentTab, document.getElementById('standaloneTabContent'));
      });
    });

    renderAdminTab(currentTab, document.getElementById('standaloneTabContent'));
  }

  function renderAdminTab(tab, container) {
    if (!container) return;
    if (tab === 'systems') renderSystemsTab(container);
    else if (tab === 'team') renderTeamTab(container);
    else if (tab === 'gitlab') renderGitLabTab(container);
    else if (tab === 'categories') renderCategoriesTab(container);
    else if (tab === 'tags') renderTagsTab(container);
    else if (tab === 'icons') renderIconsTab(container);
    else if (tab === 'webhook' || tab === 'meta') renderWebhookTab(container);
    else if (tab === 'export') renderExportTab(container);
  }

  /* ==========================================================================
     TAB 1: SYSTEMS MANAGEMENT
     ========================================================================== */

  function renderSystemsTab(container) {
    var systems = window.POUCHEN_SYSTEMS || [];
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
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddNewSystem">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.systems.addBtn', 'Add System')) + '</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-outline-danger admin-h9" id="btnDeleteAllSystems" title="Delete All Systems">' +
      '        ' + adminSvg('trash', 14) + ' <span>' + escapeHtml(t('admin.systems.deleteAllBtn', 'Delete All')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead>' +
      '        <tr>' +
      '          <th style="width:48px; text-align:center;">Icon</th>' +
      '          <th style="width:130px;">ID</th>' +
      '          <th>System Name &amp; URL</th>' +
      '          <th style="width:120px;">Category</th>' +
      '          <th style="width:90px;">Status</th>' +
      '          <th>Tags</th>' +
      '          <th class="col-actions" style="width:115px;">Actions</th>' +
      '        </tr>' +
      '      </thead>' +
      '      <tbody id="adminSystemsTbody">';

    systems.forEach(function (sys) {
      var nameEn = (sys.name && sys.name.en) ? sys.name.en : sys.id;
      var iconDisplay = '';
      if (sys.icon && (sys.icon.indexOf('/') !== -1 || sys.icon.indexOf('.') !== -1)) {
        var resolvedSysIcon = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.resolveIconSrc)
          ? window.POUCHEN_DATA_MANAGER.resolveIconSrc(sys.icon)
          : sys.icon;
        iconDisplay = '<img src="' + escapeHtml(resolvedSysIcon) + '" style="width:26px; height:26px; border-radius:4px; object-fit:contain;" alt="icon">';
      } else {
        iconDisplay = '<span class="card-category">' + escapeHtml(sys.icon || 'icon') + '</span>';
      }

      html += '<tr data-id="' + sys.id + '">' +
        '  <td style="text-align:center;">' + iconDisplay + '</td>' +
        '  <td><span class="admin-mono-badge">' + escapeHtml(sys.id) + '</span>' +
        (sys.crossRegion ? '<br><span class="badge badge-cross-region" style="font-size:0.65rem;margin-top:2px;">🌐 Cross-Region</span>' : '') +
        (sys.hideFromAll ? '<br><span style="color:#f97316;font-size:0.7rem;font-weight:600;">[Hidden in ALL]</span>' : '') + '</td>' +
        '  <td><strong>' + escapeHtml(nameEn) + '</strong><br><span class="admin-text-sub">' + escapeHtml(sys.url) + '</span></td>' +
        '  <td><span class="card-category">' + escapeHtml(sys.category) + '</span></td>' +
        '  <td><span class="badge badge-' + (sys.status || 'active') + '">' + escapeHtml(sys.status || 'active') + '</span></td>' +
        '  <td><small>' + escapeHtml((sys.tags || []).join(', ')) + '</small></td>' +
        '  <td class="col-actions">' +
        '    <button type="button" class="admin-action-btn btn-edit-sys" data-id="' + sys.id + '" title="Edit system">' + adminSvg('edit', 14) + '</button>' +
        '    <button type="button" class="admin-action-btn btn-clone-sys" data-id="' + sys.id + '" title="Clone this system">' + adminSvg('copy', 14) + '</button>' +
        '    <button type="button" class="admin-action-btn admin-action-danger btn-del-sys" data-id="' + sys.id + '" title="Delete system">' + adminSvg('trash', 14) + '</button>' +
        '  </td>' +
        '</tr>';
    });

    html += '    </tbody>' +
      '  </table>' +
      '</div>' +
      '</div>' +
      '<div id="systemFormModal" class="admin-submodal" hidden></div>';

    container.innerHTML = html;

    container.querySelector('#btnAddNewSystem').addEventListener('click', function () {
      openSystemForm(null);
    });

    container.querySelector('#btnDeleteAllSystems').addEventListener('click', function () {
      var sysCount = (window.POUCHEN_SYSTEMS || []).length;
      if (sysCount === 0) { alert('No systems to delete.'); return; }
      if (confirm('Delete ALL ' + sysCount + ' systems? This cannot be undone.')) {
        var allSys = (window.POUCHEN_SYSTEMS || []).slice();
        allSys.forEach(function (s) { window.POUCHEN_DATA_MANAGER.deleteSystem(s.id); });
        renderSystemsTab(container);
      }
    });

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

    var html =
      '<div class="admin-submodal-content">' +
      '  <div class="admin-modal-header">' +
      '    <h3>' + (isEdit ? 'Edit System: ' + sys.id : 'Add New System') + '</h3>' +
      '    <button type="button" class="admin-close-btn" id="closeSysForm">✕</button>' +
      '  </div>' +
      '  <form id="sysEditForm" class="form admin-form">' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">System Slug ID (unique)</span>' +
      '        <input type="text" id="sysId" required value="' + (sys ? escapeHtml(sys.id) : '') + '" placeholder="e.g. spc-dashboard">' +
      '      </label>' +
      '      <label class="field">' +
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
      '        <input type="text" id="sysIcon" list="sysIconList" value="' + (sys ? escapeHtml(sys.icon || '') : 'assets/icons/mes.png') + '" placeholder="e.g. mes.png or assets/icons/mes.png">' +
      '        <datalist id="sysIconList">' +
      ((window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.getIcons) ? window.POUCHEN_DATA_MANAGER.getIcons() : []).map(function (ic) {
        return '<option value="' + escapeHtml(ic.path) + '">' + escapeHtml(ic.name) + '</option>';
      }).join('') +
      '</datalist>' +
      '        <span class="field-hint">Type or select filename from <code>assets/icons/</code> (manage files in ICONS tab)</span>' +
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
        var regionGroups = {
          'MM': { label: '🇲🇲 Myanmar (MM) IT Team', members: [] },
          'TW': { label: '🇹🇼 Taiwan (TW) IT Team', members: [] },
          'VN': { label: '🇻🇳 Vietnam (VN) IT Team', members: [] },
          'OTHER': { label: '🌐 Other Region IT Team', members: [] }
        };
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
      var normUrl = url.toLowerCase().replace(/\/+$/, '');
      var existingSystems = window.POUCHEN_SYSTEMS || [];
      var dupId = existingSystems.find(function (s) { return s.id === id && (!isEdit || s.id !== oldId); });
      if (dupId) { alert('Duplicate System Slug ID "' + id + '". Please use a unique Slug ID.'); return; }
      var dupUrl = existingSystems.find(function (s) {
        var sUrl = (s.url || '').trim().toLowerCase().replace(/\/+$/, '');
        return sUrl && sUrl === normUrl && (!isEdit || s.id !== oldId);
      });
      if (dupUrl) { alert('Duplicate System URL "' + url + '" already exists on system "' + dupUrl.id + '".'); return; }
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

      var newRecord = {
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
    var team = window.POUCHEN_TEAM || [];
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
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddNewMember">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.team.addBtn', 'Add Team Member')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead>' +
      '        <tr>' +
      '          <th style="width:48px; text-align:center;">Avatar</th>' +
      '          <th style="width:120px;">Nickname</th>' +
      '          <th>Full Name &amp; ID</th>' +
      '          <th>Contacts</th>' +
      '          <th>Languages</th>' +
      '          <th>Main Systems</th>' +
      '          <th>Backup Support</th>' +
      '          <th class="col-actions" style="width:100px;">Actions</th>' +
      '        </tr>' +
      '      </thead>' +
      '      <tbody id="adminTeamTbody">';

    team.forEach(function (m) {
      var color = m.color || '#0b6bcb';
      var avatarImg = m.avatar
        ? '<img src="' + escapeHtml(m.avatar) + '" style="width:32px; height:32px; border-radius:50%; border:2px solid ' + color + '; object-fit:contain;" alt="avatar">'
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
        '  <td style="text-align:center;">' + avatarImg + '</td>' +
        '  <td><strong style="color:' + color + ';">' + escapeHtml(m.nickname || m.name) + '</strong></td>' +
        '  <td><strong>' + escapeHtml(cleanName) + '</strong><br><span class="admin-mono-badge">' + escapeHtml(m.id) + '</span></td>' +
        '  <td>' +
        '    <div style="display:flex; flex-direction:column; gap:2px; font-size:0.78rem;">' +
        '      <span style="display:inline-flex; align-items:center; gap:5px; color:var(--text);">' + adminSvg('mail', 12) + ' ' + escapeHtml(m.email || '—') + '</span>' +
        (m.teams ? '      <span style="display:inline-flex; align-items:center; gap:5px; color:#6366f1;">' + adminSvg('message-square', 12) + ' Teams: ' + escapeHtml(m.teams) + '</span>' : '') +
        '      <span style="display:inline-flex; align-items:center; gap:5px; color:var(--text-muted);">' + adminSvg('phone', 12) + ' ' + escapeHtml(m.mobile || '—') + (m.extension ? ' (ext ' + escapeHtml(m.extension) + ')' : '') + '</span>' +
        '    </div>' +
        '  </td>' +
        '  <td><span class="admin-record-count" style="font-size:0.72rem;">' + escapeHtml(flags || '—') + '</span></td>' +
        '  <td><span class="badge badge-active">' + (m.mainSystems ? m.mainSystems.length : 0) + '</span> <small style="display:block; max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escapeHtml(mainSysNames) + '">' + escapeHtml(mainSysNames) + '</small></td>' +
        '  <td><span class="badge badge-beta">' + (m.backupSystems ? m.backupSystems.length : 0) + '</span> <small style="display:block; max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escapeHtml(backupSysNames) + '">' + escapeHtml(backupSysNames) + '</small></td>' +
        '  <td class="col-actions">' +
        '    <button type="button" class="admin-action-btn btn-edit-member" data-id="' + escapeHtml(m.id) + '" title="Edit member">' + adminSvg('edit', 14) + '</button>' +
        '    <button type="button" class="admin-action-btn admin-action-danger btn-del-member" data-id="' + escapeHtml(m.id) + '" title="Delete member">' + adminSvg('trash', 14) + '</button>' +
        '  </td>' +
        '</tr>';
    });

    html += '    </tbody>' +
      '  </table>' +
      '</div>' +
      '</div>' +
      '<div id="memberFormModal" class="admin-submodal" hidden></div>';

    container.innerHTML = html;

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
        var id = this.getAttribute('data-id');
        if (confirm('Are you sure you want to delete member "' + id + '"?')) {
          window.POUCHEN_DATA_MANAGER.deleteMember(id);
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

    var html =
      '<div class="admin-submodal-content" style="max-width:760px;">' +
      '  <div class="admin-modal-header">' +
      '    <h3>' + (isEdit ? 'Edit Member: ' + escapeHtml(member.nickname || member.id) : 'Add New Team Member') + '</h3>' +
      '    <button type="button" class="admin-close-btn" id="closeMemberForm">✕</button>' +
      '  </div>' +
      '  <form id="memberEditForm" class="form admin-form">' +
      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Nickname (Display Callout)</span>' +
      '        <input type="text" id="memNickname" required value="' + (member ? escapeHtml(member.nickname || '') : '') + '" placeholder="e.g. Ting, Henry, DD">' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Member ID / Slug (unique)</span>' +
      '        <input type="text" id="memId" required ' + (isEdit ? 'readonly' : '') + ' value="' + (member ? escapeHtml(member.id || '') : '') + '" placeholder="e.g. tinghah, harrylihhz, sawdayechan">' +
      '      </label>' +
      '    </div>' +

      '    <div class="form-row">' +
      '      <label class="field">' +
      '        <span class="field-label">Full Name (Only Full Name)</span>' +
      '        <input type="text" id="memName" required value="' + escapeHtml(currentCleanName) + '" placeholder="e.g. Htet Aung Hlaing">' +
      '        <span class="field-hint">Note: <code>(id)</code> is taken automatically from Member ID</span>' +
      '      </label>' +
      '      <label class="field">' +
      '        <span class="field-label">Email Address (Company Email)</span>' +
      '        <input type="email" id="memEmail" required value="' + (member ? escapeHtml(member.email || '') : '') + '" placeholder="e.g. ting.hah@pouchen.com.mm">' +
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
      '        <label class="admin-chk-label"><input type="checkbox" name="memLangChk" value="EN" ' + (currentLangs.indexOf('EN') !== -1 ? 'checked' : '') + '> 🇬🇧 English (EN)</label>' +
      '        <label class="admin-chk-label"><input type="checkbox" name="memLangChk" value="MM" ' + (currentLangs.indexOf('MM') !== -1 ? 'checked' : '') + '> 🇲🇲 Burmese (MM)</label>' +
      '        <label class="admin-chk-label"><input type="checkbox" name="memLangChk" value="TW" ' + (currentLangs.indexOf('TW') !== -1 ? 'checked' : '') + '> 🇹🇼 Traditional Chinese (TW)</label>' +
      '      </div>' +
      '    </div>' +

      '    <fieldset class="admin-fieldset" style="margin-top:12px;">' +
      '      <legend>👑 Main Systems Assigned (One per line or select from catalog)</legend>' +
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
      '      <legend>👥 Backup Support Systems (One per line or select from catalog)</legend>' +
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

      var newRecord = {
        id: id,
        nickname: nickname,
        name: name,
        email: email,
        teams: teams || '',
        mobile: mobile,
        extension: extension,
        plant: plant,
        color: color,
        avatar: avatar || 'assets/icons/avatar.svg',
        languages: langs,
        role: member && member.role ? member.role : { en: 'Systems & Support Specialist', my: 'စနစ်နှင့် ပံ့ပိုးကူညီမှု အထူးပြု', 'zh-TW': '系統與技術支援專員' },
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

  function renderCategoriesTab(container) {
    var categories = window.POUCHEN_CATEGORIES || [];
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
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddCat">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.categories.addBtn', 'Add Category')) + '</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-outline-danger admin-h9" id="btnDeleteAllCats" title="Delete All Categories">' +
      '        ' + adminSvg('trash', 14) + ' <span>' + escapeHtml(t('admin.systems.deleteAllBtn', 'Delete All')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead><tr><th style="width:180px;">ID</th><th>Label &amp; Translation Key</th><th class="col-actions" style="width:140px;">Actions</th></tr></thead>' +
      '      <tbody id="adminCatsTbody">';

    categories.forEach(function (c) {
      var labelEn = (c.label && c.label.en) || c.id.toUpperCase();
      html += '<tr data-id="' + escapeHtml(c.id) + '">' +
        '  <td><span class="admin-mono-badge">' + escapeHtml(c.id) + '</span></td>' +
        '  <td><strong>' + escapeHtml(labelEn) + '</strong> <span class="admin-text-sub">(' + escapeHtml(c.key || '') + ')</span></td>' +
        '  <td class="col-actions">' +
        (c.id === 'all'
          ? '<span class="admin-lock-badge">' + adminSvg('lock', 12) + ' <span>' + escapeHtml(t('admin.categories.systemDefault', 'System Default')) + '</span></span>'
          : '<button type="button" class="admin-action-btn btn-edit-cat" data-id="' + c.id + '" title="Edit category">' + adminSvg('edit', 14) + '</button>' +
            '<button type="button" class="admin-action-btn admin-action-danger btn-del-cat" data-id="' + c.id + '" title="Delete category">' + adminSvg('trash', 14) + '</button>') +
        '  </td>' +
        '</tr>';
    });

    html += '</tbody></table></div></div>';
    container.innerHTML = html;

    container.querySelector('#btnAddCat').addEventListener('click', function () {
      var id = prompt('Enter new Category ID (lowercase, e.g. logistics):');
      if (id) {
        id = id.toLowerCase().replace(/[^a-z0-9_-]/g, '');
        var label = prompt('Enter English Name / Label for this category:', id.toUpperCase());
        window.POUCHEN_DATA_MANAGER.addCategory({
          id: id,
          key: 'category.' + id,
          label: { en: label || id.toUpperCase(), my: label || id.toUpperCase(), 'zh-TW': label || id.toUpperCase(), vi: label || id.toUpperCase() }
        });
        renderCategoriesTab(container);
      }
    });

    container.querySelector('#btnDeleteAllCats').addEventListener('click', function () {
      if (confirm('Delete ALL categories (except system "all")? This cannot be undone.')) {
        var cats = (window.POUCHEN_CATEGORIES || []).filter(function (c) { return c.id !== 'all'; });
        cats.forEach(function (c) { window.POUCHEN_DATA_MANAGER.deleteCategory(c.id); });
        renderCategoriesTab(container);
      }
    });

    container.querySelectorAll('.btn-edit-cat').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var cat = categories.find(function (c) { return c.id === id; });
        if (!cat) return;
        var currentLabel = (cat.label && cat.label.en) || cat.id.toUpperCase();
        var newLabel = prompt('Edit Category English Name:', currentLabel);
        if (newLabel === null) return;
        var newId = prompt('Edit Category ID (lowercase, no spaces):', cat.id);
        if (newId === null) return;
        newId = (newId || cat.id).toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (!newId) return;

        window.POUCHEN_DATA_MANAGER.updateCategory(id, {
          id: newId,
          key: 'category.' + newId,
          label: { en: newLabel || newId.toUpperCase(), my: newLabel || newId.toUpperCase(), 'zh-TW': newLabel || newId.toUpperCase(), vi: newLabel || newId.toUpperCase() }
        });
        renderCategoriesTab(container);
      });
    });

    container.querySelectorAll('.btn-del-cat').forEach(function (btn) {
      btn.addEventListener('click', function () {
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
    var tags = window.POUCHEN_TAGS || [];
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
      '      <button type="button" class="btn btn-primary admin-h9" id="btnAddTag">' +
      '        ' + adminSvg('plus', 14) + ' <span>' + escapeHtml(t('admin.tags.addBtn', 'Add Tag')) + '</span>' +
      '      </button>' +
      '      <button type="button" class="btn btn-outline-danger admin-h9" id="btnDeleteAllTags" title="Delete All Tags">' +
      '        ' + adminSvg('trash', 14) + ' <span>' + escapeHtml(t('admin.systems.deleteAllBtn', 'Delete All')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="admin-table-container">' +
      '    <table class="admin-table">' +
      '      <thead><tr><th style="width:180px;">ID</th><th>Label &amp; Translation Key</th><th class="col-actions" style="width:140px;">Actions</th></tr></thead>' +
      '      <tbody id="adminTagsTbody">';

    tags.forEach(function (tag) {
      var labelEn = (tag.label && tag.label.en) || tag.id.toUpperCase();
      html += '<tr data-id="' + escapeHtml(tag.id) + '">' +
        '  <td><span class="admin-mono-badge">' + escapeHtml(tag.id) + '</span></td>' +
        '  <td><strong>' + escapeHtml(labelEn) + '</strong> <span class="admin-text-sub">(' + escapeHtml(tag.key || '') + ')</span></td>' +
        '  <td class="col-actions">' +
        '    <button type="button" class="admin-action-btn btn-edit-tag" data-id="' + tag.id + '" title="Edit tag">' + adminSvg('edit', 14) + '</button>' +
        '    <button type="button" class="admin-action-btn admin-action-danger btn-del-tag" data-id="' + tag.id + '" title="Delete tag">' + adminSvg('trash', 14) + '</button>' +
        '  </td>' +
        '</tr>';
    });

    html += '</tbody></table></div></div>';
    container.innerHTML = html;

    container.querySelector('#btnAddTag').addEventListener('click', function () {
      var id = prompt('Enter new Tag ID (lowercase, e.g. sap):');
      if (id) {
        id = id.toLowerCase().replace(/[^a-z0-9_-]/g, '');
        var label = prompt('Enter English Name / Label for this tag:', id.toUpperCase());
        window.POUCHEN_DATA_MANAGER.addTag({
          id: id,
          key: 'tag.' + id,
          label: { en: label || id.toUpperCase(), my: label || id.toUpperCase(), 'zh-TW': label || id.toUpperCase(), vi: label || id.toUpperCase() }
        });
        renderTagsTab(container);
      }
    });

    container.querySelector('#btnDeleteAllTags').addEventListener('click', function () {
      if (confirm('Delete ALL tags? This cannot be undone.')) {
        var tagsList = (window.POUCHEN_TAGS || []).slice();
        tagsList.forEach(function (t) { window.POUCHEN_DATA_MANAGER.deleteTag(t.id); });
        renderTagsTab(container);
      }
    });

    container.querySelectorAll('.btn-edit-tag').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var tag = tags.find(function (t) { return t.id === id; });
        if (!tag) return;
        var currentLabel = (tag.label && tag.label.en) || tag.id.toUpperCase();
        var newLabel = prompt('Edit Tag English Name:', currentLabel);
        if (newLabel === null) return;
        var newId = prompt('Edit Tag ID (lowercase, no spaces):', tag.id);
        if (newId === null) return;
        newId = (newId || tag.id).toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (!newId) return;

        window.POUCHEN_DATA_MANAGER.updateTag(id, {
          id: newId,
          key: 'tag.' + newId,
          label: { en: newLabel || newId.toUpperCase(), my: newLabel || newId.toUpperCase(), 'zh-TW': newLabel || newId.toUpperCase(), vi: newLabel || newId.toUpperCase() }
        });
        renderTagsTab(container);
      });
    });

    container.querySelectorAll('.btn-del-tag').forEach(function (btn) {
      btn.addEventListener('click', function () {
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

  function renderIconsTab(container) {
    var dm = window.POUCHEN_DATA_MANAGER;
    var icons = (dm && dm.getIcons) ? dm.getIcons() : [];
    var pending = (dm && dm.getPendingIconChanges) ? dm.getPendingIconChanges() : { uploads: [], deletes: [], hasChanges: false };
    var allSystems = window.POUCHEN_SYSTEMS || [];

    var badgeEl = document.getElementById('badgeCountIcons');
    if (badgeEl) badgeEl.textContent = String(icons.length);

    var pendingNotice = '';
    if (pending.hasChanges) {
      pendingNotice =
        '<div class="admin-icons-pending-banner">' +
        '  <span>Pending GitLab sync: <strong>' + pending.uploads.length + ' upload(s)</strong>, <strong>' + pending.deletes.length + ' delete(s)</strong></span>' +
        '  <button type="button" class="btn btn-primary btn-sm" id="btnIconsGoGitSync">' + adminSvg('zap', 13) + ' <span>Push &amp; Deploy to main</span></button>' +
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
        var usedCount = allSystems.filter(function (s) {
          return s.icon === ic.path || s.icon === ic.name;
        }).length;
        var statusTag = ic.status === 'new'
          ? '<span class="admin-icon-status is-new">New (Pending Push)</span>'
          : (ic.status === 'updated' ? '<span class="admin-icon-status is-updated">Updated (Pending Push)</span>' : '<span class="admin-icon-status is-synced">Repo</span>');

        html +=
          '<div class="admin-icon-card" data-name="' + escapeHtml(ic.name.toLowerCase()) + '">' +
          '  <div class="admin-icon-thumb-box">' +
          '    <img src="' + escapeHtml(ic.previewSrc) + '" alt="' + escapeHtml(ic.name) + '" class="admin-icon-thumb-img" loading="lazy">' +
          '  </div>' +
          '  <div class="admin-icon-meta">' +
          '    <div class="admin-icon-filename" title="' + escapeHtml(ic.name) + '">' + escapeHtml(ic.name) + '</div>' +
          '    <div class="admin-icon-path" title="' + escapeHtml(ic.path) + '">' + escapeHtml(ic.path) + '</div>' +
          '    <div class="admin-icon-foot">' +
          '      <span class="admin-icon-usage">' + (usedCount > 0 ? ('Used: ' + usedCount) : 'Unused') + '</span>' +
          '      ' + statusTag +
          '    </div>' +
          '  </div>' +
          '  <div class="admin-icon-actions">' +
          '    <button type="button" class="admin-action-btn btn-copy-icon-path" data-path="' + escapeHtml(ic.path) + '" title="Copy path: ' + escapeHtml(ic.path) + '">' + adminSvg('copy', 14) + '</button>' +
          '    <button type="button" class="admin-action-btn admin-action-danger btn-del-icon" data-name="' + escapeHtml(ic.name) + '" data-used="' + usedCount + '" title="Delete icon file">' + adminSvg('trash', 14) + '</button>' +
          '  </div>' +
          '</div>';
      });
    }

    html +=
      '  </div>' +
      '</div>';

    container.innerHTML = html;

    var btnGoGit = container.querySelector('#btnIconsGoGitSync');
    if (btnGoGit) {
      btnGoGit.addEventListener('click', function () {
        var quickSync = document.getElementById('btnQuickGitSync');
        if (quickSync) quickSync.click();
      });
    }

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
          if (window.showToast) window.showToast('Added ' + files.length + ' icon(s). Push & Sync to deploy to GitLab.');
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
        var name = this.getAttribute('data-name');
        var used = parseInt(this.getAttribute('data-used') || '0', 10);
        var msg = 'Delete icon "' + name + '" from assets/icons/?';
        if (used > 0) msg += '\n\nWarning: ' + used + ' system(s) currently reference this icon.';
        if (confirm(msg)) {
          dm.deleteIconFile(name);
          renderIconsTab(container);
        }
      });
    });
  }

  function renderGitLabTab(container) {
    var gitCfg = window.POUCHEN_DATA_MANAGER.getGitLabConfig();
    var webhookUrl = window.POUCHEN_WEBHOOK_URL || (window.POUCHEN_CONFIG ? window.POUCHEN_CONFIG.teamsWebhookUrl : '');

    var html =
      '<div class="admin-card" style="padding:24px;">' +
      '  <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">' + adminSvg('rocket', 20) + ' <h3 style="margin:0; font-size:1.15rem; font-weight:700;">Git Push &amp; GitLab Workflow Auto-Deployment</h3></div>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin:8px 0 16px;">' +
      '    Sync your live systems and team assignments directly into branch <code>main</code> on internal GitLab ' +
      '    (<code>' + escapeHtml(gitCfg.url) + '/' + escapeHtml(gitCfg.projectId) + '</code>). ' +
      '    Every push to <code>main</code> automatically triggers the GitLab CI/CD workflow (<code>.gitlab-ci.yml</code>) ' +
      '    to build and redeploy the site to GitLab Pages.' +
      '  </p>' +

      '  <div class="form-row">' +
      '    <label class="field">' +
      '      <span class="field-label">GitLab Instance URL</span>' +
      '      <input type="text" id="gitUrl" value="' + escapeHtml(gitCfg.url) + '" placeholder="https://pcggit.pouchen.com">' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">GitLab Project ID / Path</span>' +
      '      <input type="text" id="gitProjectId" value="' + escapeHtml(gitCfg.projectId) + '" placeholder="pmait/link_portal">' +
      '    </label>' +
      '  </div>' +

      '  <div class="form-row" style="margin-top:12px;">' +
      '    <label class="field">' +
      '      <span class="field-label">GitLab Personal Access Token / Trigger Token</span>' +
      '      <input type="password" id="gitToken" value="' + escapeHtml(gitCfg.token || '') + '" placeholder="glpat-xxxxxxxxxxxxxxxxxxxx">' +
      '      <span class="field-hint">Token with <code>api</code> or <code>write_repository</code> scope. Stored locally in browser.</span>' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">Target Git Branch</span>' +
      '      <input type="text" id="gitBranch" value="' + escapeHtml(gitCfg.branch || 'main') + '">' +
      '      <span class="field-hint">Pushes directly trigger GitLab Pages build stage</span>' +
      '    </label>' +
      '  </div>' +

      '  <div style="display:flex; gap:10px; margin-top:20px; flex-wrap:wrap; align-items:center;">' +
      '    <button type="button" class="btn btn-primary btn-gitlab-cta admin-h9" id="btnPushToGitLab">' + adminSvg('zap', 14) + ' <span>Push &amp; Trigger Auto-Redeploy</span></button>' +
      '    <button type="button" class="btn btn-secondary admin-h9" id="btnSaveGitSettings">' + adminSvg('save', 14) + ' <span>Save Git Settings</span></button>' +
      '    <button type="button" class="btn btn-secondary admin-h9" id="btnTriggerWebhookSync">' + adminSvg('message-square', 14) + ' <span>Sync to Teams</span></button>' +
      '    <button type="button" class="btn btn-secondary admin-h9" id="btnDownloadAllJson">' + adminSvg('download', 14) + ' <span>Download JSON</span></button>' +
      '    <button type="button" class="btn btn-secondary admin-h9" id="btnCopyGitCli">' + adminSvg('clipboard', 14) + ' <span>Copy Git CLI</span></button>' +
      '  </div>' +

      '  <div class="sync-status-terminal" id="gitlabSyncLog">' +
      '--- GitLab CI/CD Auto-Deploy Console ready ---\n' +
      'Target Repository : ' + escapeHtml(gitCfg.url) + '/' + escapeHtml(gitCfg.projectId) + '.git\n' +
      'Target Branch     : ' + escapeHtml(gitCfg.branch || 'main') + '\n' +
      'Click [⚡ Push &amp; Trigger Auto-Redeploy] to commit ALL data/*.json files and trigger redeployment.' +
      '  </div>' +
      '</div>';

    container.innerHTML = html;

    function appendLog(msg) {
      var logEl = document.getElementById('gitlabSyncLog');
      if (logEl) {
        var time = new Date().toLocaleTimeString();
        logEl.textContent += '\n[' + time + '] ' + msg;
        logEl.scrollTop = logEl.scrollHeight;
      }
    }

    container.querySelector('#btnSaveGitSettings').addEventListener('click', function () {
      var cfg = {
        url: document.getElementById('gitUrl').value.trim() || 'https://pcggit.pouchen.com',
        projectId: document.getElementById('gitProjectId').value.trim() || 'pmait/link_portal',
        token: document.getElementById('gitToken').value.trim(),
        branch: document.getElementById('gitBranch').value.trim() || 'main'
      };
      window.POUCHEN_DATA_MANAGER.setGitLabConfig(cfg);
      appendLog('✓ GitLab configuration saved successfully in browser storage.');
    });

    container.querySelector('#btnPushToGitLab').addEventListener('click', function () {
      var cfg = {
        url: document.getElementById('gitUrl').value.trim() || 'https://pcggit.pouchen.com',
        projectId: document.getElementById('gitProjectId').value.trim() || 'pmait/link_portal',
        token: document.getElementById('gitToken').value.trim(),
        branch: document.getElementById('gitBranch').value.trim() || 'main'
      };
      window.POUCHEN_DATA_MANAGER.setGitLabConfig(cfg);

      appendLog('Starting synchronization to GitLab...');
      var curArea = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
      var areaPaths = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getAreaFilePaths(curArea) : { systems: 'data/mmsystems.json', members: 'data/mmmembers.json', categories: 'data/mmcategories.json', tags: 'data/mmtags.json' };
      appendLog('1/4 Preparing ' + curArea + ' workspace data files (' + (window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0) + ' systems, ' + (window.POUCHEN_TEAM ? window.POUCHEN_TEAM.length : 0) + ' members)...');

      var systemsJson = window.POUCHEN_DATA_MANAGER.exportJson();
      var membersJson = window.POUCHEN_DATA_MANAGER.exportMembersJson();
      var categoriesJson = window.POUCHEN_DATA_MANAGER.exportCategoriesJson();
      var tagsJson = window.POUCHEN_DATA_MANAGER.exportTagsJson();
      var metaJson = window.POUCHEN_DATA_MANAGER.exportMetaJson();
      var pendingIcons = (window.POUCHEN_DATA_MANAGER.getPendingIconChanges)
        ? window.POUCHEN_DATA_MANAGER.getPendingIconChanges()
        : { uploads: [], deletes: [], hasChanges: false, manifestJson: '' };

      if (pendingIcons.hasChanges) {
        appendLog('  • Including ' + pendingIcons.uploads.length + ' icon upload(s) and ' + pendingIcons.deletes.length + ' icon deletion(s) in assets/icons/...');
      }

      // Trigger Webhook alert as well
      if (webhookUrl) {
        appendLog('2/4 Notifying Power Automate & Teams channel...');
        postWebhook(webhookUrl, {
          title: '🚀 System Catalog & IT Team Auto-Sync',
          type: 'git_sync',
          system: 'Internal System Gallery',
          contact: 'Admin Portal',
          message: 'Updated system catalog, categories, tags, meta, icons, and IT team assignments exported and deployed to GitLab Pages.',
          timestamp: new Date().toISOString(),
          facts: [
            { name: 'Target Branch', value: cfg.branch },
            { name: 'Systems Count', value: String(window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0) },
            { name: 'Team Members Count', value: String(window.POUCHEN_TEAM ? window.POUCHEN_TEAM.length : 0) },
            { name: 'Icons Synced', value: String(pendingIcons.uploads.length + ' added/updated, ' + pendingIcons.deletes.length + ' deleted') },
            { name: 'GitLab Repo', value: cfg.url + '/' + cfg.projectId }
          ]
        }).then(function (res) {
          appendLog('✓ Webhook notification delivered (' + res.mode + ').');
        }).catch(function (e) {
          appendLog('⚠ Webhook notice warning: ' + e.message);
        });
      }

      if (!cfg.token) {
        appendLog('⚠ Notice: GitLab Access Token not provided in settings.');
        appendLog('ℹ To push directly via browser, enter your Personal Access Token above.');
        appendLog('ℹ Alternatively, run the following command in terminal:');
        appendLog('  git add data/ assets/icons/ && git commit -m "chore: sync all data & icons" && git push origin ' + cfg.branch);
        return;
      }

      appendLog('3/4 Committing data/*.json' + (pendingIcons.hasChanges ? ' & assets/icons/*' : '') + ' to GitLab API: ' + cfg.url + '/api/v4/projects/' + encodeURIComponent(cfg.projectId) + '/repository/commits');

      var commitUrl = cfg.url.replace(/\/+$/, '') + '/api/v4/projects/' + encodeURIComponent(cfg.projectId) + '/repository/commits';
      var commitActions = [
        {
          action: 'update',
          file_path: areaPaths.systems,
          content: systemsJson
        },
        {
          action: 'update',
          file_path: areaPaths.members,
          content: membersJson
        },
        {
          action: 'update',
          file_path: areaPaths.categories,
          content: categoriesJson
        },
        {
          action: 'update',
          file_path: areaPaths.tags,
          content: tagsJson
        },
        {
          action: 'update',
          file_path: 'data/meta.json',
          content: metaJson
        }
      ];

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

      var commitPayload = {
        branch: cfg.branch,
        commit_message: 'chore(catalog): auto-update ' + curArea + ' area catalog, team, and icons from Admin Hub',
        actions: commitActions
      };

      fetch(commitUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'PRIVATE-TOKEN': cfg.token
        },
        body: JSON.stringify(commitPayload)
      })
        .then(function (r) {
          if (r.ok || r.status === 201 || r.status === 200) {
            if (window.POUCHEN_DATA_MANAGER.markPushed) window.POUCHEN_DATA_MANAGER.markPushed();
            if (pendingIcons.hasChanges && window.POUCHEN_DATA_MANAGER.clearPendingIconChanges) {
              window.POUCHEN_DATA_MANAGER.clearPendingIconChanges();
              var iconBadge = document.getElementById('badgeCountIcons');
              if (iconBadge) iconBadge.textContent = String(window.POUCHEN_DATA_MANAGER.getIcons().length);
            }
            return r.json().then(function (res) {
              appendLog('✓ SUCCESS! Commit ' + (res.short_id || res.id || 'ok') + ' pushed to branch ' + cfg.branch + '.');
              appendLog('🚀 GitLab CI/CD Pipeline has started! Your portal will automatically redeploy in 1-2 minutes.');
            });
          } else {
            return r.text().then(function (t) {
              appendLog('⚠ GitLab API returned HTTP ' + r.status + ': ' + t);
              appendLog('ℹ If CORS is blocked or token lacks write permission, please run the CLI push command.');
            });
          }
        })
        .catch(function (err) {
          appendLog('✕ Network error: ' + err.message);
          appendLog('ℹ You can push manually using Git CLI: git add data/ assets/icons/ && git commit -m "sync" && git push origin ' + cfg.branch);
        });
    });

    container.querySelector('#btnTriggerWebhookSync').addEventListener('click', function () {
      if (!webhookUrl) {
        alert('Please configure the webhook URL first in the Webhook tab.');
        return;
      }
      appendLog('Dispatching sync alert to Microsoft Teams channel...');
      postWebhook(webhookUrl, {
        title: '🔄 Live Catalog & Team Sync Notice',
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
        appendLog('✓ Sync alert delivered (' + res.mode + (res.status ? ', HTTP ' + res.status : '') + ')');
      }).catch(function (err) {
        appendLog('✕ Webhook failed: ' + err.message);
      });
    });

    container.querySelector('#btnDownloadAllJson').addEventListener('click', function () {
      var files = [
        { name: 'systems.json',    content: window.POUCHEN_DATA_MANAGER.exportJson() },
        { name: 'members.json',    content: window.POUCHEN_DATA_MANAGER.exportMembersJson() },
        { name: 'categories.json', content: window.POUCHEN_DATA_MANAGER.exportCategoriesJson() },
        { name: 'tags.json',       content: window.POUCHEN_DATA_MANAGER.exportTagsJson() },
        { name: 'meta.json',       content: window.POUCHEN_DATA_MANAGER.exportMetaJson() }
      ];
      files.forEach(function (f, i) {
        setTimeout(function () {
          var blob = new Blob([f.content], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url; a.download = f.name;
          document.body.appendChild(a); a.click();
          document.body.removeChild(a); URL.revokeObjectURL(url);
        }, i * 350);
      });
      appendLog('✓ Triggered download for all 5 data/*.json files.');
    });

    container.querySelector('#btnCopyGitCli').addEventListener('click', function () {
      var cmd = 'git add data/ && git commit -m "chore(catalog): update all data files" && git push origin main';
      navigator.clipboard.writeText(cmd).then(function () {
        appendLog('✓ Copied to clipboard: ' + cmd);
      });
    });
  }

  /* ==========================================================================
     TAB 4: WEBHOOK, ALERTS & META SETTINGS (data/meta.json)
     ========================================================================== */

  function renderWebhookTab(container) {
    var dm = window.POUCHEN_DATA_MANAGER;
    var raw = dm.getRawData();
    var curVer = raw.version || '1.1.0';
    var curUpdatedAt = raw.updatedAt || new Date().toISOString();

    container.innerHTML =
      '<div class="admin-card" style="padding:24px;">' +
      '  <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">' + adminSvg('settings', 20) + ' <h3 style="margin:0; font-size:1.15rem; font-weight:700;">System Version &amp; Metadata (<code>data/meta.json</code>)</h3></div>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:16px;">' +
      '    Manage app version and auto-sync timestamp stored in <code>data/meta.json</code>. Webhooks &amp; fallback contact email are configured in <code>config.js</code> / GitLab CI variables.' +
      '  </p>' +
      '  <div class="form-row">' +
      '    <label class="field">' +
      '      <span class="field-label">System Version</span>' +
      '      <input type="text" id="metaVersionInput" value="' + escapeHtml(curVer) + '" placeholder="1.1.0">' +
      '      <span class="field-hint">Displayed in top header badge (<code>v' + escapeHtml(curVer) + '</code>)</span>' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">Last Modified Timestamp (<code>updatedAt</code> — Auto-filled)</span>' +
      '      <input type="text" id="metaUpdatedAtDisplay" value="' + escapeHtml(curUpdatedAt) + '" readonly style="background:var(--surface-alt); font-family:var(--font-mono); font-size:0.85rem;">' +
      '    </label>' +
      '  </div>' +
      '  <div style="display:flex; gap:12px; margin-top:16px; align-items:center; flex-wrap:wrap;">' +
      '    <button type="button" class="btn btn-primary admin-h9" id="btnSaveMeta">' + adminSvg('save', 14) + ' <span>Save Meta Settings</span></button>' +
      '    <span id="metaSaveResult" style="font-size:0.9rem; font-weight:600;"></span>' +
      '  </div>' +
      '  <h4 style="margin:18px 0 8px; font-size:0.88rem; color:var(--text-muted);">Live <code>data/meta.json</code> Preview</h4>' +
      '  <pre id="metaJsonPreview" style="background:var(--surface-alt); border:1px solid var(--border); border-radius:8px; padding:12px; font-size:0.82rem; overflow:auto; max-height:180px;"></pre>' +
      '</div>';

    function refreshMetaPreview() {
      var pre = container.querySelector('#metaJsonPreview');
      var tsInput = container.querySelector('#metaUpdatedAtDisplay');
      var d = dm.getRawData();
      if (tsInput) tsInput.value = d.updatedAt || '';
      if (pre) pre.textContent = dm.exportMetaJson();
    }
    refreshMetaPreview();

    container.querySelector('#btnSaveMeta').addEventListener('click', function () {
      var ver = container.querySelector('#metaVersionInput').value.trim() || '1.1.0';
      dm.updateMeta({ version: ver });
      refreshMetaPreview();
      var res = container.querySelector('#metaSaveResult');
      res.textContent = '✓ Saved! Version: v' + ver + ' · updatedAt: ' + dm.getRawData().updatedAt;
      res.style.color = 'var(--success)';
      setTimeout(function () { res.textContent = ''; }, 4000);
    });
    return;
    var dm = window.POUCHEN_DATA_MANAGER;
    var raw = dm.getRawData();
    var currentUrl = window.POUCHEN_WEBHOOK_URL || (window.POUCHEN_CONFIG ? window.POUCHEN_CONFIG.teamsWebhookUrl : '') || raw.webhookUrl || '';
    var curVer = raw.version || '1.1.0';
    var curEmail = raw.contactEmail || '';
    var curUpdatedAt = raw.updatedAt || new Date().toISOString();

    var html =
      '<div class="admin-sync-card" style="margin-bottom:18px;">' +
      '  <h3>⚡ Power Automate &amp; Microsoft Teams Webhook Settings</h3>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:16px;">' +
      '    Submissions from the Feedback and Proposal forms are delivered directly via HTTP POST to this endpoint. ' +
      '    Uses standard JSON POST first with automatic <code>no-cors</code> fallback across GitLab Pages origins.' +
      '  </p>' +
      '  <label class="field">' +
      '    <span class="field-label">Active Webhook URL</span>' +
      '    <textarea id="adminWebhookInput" rows="3" style="font-family:var(--font-mono); font-size:0.85rem;">' + escapeHtml(currentUrl) + '</textarea>' +
      '  </label>' +
      '  <div style="display:flex; gap:12px; margin-top:16px; align-items:center; flex-wrap:wrap;">' +
      '    <button type="button" class="btn btn-primary" id="btnSaveWebhook">Save Webhook</button>' +
      '    <button type="button" class="btn btn-ghost" id="btnTestWebhook">Send Test Alert</button>' +
      '    <span id="webhookTestResult" style="font-size:0.9rem; font-weight:600;"></span>' +
      '  </div>' +
      '  <p style="color:var(--text-muted); font-size:0.8rem; margin-top:10px;">' +
      '    If GitLab Pages still reports <code>NetworkError</code> even in <code>no-cors</code> mode: check browser Console (F12) for CSP / proxy / tracking-protection blocks on external <code>api.powerplatform.com</code> requests, or verify corporate network access from the browser.' +
      '  </p>' +
      '</div>' +

      '<div class="admin-card" style="padding:24px;">' +
      '  <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">' + adminSvg('settings', 20) + ' <h3 style="margin:0; font-size:1.15rem; font-weight:700;">System Version &amp; Metadata (<code>data/meta.json</code>)</h3></div>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:16px;">' +
      '    Update system version and contact info stored in <code>data/meta.json</code>. <strong>updatedAt</strong> is automatically filled with the current timestamp whenever data is modified.' +
      '  </p>' +
      '  <div class="form-row">' +
      '    <label class="field">' +
      '      <span class="field-label">System Version</span>' +
      '      <input type="text" id="metaVersionInput" value="' + escapeHtml(curVer) + '" placeholder="1.1.0">' +
      '      <span class="field-hint">Displayed in top header badge (<code>v' + escapeHtml(curVer) + '</code>)</span>' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">Contact Email</span>' +
      '      <input type="email" id="metaEmailInput" value="' + escapeHtml(curEmail) + '" placeholder="mpc.erp@pouchen.com.mm">' +
      '    </label>' +
      '  </div>' +
      '  <div class="form-row" style="margin-top:12px;">' +
      '    <label class="field" style="grid-column:1 / -1;">' +
      '      <span class="field-label">Last Modified Timestamp (<code>updatedAt</code> — Auto-filled)</span>' +
      '      <input type="text" id="metaUpdatedAtDisplay" value="' + escapeHtml(curUpdatedAt) + '" readonly style="background:var(--surface-alt); font-family:var(--font-mono); font-size:0.85rem;">' +
      '    </label>' +
      '  </div>' +
      '  <div style="display:flex; gap:12px; margin-top:16px; align-items:center; flex-wrap:wrap;">' +
      '    <button type="button" class="btn btn-primary admin-h9" id="btnSaveMeta">' + adminSvg('save', 14) + ' <span>Save Meta Settings</span></button>' +
      '    <span id="metaSaveResult" style="font-size:0.9rem; font-weight:600;"></span>' +
      '  </div>' +
      '  <h4 style="margin:18px 0 8px; font-size:0.88rem; color:var(--text-muted);">Live <code>data/meta.json</code> Preview</h4>' +
      '  <pre id="metaJsonPreview" style="background:var(--surface-alt); border:1px solid var(--border); border-radius:8px; padding:12px; font-size:0.82rem; overflow:auto; max-height:180px;"></pre>' +
      '</div>';

    container.innerHTML = html;

    function refreshMetaPreview() {
      var pre = container.querySelector('#metaJsonPreview');
      var tsInput = container.querySelector('#metaUpdatedAtDisplay');
      var d = dm.getRawData();
      if (tsInput) tsInput.value = d.updatedAt || '';
      if (pre) pre.textContent = dm.exportMetaJson();
    }
    refreshMetaPreview();

    container.querySelector('#btnSaveWebhook').addEventListener('click', function () {
      var val = document.getElementById('adminWebhookInput').value.trim();
      dm.setWebhookUrl(val);
      refreshMetaPreview();
      var res = document.getElementById('webhookTestResult');
      res.textContent = '✓ Saved successfully!';
      res.style.color = 'var(--success)';
      setTimeout(function () { res.textContent = ''; }, 3000);
    });

    container.querySelector('#btnTestWebhook').addEventListener('click', function () {
      var val = document.getElementById('adminWebhookInput').value.trim();
      var res = document.getElementById('webhookTestResult');
      if (!val) {
        alert('Please enter a webhook URL first.');
        return;
      }

      res.textContent = 'Testing webhook…';
      res.style.color = 'var(--accent)';

      var payload = {
        title: '🧪 Test Notification from Pouchen Admin Hub',
        type: 'test',
        system: 'Admin System Gallery Test',
        contact: 'Admin Portal',
        message: 'This is a test notification confirming your Power Automate / Teams Webhook integration is working properly.',
        timestamp: new Date().toISOString(),
        pageUrl: window.location.href,
        facts: [
          { name: 'Environment', value: 'System Gallery Admin' },
          { name: 'Status', value: 'Connected & Verified' }
        ]
      };

      postWebhook(val, payload)
        .then(function (info) {
          res.textContent = '✓ Webhook delivered (' + info.mode + (info.status ? ', HTTP ' + info.status : ' — request sent') + ')';
          res.style.color = 'var(--success)';
        })
        .catch(function (err) {
          res.textContent = '✕ Delivery failed: ' + err.message;
          res.style.color = 'var(--danger)';
        });
    });

    container.querySelector('#btnSaveMeta').addEventListener('click', function () {
      var ver = container.querySelector('#metaVersionInput').value.trim() || '1.1.0';
      var email = container.querySelector('#metaEmailInput').value.trim();
      var wh = container.querySelector('#adminWebhookInput').value.trim();

      dm.updateMeta({ version: ver, contactEmail: email, webhookUrl: wh });
      refreshMetaPreview();

      var res = container.querySelector('#metaSaveResult');
      res.textContent = '✓ Saved! Version: v' + ver + ' · updatedAt: ' + dm.getRawData().updatedAt;
      res.style.color = 'var(--success)';
      setTimeout(function () { res.textContent = ''; }, 4000);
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

    var html =
      '<div class="admin-card" style="padding:24px; margin-bottom:24px;">' +
      '  <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">' +
      '    <div>' +
      '      <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">' + adminSvg('file-spreadsheet', 20) + ' <h3 style="margin:0; font-size:1.15rem; font-weight:700;">Excel (.xlsx) Two-Way Spreadsheet Management</h3></div>' +
      '      <p style="color:var(--text-muted); font-size:0.9rem; margin:0;">' +
      '        Manage all Systems, Categories, Tags, and IT Team Members in Microsoft Excel. Export the template, modify rows, and import back to reflect changes instantly.' +
      '      </p>' +
      '    </div>' +
      '    <span class="admin-auth-badge" style="background:#0284c7; color:#fff;">Workspace: <strong>' + curArea + '</strong></span>' +
      '  </div>' +
      '  <div style="display:flex; gap:12px; margin-top:14px; flex-wrap:wrap;">' +
      '    <button type="button" class="btn btn-primary" id="btnExportExcelTab" style="background:#0284c7; border-color:#0284c7;">📤 Export ' + curArea + ' Excel Template (.xlsx)</button>' +
      '    <button type="button" class="btn btn-primary" id="btnImportExcelTab" style="background:#059669; border-color:#059669;">📥 Import Excel (.xlsx) to Replace Workspace</button>' +
      '    <input type="file" id="excelTabFileInput" accept=".xlsx" style="display:none;">' +
      '  </div>' +
      '  <div style="margin-top:14px; font-size:0.84rem; color:var(--text-muted); line-height:1.6; background:var(--surface); padding:10px 14px; border-radius:var(--radius-sm); border:1px dashed var(--border);">' +
      '    <strong>💡 Excel Management Guide:</strong><br>' +
      '    1. Click <strong>Export ' + curArea + ' Excel Template</strong> to download all 4 sheets (<code>Systems</code>, <code>Categories</code>, <code>Tags</code>, <code>Members</code>).<br>' +
      '    2. Edit, add, or delete entries directly in Microsoft Excel or Google Sheets.<br>' +
      '    3. Click <strong>Import Excel</strong> to replace the current workspace in browser storage.<br>' +
      '    4. Review your updates across the Admin tabs and Gallery, then click <strong>Push &amp; Sync to GitLab</strong> to deploy.' +
      '  </div>' +
      '</div>' +

      '<div class="admin-sync-card">' +
      '  <h3>📦 Export &amp; Git Deployment Sync (' + curArea + ' Area: <code>' + sysFile + '</code>, <code>' + catFile + '</code>, <code>' + tagFile + '</code>, <code>' + memFile + '</code>, <code>meta.json</code>)</h3>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:16px;">' +
      '    Download or inspect any of the JSON files in <code>data/</code> for the active <strong>' + curArea + '</strong> workspace, or reload fresh data directly from the deployed server.' +
      '  </p>' +
      '  <div style="display:flex; gap:10px; margin-bottom:14px; flex-wrap:wrap;">' +
      '    <button type="button" class="btn btn-primary" id="btnDownloadJson">Download ' + sysFile + '</button>' +
      '    <button type="button" class="btn btn-primary" id="btnDownloadCategoriesJson" style="background:#0284c7; border-color:#0284c7;">Download ' + catFile + '</button>' +
      '    <button type="button" class="btn btn-primary" id="btnDownloadTagsJson" style="background:#0369a1; border-color:#0369a1;">Download ' + tagFile + '</button>' +
      '    <button type="button" class="btn btn-primary" id="btnDownloadMembersJson" style="background:#047857; border-color:#047857;">Download ' + memFile + '</button>' +
      '    <button type="button" class="btn btn-primary" id="btnDownloadMetaJson" style="background:#6d28d9; border-color:#6d28d9;">Download meta.json</button>' +
      '    <button type="button" class="btn btn-ghost" id="btnCopyJson">📋 Copy Current Preview</button>' +
      '    <button type="button" class="btn btn-ghost" id="btnReloadServerJson" title="Discard unsaved local browser edits and reload live data/*.json from server">🔄 Reload Server JSON</button>' +
      '    <button type="button" class="btn btn-ghost" style="color:var(--danger);" id="btnResetDefaults">🗑 Clear All (Reset)</button>' +
      '    <span id="exportResult" style="font-size:0.9rem; font-weight:600; align-self:center;"></span>' +
      '  </div>' +
      '  <div style="display:flex; gap:8px; margin-bottom:10px; flex-wrap:wrap; align-items:center;">' +
      '    <span style="font-size:0.84rem; font-weight:600; color:var(--text-muted);">Preview file:</span>' +
      '    <button type="button" class="btn btn-sm btn-preview-json" data-file="systems">' + sysFile + '</button>' +
      '    <button type="button" class="btn btn-sm btn-preview-json" data-file="categories">' + catFile + '</button>' +
      '    <button type="button" class="btn btn-sm btn-preview-json" data-file="tags">' + tagFile + '</button>' +
      '    <button type="button" class="btn btn-sm btn-preview-json" data-file="members">' + memFile + '</button>' +
      '    <button type="button" class="btn btn-sm btn-preview-json" data-file="meta">meta.json</button>' +
      '  </div>' +
      '  <textarea id="adminJsonView" rows="18" style="font-family:var(--font-mono); font-size:0.82rem; width:100%; min-height:360px;" readonly>' + escapeHtml(getJsonByKey('systems')) + '</textarea>' +
      '</div>';

    container.innerHTML = html;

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
              alert('✓ Successfully imported Excel data for ' + curArea + ' workspace:\n\n' +
                    '• Systems: ' + result.stats.systems + '\n' +
                    '• Categories: ' + result.stats.categories + '\n' +
                    '• Tags: ' + result.stats.tags + '\n' +
                    '• Members: ' + result.stats.team + '\n\n' +
                    'The workspace has been updated in browser storage. Click "Push & Sync to GitLab" to deploy.');
              renderExportTab(container);
            }).catch(function (err) {
              alert('✕ Excel Import Failed: ' + err.message);
            });
          }
        };
        reader.readAsArrayBuffer(file);
      });
    }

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

    container.querySelector('#btnCopyJson').addEventListener('click', function () {
      var res = document.getElementById('exportResult');
      navigator.clipboard.writeText(getJsonByKey(activePreview)).then(function () {
        res.textContent = '✓ Copied ' + activePreview + '.json!';
        res.style.color = 'var(--success)';
        setTimeout(function () { res.textContent = ''; }, 3000);
      });
    });

    container.querySelector('#btnReloadServerJson').addEventListener('click', function () {
      if (confirm('Discard local browser edits and reload live data/*.json files from the server?')) {
        dm.reloadFromServer().then(function () {
          renderStandalone();
        });
      }
    });

    container.querySelector('#btnResetDefaults').addEventListener('click', function () {
      if (confirm('Clear ALL systems, categories, tags, and members?')) {
        dm.resetToDefaults().then(function () {
          renderStandalone();
        });
      }
    });
  }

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
    bindVersionClick('aboutVersionBadge');
    bindVersionClick('footerVersion');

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
