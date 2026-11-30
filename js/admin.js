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

  /* ==========================================================================
     LOGIN MODAL
     ========================================================================== */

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
      '    <h2>🔒 Admin Authentication</h2>' +
      '    <button type="button" class="admin-close-btn" id="closeLoginModal" aria-label="Close">✕</button>' +
      '  </div>' +
      '  <form id="adminLoginForm" class="form admin-form">' +
      '    <label class="field">' +
      '      <span class="field-label">Username</span>' +
      '      <input type="text" id="adminUser" autocomplete="username" required value="admin">' +
      '    </label>' +
      '    <label class="field">' +
      '      <span class="field-label">Password</span>' +
      '      <input type="password" id="adminPass" autocomplete="current-password" required placeholder="Enter admin password">' +
      '    </label>' +
      '    <div class="field-err" id="loginErr" style="display:none;"></div>' +
      '    <div class="form-footer" style="margin-top:16px;">' +
      '      <button type="submit" class="btn btn-primary" style="width:100%;">Sign In to Admin Hub</button>' +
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
        errEl.textContent = 'Invalid username or password.';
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
        '<div class="admin-login-prompt panel" style="max-width:440px; margin: 40px auto; text-align:center;">' +
        '  <h2>🔒 Admin Portal Required</h2>' +
        '  <p style="color:var(--text-muted); margin: 12px 0 20px;">Please authenticate with your administrator credentials to access the full-screen portal.</p>' +
        '  <button type="button" class="btn btn-primary" id="btnPromptLogin">Sign In (Ctrl+Alt+L)</button>' +
        '</div>';
      var promptBtn = wrap.querySelector('#btnPromptLogin');
      if (promptBtn) promptBtn.addEventListener('click', openLoginModal);
      return;
    }

    var teamCount = (window.POUCHEN_TEAM ? window.POUCHEN_TEAM.length : 0);
    var sysCount = (window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0);

    var curArea = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
    var html =
      '<div class="admin-fullscreen-shell">' +
      '  <div class="admin-fullscreen-header">' +
      '    <div class="admin-header-title">' +
      '      <h2>⚙️ Full-Screen System Administration Portal</h2>' +
      '      <span class="admin-auth-badge">Live Admin Session</span>' +
      '    </div>' +
      '    <div class="admin-header-actions">' +
      '      <div class="admin-area-selector">' +
      '        <span class="admin-area-lbl">Workspace:</span>' +
      '        <select id="adminAreaSelect" class="admin-area-select-box">' +
      '          <option value="MM" ' + (curArea === 'MM' ? 'selected' : '') + '>🇲🇲 Myanmar (MM)</option>' +
      '          <option value="TW" ' + (curArea === 'TW' ? 'selected' : '') + '>🇹🇼 Taiwan (TW)</option>' +
      '          <option value="VN" ' + (curArea === 'VN' ? 'selected' : '') + '>🇻🇳 Vietnam (VN)</option>' +
      '        </select>' +
      '      </div>' +
      '      <button type="button" class="btn btn-secondary" id="btnAdminExportExcel" title="Export current workspace data to Excel (.xlsx)">📤 Export Excel</button>' +
      '      <button type="button" class="btn btn-secondary" id="btnAdminImportExcel" title="Import Excel (.xlsx) file to update current workspace">📥 Import Excel</button>' +
      '      <input type="file" id="adminExcelFileInput" accept=".xlsx" style="display:none;">' +
      '      <button type="button" class="btn btn-primary" id="btnQuickGitSync" style="background:#16a34a; border-color:#16a34a;">⚡ Push &amp; Sync to GitLab</button>' +
      '      <a href="#/gallery" class="btn btn-ghost">← Back to Gallery</a>' +
      '      <button type="button" class="btn btn-ghost" id="standaloneLogoutBtn">Logout</button>' +
      '    </div>' +
      '  </div>' +

      '  <div class="admin-tabs-bar">' +
      '    <button type="button" class="admin-tab ' + (currentTab === 'systems' ? 'active' : '') + '" data-tab="systems">Systems (' + sysCount + ')</button>' +
      '    <button type="button" class="admin-tab ' + (currentTab === 'team' ? 'active' : '') + '" data-tab="team">👥 Team Members (' + teamCount + ')</button>' +
      '    <button type="button" class="admin-tab ' + (currentTab === 'gitlab' ? 'active' : '') + '" data-tab="gitlab">🚀 Git Push &amp; Auto-Deploy</button>' +
      '    <button type="button" class="admin-tab ' + (currentTab === 'categories' ? 'active' : '') + '" data-tab="categories">Categories (' + ((window.POUCHEN_CATEGORIES||[]).filter(function(c){return c.id!=='all';}).length) + ')</button>' +
      '    <button type="button" class="admin-tab ' + (currentTab === 'tags' ? 'active' : '') + '" data-tab="tags">Tags (' + (window.POUCHEN_TAGS||[]).length + ')</button>' +
      '    <button type="button" class="admin-tab ' + (currentTab === 'webhook' ? 'active' : '') + '" data-tab="webhook">Meta &amp; Version</button>' +
      '    <button type="button" class="admin-tab ' + (currentTab === 'export' ? 'active' : '') + '" data-tab="export">Sync &amp; Export JSON</button>' +
      '  </div>' +

      '  <div class="admin-tab-content" id="standaloneTabContent">' +
      '  </div>' +
      '</div>';

    wrap.innerHTML = html;

    var areaSelect = wrap.querySelector('#adminAreaSelect');
    if (areaSelect) {
      areaSelect.addEventListener('change', function () {
        var targetArea = this.value;
        if (window.POUCHEN_DATA_MANAGER) {
          window.POUCHEN_DATA_MANAGER.switchArea(targetArea).then(function () {
            renderStandalone();
          });
        }
      });
    }

    var btnExportXls = wrap.querySelector('#btnAdminExportExcel');
    if (btnExportXls) {
      btnExportXls.addEventListener('click', function () {
        var a = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
        var data = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getRawData() : {};
        if (window.POUCHEN_EXCEL) {
          window.POUCHEN_EXCEL.exportToExcel(a, data);
        }
      });
    }

    var btnImportXls = wrap.querySelector('#btnAdminImportExcel');
    var fileInputXls = wrap.querySelector('#adminExcelFileInput');
    if (btnImportXls && fileInputXls) {
      btnImportXls.addEventListener('click', function () {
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
                    'The data is now live in browser storage. Click "⚡ Push & Sync to GitLab" to deploy to GitLab Pages.');
              renderStandalone();
            }).catch(function (err) {
              alert('✕ Excel Import Failed: ' + err.message);
            });
          }
        };
        reader.readAsArrayBuffer(file);
      });
    }

    var quickSyncBtn = wrap.querySelector('#btnQuickGitSync');
    if (quickSyncBtn) {
      quickSyncBtn.addEventListener('click', function () {
        currentTab = 'gitlab';
        wrap.querySelectorAll('.admin-tab').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-tab') === 'gitlab');
        });
        renderAdminTab('gitlab', document.getElementById('standaloneTabContent'));
      });
    }

    wrap.querySelector('#standaloneLogoutBtn').addEventListener('click', function () {
      setAuthenticated(false);
      renderStandalone();
    });

    wrap.querySelectorAll('.admin-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        wrap.querySelectorAll('.admin-tab').forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        currentTab = this.getAttribute('data-tab');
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
    else if (tab === 'webhook' || tab === 'meta') renderWebhookTab(container);
    else if (tab === 'export') renderExportTab(container);
  }

  /* ==========================================================================
     TAB 1: SYSTEMS MANAGEMENT
     ========================================================================== */

  function renderSystemsTab(container) {
    var systems = window.POUCHEN_SYSTEMS || [];
    var html =
      '<div class="admin-toolbar">' +
      '  <button type="button" class="btn btn-primary" id="btnAddNewSystem">+ Add New System</button>' +
      '  <button type="button" class="btn btn-ghost" id="btnDeleteAllSystems" style="color:var(--danger); border-color:var(--danger); margin-left:8px;">🗑 Delete All Systems</button>' +
      '  <input type="text" id="adminSysFilter" class="admin-filter-input" placeholder="Search systems…" style="margin-left:auto;">' +
      '</div>' +
      '<div class="admin-table-wrap">' +
      '  <table class="admin-table">' +
      '    <thead>' +
      '      <tr>' +
      '        <th style="width:50px;">Icon</th>' +
      '        <th>ID</th>' +
      '        <th>System Name (EN)</th>' +
      '        <th>Category</th>' +
      '        <th>Status</th>' +
      '        <th>Tags</th>' +
      '        <th>Actions</th>' +
      '      </tr>' +
      '    </thead>' +
      '    <tbody id="adminSystemsTbody">';

    systems.forEach(function (sys) {
      var nameEn = (sys.name && sys.name.en) ? sys.name.en : sys.id;
      var iconDisplay = '';
      if (sys.icon && (sys.icon.indexOf('/') !== -1 || sys.icon.indexOf('.') !== -1)) {
        iconDisplay = '<img src="' + escapeHtml(sys.icon) + '" style="width:28px; height:28px; border-radius:4px; object-fit:contain;" alt="icon">';
      } else {
        iconDisplay = '<span class="card-category">' + escapeHtml(sys.icon || 'icon') + '</span>';
      }

      html += '<tr data-id="' + sys.id + '">' +
        '  <td style="text-align:center;">' + iconDisplay + '</td>' +
        '  <td><code>' + escapeHtml(sys.id) + '</code>' + (sys.hideFromAll ? '<br><small style="color:#ea580c;font-weight:700;">[Hidden in ALL]</small>' : '') + '</td>' +
        '  <td><strong>' + escapeHtml(nameEn) + '</strong><br><small style="opacity:0.7;">' + escapeHtml(sys.url) + '</small></td>' +
        '  <td><span class="card-category">' + escapeHtml(sys.category) + '</span></td>' +
        '  <td><span class="badge badge-' + (sys.status || 'active') + '">' + escapeHtml(sys.status || 'active') + '</span></td>' +
        '  <td><small>' + escapeHtml((sys.tags || []).join(', ')) + '</small></td>' +
        '  <td class="admin-actions-cell">' +
        '    <button type="button" class="btn-sm btn-edit-sys" data-id="' + sys.id + '">Edit</button>' +
        '    <button type="button" class="btn-sm btn-secondary btn-clone-sys" data-id="' + sys.id + '" title="Clone this system">Clone</button>' +
        '    <button type="button" class="btn-sm btn-danger btn-del-sys" data-id="' + sys.id + '">Delete</button>' +
        '  </td>' +
        '</tr>';
    });

    html += '    </tbody>' +
      '  </table>' +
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
        var q = this.value.toLowerCase();
        container.querySelectorAll('#adminSystemsTbody tr').forEach(function (row) {
          row.style.display = row.textContent.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
        });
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
      '        <input type="text" id="sysIcon" value="' + (sys ? escapeHtml(sys.icon || '') : 'assets/icons/sap.png') + '" placeholder="e.g. sap.png or assets/icons/sap.png">' +
      '        <span class="field-hint">Tip: Just type filename (e.g. <code>sap.png</code>) to load from <code>assets/icons/</code></span>' +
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
      '        <div class="admin-tags-picker">';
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
      '      </div>' +
      '    </fieldset>' +

      '    <fieldset class="admin-fieldset">' +
      '      <legend>Visibility</legend>' +
      '      <label class="admin-chk-label" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;cursor:pointer;">' +
      '        <input type="checkbox" id="sysHideFromAll" ' + (sys && sys.hideFromAll ? 'checked' : '') + '>' +
      '        <span>Hide from ALL Categories (Only display when filtered by its tagged TAGs)</span>' +
      '      </label>' +
      '    </fieldset>' +
      '    <fieldset class="admin-fieldset">' +
      '      <legend>Localized Description (Full View)</legend>' +
      '      <div class="form-row">' +
      '        <label class="field"><span class="field-label">English (en)</span><textarea id="sysDescEn" rows="5" style="min-height:120px;">' + (sys && sys.description ? escapeHtml(sys.description.en) : '') + '</textarea></label>' +
      '        <label class="field"><span class="field-label">Burmese (my)</span><textarea id="sysDescMy" rows="5" style="min-height:120px;">' + (sys && sys.description ? escapeHtml(sys.description.my) : '') + '</textarea></label>' +
      '        <label class="field"><span class="field-label">Traditional Chinese (zh-TW)</span><textarea id="sysDescZh" rows="5" style="min-height:120px;">' + (sys && sys.description ? escapeHtml(sys.description['zh-TW']) : '') + '</textarea></label>' +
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

      var newRecord = {
        id: id,
        name: {
          en: document.getElementById('sysNameEn').value.trim() || id,
          my: document.getElementById('sysNameMy').value.trim() || document.getElementById('sysNameEn').value.trim(),
          'zh-TW': document.getElementById('sysNameZh').value.trim() || document.getElementById('sysNameEn').value.trim()
        },
        description: {
          en: document.getElementById('sysDescEn').value.trim(),
          my: document.getElementById('sysDescMy').value.trim() || document.getElementById('sysDescEn').value.trim(),
          'zh-TW': document.getElementById('sysDescZh').value.trim() || document.getElementById('sysDescEn').value.trim()
        },
        url: url,
        category: cat,
        tags: chkTags,
        status: status,
        icon: icon,
        handledBy: handledBy,
        backupBy: backupBy,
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
      '<div class="admin-toolbar">' +
      '  <button type="button" class="btn btn-primary" id="btnAddNewMember">+ Add Team Member</button>' +
      '  <input type="text" id="adminTeamFilter" class="admin-filter-input" placeholder="Search members…">' +
      '</div>' +
      '<div class="admin-table-wrap">' +
      '  <table class="admin-table">' +
      '    <thead>' +
      '      <tr>' +
      '        <th style="width:50px;">Avatar</th>' +
      '        <th>Nickname</th>' +
      '        <th>Full Name &amp; ID</th>' +
      '        <th>Contacts</th>' +
      '        <th>Languages</th>' +
      '        <th>Main Systems</th>' +
      '        <th>Backup Support</th>' +
      '        <th>Actions</th>' +
      '      </tr>' +
      '    </thead>' +
      '    <tbody id="adminTeamTbody">';

    team.forEach(function (m) {
      var color = m.color || '#0b6bcb';
      var avatarImg = m.avatar
        ? '<img src="' + escapeHtml(m.avatar) + '" style="width:32px; height:32px; border-radius:50%; border:2px solid ' + color + '; object-fit:contain;" alt="avatar">'
        : '<span style="font-size:1.5rem;">👤</span>';

      var flags = (m.languages || []).map(function (code) {
        if (code === 'EN') return '🇬🇧 EN';
        if (code === 'MM') return '🇲🇲 MM';
        if (code === 'TW') return '🇹🇼 TW';
        return code;
      }).join(', ');

      var mainSysNames = (m.mainSystems || []).join(', ');
      var backupSysNames = (m.backupSystems || []).join(', ');

      var cleanName = (m.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();

      html += '<tr data-id="' + escapeHtml(m.id) + '">' +
        '  <td style="text-align:center;">' + avatarImg + '</td>' +
        '  <td><strong style="font-size:1.05rem; color:' + color + ';">' + escapeHtml(m.nickname || m.name) + '</strong></td>' +
        '  <td><strong>' + escapeHtml(cleanName) + '</strong><br><small><code>(' + escapeHtml(m.id) + ')</code></small></td>' +
        '  <td>' +
        '    <small>✉️ ' + escapeHtml(m.email || '—') + '</small><br>' +
        (m.teams ? '    <small style="color:#6264a7;">💬 Teams: ' + escapeHtml(m.teams) + '</small><br>' : '') +
        '    <small>📞 ' + escapeHtml(m.mobile || '—') + ' ' + (m.extension ? '(' + escapeHtml(m.extension) + ')' : '') + '</small>' +
        '  </td>' +
        '  <td><small>' + escapeHtml(flags || '—') + '</small></td>' +
        '  <td><span class="badge badge-active">' + (m.mainSystems ? m.mainSystems.length : 0) + '</span> <small style="display:block; max-width:220px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escapeHtml(mainSysNames) + '">' + escapeHtml(mainSysNames) + '</small></td>' +
        '  <td><span class="badge badge-beta">' + (m.backupSystems ? m.backupSystems.length : 0) + '</span> <small style="display:block; max-width:220px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="' + escapeHtml(backupSysNames) + '">' + escapeHtml(backupSysNames) + '</small></td>' +
        '  <td class="admin-actions-cell">' +
        '    <button type="button" class="btn-sm btn-edit-member" data-id="' + escapeHtml(m.id) + '">Edit</button>' +
        '    <button type="button" class="btn-sm btn-danger btn-del-member" data-id="' + escapeHtml(m.id) + '">Delete</button>' +
        '  </td>' +
        '</tr>';
    });

    html += '    </tbody>' +
      '  </table>' +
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
        if (confirm('Are you sure you want to remove team member "' + id + '"?')) {
          window.POUCHEN_DATA_MANAGER.deleteTeamMember(id);
          renderTeamTab(container);
        }
      });
    });

    var filterInput = container.querySelector('#adminTeamFilter');
    if (filterInput) {
      filterInput.addEventListener('input', function () {
        var q = this.value.toLowerCase();
        container.querySelectorAll('#adminTeamTbody tr').forEach(function (row) {
          row.style.display = row.textContent.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
        });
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
      '<div class="admin-toolbar">' +
      '  <button type="button" class="btn btn-primary" id="btnAddCat">+ Add Category</button>' +
      '  <button type="button" class="btn btn-ghost" id="btnDeleteAllCats" style="color:var(--danger); border-color:var(--danger); margin-left:8px;">🗑 Delete All Categories</button>' +
      '</div>' +
      '<div class="admin-table-wrap">' +
      '  <table class="admin-table">' +
      '    <thead><tr><th>ID</th><th>Label</th><th>Actions</th></tr></thead>' +
      '    <tbody>';

    categories.forEach(function (c) {
      var labelEn = (c.label && c.label.en) || c.id.toUpperCase();
      html += '<tr>' +
        '  <td><code>' + escapeHtml(c.id) + '</code></td>' +
        '  <td><strong>' + escapeHtml(labelEn) + '</strong> <small>(' + escapeHtml(c.key || '') + ')</small></td>' +
        '  <td class="admin-actions-cell">' +
        (c.id === 'all'
          ? '<small style="opacity:0.6;">System Default</small>'
          : '<button type="button" class="btn-sm btn-edit-cat" data-id="' + c.id + '" style="margin-right:6px;">✏️ Edit</button>' +
            '<button type="button" class="btn-sm btn-danger btn-del-cat" data-id="' + c.id + '">🗑 Delete</button>') +
        '  </td>' +
        '</tr>';
    });

    html += '</tbody></table></div>';
    container.innerHTML = html;

    container.querySelector('#btnAddCat').addEventListener('click', function () {
      var id = prompt('Enter new Category ID (lowercase, e.g. logistics):');
      if (id) {
        id = id.toLowerCase().replace(/[^a-z0-9_-]/g, '');
        var label = prompt('Enter English Name / Label for this category:', id.toUpperCase());
        window.POUCHEN_DATA_MANAGER.addCategory({
          id: id,
          key: 'category.' + id,
          label: { en: label || id.toUpperCase(), my: label || id.toUpperCase(), 'zh-TW': label || id.toUpperCase() }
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
          label: { en: newLabel || newId.toUpperCase(), my: newLabel || newId.toUpperCase(), 'zh-TW': newLabel || newId.toUpperCase() }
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
  }

  /* ==========================================================================
     TAB 3: TAGS MANAGEMENT
     ========================================================================== */

  function renderTagsTab(container) {
    var tags = window.POUCHEN_TAGS || [];
    var html =
      '<div class="admin-toolbar">' +
      '  <button type="button" class="btn btn-primary" id="btnAddTag">+ Add Tag</button>' +
      '  <button type="button" class="btn btn-ghost" id="btnDeleteAllTags" style="color:var(--danger); border-color:var(--danger); margin-left:8px;">🗑 Delete All Tags</button>' +
      '</div>' +
      '<div class="admin-table-wrap">' +
      '  <table class="admin-table">' +
      '    <thead><tr><th>ID</th><th>Label</th><th>Actions</th></tr></thead>' +
      '    <tbody>';

    tags.forEach(function (t) {
      var labelEn = (t.label && t.label.en) || t.id.toUpperCase();
      html += '<tr>' +
        '  <td><code>' + escapeHtml(t.id) + '</code></td>' +
        '  <td><strong>' + escapeHtml(labelEn) + '</strong> <small>(' + escapeHtml(t.key || '') + ')</small></td>' +
        '  <td class="admin-actions-cell">' +
        '    <button type="button" class="btn-sm btn-edit-tag" data-id="' + t.id + '" style="margin-right:6px;">✏️ Edit</button>' +
        '    <button type="button" class="btn-sm btn-danger btn-del-tag" data-id="' + t.id + '">🗑 Delete</button>' +
        '  </td>' +
        '</tr>';
    });

    html += '</tbody></table></div>';
    container.innerHTML = html;

    container.querySelector('#btnAddTag').addEventListener('click', function () {
      var id = prompt('Enter new Tag ID (lowercase, e.g. b170):');
      if (id) {
        id = id.toLowerCase().replace(/[^a-z0-9_-]/g, '');
        var label = prompt('Enter English Name / Label for this tag:', id.toUpperCase());
        window.POUCHEN_DATA_MANAGER.addTag({
          id: id,
          key: 'tag.' + id,
          label: { en: label || id.toUpperCase(), my: label || id.toUpperCase(), 'zh-TW': label || id.toUpperCase() }
        });
        renderTagsTab(container);
      }
    });

    container.querySelector('#btnDeleteAllTags').addEventListener('click', function () {
      if (confirm('Delete ALL tags? This cannot be undone.')) {
        var allTags = window.POUCHEN_TAGS || [];
        allTags.forEach(function (t) { window.POUCHEN_DATA_MANAGER.deleteTag(t.id); });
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
          label: { en: newLabel || newId.toUpperCase(), my: newLabel || newId.toUpperCase(), 'zh-TW': newLabel || newId.toUpperCase() }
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
  }

  /* ==========================================================================
     TAB: GIT PUSH & GITLAB WORKFLOW AUTO-DEPLOYMENT
     ========================================================================== */

  function renderGitLabTab(container) {
    var gitCfg = window.POUCHEN_DATA_MANAGER.getGitLabConfig();
    var webhookUrl = window.POUCHEN_WEBHOOK_URL || (window.POUCHEN_CONFIG ? window.POUCHEN_CONFIG.teamsWebhookUrl : '');

    var html =
      '<div class="admin-sync-card">' +
      '  <h3>🚀 Git Push &amp; GitLab Workflow Auto-Deployment</h3>' +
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
      '    <button type="button" class="btn btn-primary" id="btnPushToGitLab" style="background:#16a34a; border-color:#16a34a; font-weight:700;">' +
      '      ⚡ Push &amp; Trigger Auto-Redeploy' +
      '    </button>' +
      '    <button type="button" class="btn btn-ghost" id="btnSaveGitSettings">💾 Save Git Settings</button>' +
      '    <button type="button" class="btn btn-ghost" id="btnTriggerWebhookSync">📡 Sync to Teams Channel</button>' +
      '    <button type="button" class="btn btn-ghost" id="btnDownloadAllJson">📦 Download JSON Files</button>' +
      '    <button type="button" class="btn btn-ghost" id="btnCopyGitCli">📋 Copy Git CLI Command</button>' +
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

      // Trigger Webhook alert as well
      if (webhookUrl) {
        appendLog('2/4 Notifying Power Automate & Teams channel...');
        postWebhook(webhookUrl, {
          title: '🚀 System Catalog & IT Team Auto-Sync',
          type: 'git_sync',
          system: 'Internal System Gallery',
          contact: 'Admin Portal',
          message: 'Updated system catalog, categories, tags, meta, and OCP IT team assignments exported and deployed to GitLab Pages.',
          timestamp: new Date().toISOString(),
          facts: [
            { name: 'Target Branch', value: cfg.branch },
            { name: 'Systems Count', value: String(window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0) },
            { name: 'Team Members Count', value: String(window.POUCHEN_TEAM ? window.POUCHEN_TEAM.length : 0) },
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
        appendLog('  git add data/ && git commit -m "chore: sync all data" && git push origin ' + cfg.branch);
        return;
      }

      appendLog('3/4 Committing all data/*.json to GitLab API: ' + cfg.url + '/api/v4/projects/' + encodeURIComponent(cfg.projectId) + '/repository/commits');

      var commitUrl = cfg.url.replace(/\/+$/, '') + '/api/v4/projects/' + encodeURIComponent(cfg.projectId) + '/repository/commits';
      var commitPayload = {
        branch: cfg.branch,
        commit_message: 'chore(catalog): auto-update ' + curArea + ' area catalog and team from Admin Hub',
        actions: [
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
        ]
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
          appendLog('ℹ You can push manually using Git CLI: git add data/ && git commit -m "sync" && git push origin ' + cfg.branch);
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
      '<div class="admin-sync-card">' +
      '  <h3>⚙ System Version &amp; Metadata (<code>data/meta.json</code>)</h3>' +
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
      '    <button type="button" class="btn btn-primary" id="btnSaveMeta">💾 Save Meta Settings</button>' +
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

      '<div class="admin-sync-card">' +
      '  <h3>⚙ System Version &amp; Metadata (<code>data/meta.json</code>)</h3>' +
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
      '    <button type="button" class="btn btn-primary" id="btnSaveMeta">💾 Save Meta Settings</button>' +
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
      '<div class="admin-sync-card" style="margin-bottom:24px; border:1px solid #0284c7; background:rgba(2, 132, 199, 0.04);">' +
      '  <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">' +
      '    <div>' +
      '      <h3 style="color:#0284c7; margin:0 0 6px;">📊 Excel (.xlsx) Two-Way Spreadsheet Management</h3>' +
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
    bindVersionClick('headerVersion');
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
