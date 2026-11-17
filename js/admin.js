/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Admin Panel & Dynamic Management Controller
 * Shortcut: Ctrl + Alt + L
 * Auth: admin / 1@admin
 */

(function () {
  'use strict';

  var AUTH_KEY = 'pouchen.admin_auth';
  var adminModal = null;
  var loginModal = null;
  var currentTab = 'systems';
  var editingSystemId = null;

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
      '      <button type="submit" class="btn btn-primary" style="width:100%;">Sign In</button>' +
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
        openAdminPanel();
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
     ADMIN PANEL MODAL
     ========================================================================== */

  function createAdminPanel() {
    if (document.getElementById('adminPanelModal')) return;

    var overlay = document.createElement('div');
    overlay.id = 'adminPanelModal';
    overlay.className = 'admin-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.hidden = true;

    overlay.innerHTML =
      '<div class="admin-modal-card admin-dashboard-card">' +
      '  <div class="admin-modal-header">' +
      '    <div class="admin-header-title">' +
      '      <h2>⚙️ System Administration Hub</h2>' +
      '      <span class="admin-auth-badge">Logged in as admin</span>' +
      '    </div>' +
      '    <div class="admin-header-actions">' +
      '      <button type="button" class="btn btn-ghost" id="adminLogoutBtn">Logout</button>' +
      '      <button type="button" class="admin-close-btn" id="closeAdminPanel" aria-label="Close">✕</button>' +
      '    </div>' +
      '  </div>' +

      '  <div class="admin-tabs-bar">' +
      '    <button type="button" class="admin-tab active" data-tab="systems">Systems (' + (window.POUCHEN_SYSTEMS ? window.POUCHEN_SYSTEMS.length : 0) + ')</button>' +
      '    <button type="button" class="admin-tab" data-tab="categories">Categories</button>' +
      '    <button type="button" class="admin-tab" data-tab="tags">Tags</button>' +
      '    <button type="button" class="admin-tab" data-tab="webhook">Webhook &amp; Alerts</button>' +
      '    <button type="button" class="admin-tab" data-tab="export">Sync &amp; Export JSON</button>' +
      '  </div>' +

      '  <div class="admin-tab-content" id="adminTabContent">' +
      '    <!-- Dynamic Tab Content -->' +
      '  </div>' +
      '</div>';

    document.body.appendChild(overlay);

    overlay.querySelector('#closeAdminPanel').addEventListener('click', closeAdminPanel);
    overlay.querySelector('#adminLogoutBtn').addEventListener('click', function () {
      setAuthenticated(false);
      closeAdminPanel();
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeAdminPanel();
    });

    overlay.querySelectorAll('.admin-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        overlay.querySelectorAll('.admin-tab').forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        currentTab = this.getAttribute('data-tab');
        renderAdminTab(currentTab);
      });
    });

    adminModal = overlay;
  }

  function openAdminPanel() {
    if (!isAuthenticated()) {
      openLoginModal();
      return;
    }
    createAdminPanel();
    renderAdminTab(currentTab);
    adminModal.hidden = false;
  }

  function closeAdminPanel() {
    if (adminModal) adminModal.hidden = true;
  }

  /* Render Tab Content */
  function renderAdminTab(tab) {
    var container = document.getElementById('adminTabContent');
    if (!container) return;

    if (tab === 'systems') renderSystemsTab(container);
    else if (tab === 'categories') renderCategoriesTab(container);
    else if (tab === 'tags') renderTagsTab(container);
    else if (tab === 'webhook') renderWebhookTab(container);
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
      '  <input type="text" id="adminSysFilter" class="admin-filter-input" placeholder="Search systems…">' +
      '</div>' +
      '<div class="admin-table-wrap">' +
      '  <table class="admin-table">' +
      '    <thead>' +
      '      <tr>' +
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
      html += '<tr data-id="' + sys.id + '">' +
        '  <td><code>' + escapeHtml(sys.id) + '</code></td>' +
        '  <td><strong>' + escapeHtml(nameEn) + '</strong><br><small style="opacity:0.7;">' + escapeHtml(sys.url) + '</small></td>' +
        '  <td><span class="card-category">' + escapeHtml(sys.category) + '</span></td>' +
        '  <td><span class="badge badge-' + (sys.status || 'active') + '">' + escapeHtml(sys.status || 'active') + '</span></td>' +
        '  <td><small>' + escapeHtml((sys.tags || []).join(', ')) + '</small></td>' +
        '  <td class="admin-actions-cell">' +
        '    <button type="button" class="btn-sm btn-edit-sys" data-id="' + sys.id + '">Edit</button>' +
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

    container.querySelectorAll('.btn-edit-sys').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        var sys = (window.POUCHEN_SYSTEMS || []).find(function (s) { return s.id === id; });
        if (sys) openSystemForm(sys);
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

    var currentTags = sys ? (sys.tags || []) : [];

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
      '        <input type="text" id="sysId" required ' + (isEdit ? 'readonly' : '') + ' value="' + (sys ? escapeHtml(sys.id) : '') + '" placeholder="e.g. spc-dashboard">' +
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
      '        <span class="field-label">Icon</span>' +
      '        <select id="sysIcon">' +
      '          <option value="erp" ' + (sys && sys.icon === 'erp' ? 'selected' : '') + '>ERP / Database</option>' +
      '          <option value="mes" ' + (sys && sys.icon === 'mes' ? 'selected' : '') + '>MES / Factory</option>' +
      '          <option value="quality" ' + (sys && sys.icon === 'quality' ? 'selected' : '') + '>Quality / Shield</option>' +
      '          <option value="warehouse" ' + (sys && sys.icon === 'warehouse' ? 'selected' : '') + '>Warehouse / Box</option>' +
      '          <option value="hr" ' + (sys && sys.icon === 'hr' ? 'selected' : '') + '>HR / People</option>' +
      '          <option value="reporting" ' + (sys && sys.icon === 'reporting' ? 'selected' : '') + '>Reporting / Chart</option>' +
      '          <option value="collaboration" ' + (sys && sys.icon === 'collaboration' ? 'selected' : '') + '>Collaboration / Chat</option>' +
      '          <option value="infrastructure" ' + (sys && sys.icon === 'infrastructure' ? 'selected' : '') + '>Infrastructure / Server</option>' +
      '          <option value="compliance" ' + (sys && sys.icon === 'compliance' ? 'selected' : '') + '>Compliance / Check</option>' +
      '          <option value="gear" ' + (sys && sys.icon === 'gear' ? 'selected' : '') + '>Maintenance / Gear</option>' +
      '        </select>' +
      '      </label>' +
      '      <label class="field">' +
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
      '      <legend>Localized Description</legend>' +
      '      <div class="form-row">' +
      '        <label class="field"><span class="field-label">English (en)</span><textarea id="sysDescEn" rows="2">' + (sys && sys.description ? escapeHtml(sys.description.en) : '') + '</textarea></label>' +
      '        <label class="field"><span class="field-label">Burmese (my)</span><textarea id="sysDescMy" rows="2">' + (sys && sys.description ? escapeHtml(sys.description.my) : '') + '</textarea></label>' +
      '        <label class="field"><span class="field-label">Traditional Chinese (zh-TW)</span><textarea id="sysDescZh" rows="2">' + (sys && sys.description ? escapeHtml(sys.description['zh-TW']) : '') + '</textarea></label>' +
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
      var id = document.getElementById('sysId').value.trim();
      var url = document.getElementById('sysUrl').value.trim();
      var cat = document.getElementById('sysCat').value;
      var status = document.getElementById('sysStatus').value;
      var icon = document.getElementById('sysIcon').value;

      var chkTags = [];
      formModal.querySelectorAll('input[name="sysTagChk"]:checked').forEach(function (c) {
        chkTags.push(c.value);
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
        addedAt: (sys && sys.addedAt) ? sys.addedAt : new Date().toISOString().split('T')[0]
      };

      if (isEdit) {
        window.POUCHEN_DATA_MANAGER.updateSystem(id, newRecord);
      } else {
        window.POUCHEN_DATA_MANAGER.addSystem(newRecord);
      }

      formModal.hidden = true;
      renderSystemsTab(document.getElementById('adminTabContent'));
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
      '</div>' +
      '<div class="admin-table-wrap">' +
      '  <table class="admin-table">' +
      '    <thead><tr><th>ID</th><th>i18n Key</th><th>Actions</th></tr></thead>' +
      '    <tbody>';

    categories.forEach(function (c) {
      html += '<tr>' +
        '  <td><code>' + escapeHtml(c.id) + '</code></td>' +
        '  <td>' + escapeHtml(c.key) + '</td>' +
        '  <td class="admin-actions-cell">' +
        (c.id === 'all' ? '<small>Default</small>' : '<button type="button" class="btn-sm btn-danger btn-del-cat" data-id="' + c.id + '">Delete</button>') +
        '  </td>' +
        '</tr>';
    });

    html += '</tbody></table></div>';
    container.innerHTML = html;

    container.querySelector('#btnAddCat').addEventListener('click', function () {
      var id = prompt('Enter new Category ID (lowercase, e.g. logistics):');
      if (id) {
        id = id.toLowerCase().replace(/[^a-z0-9_-]/g, '');
        window.POUCHEN_DATA_MANAGER.addCategory({ id: id, key: 'category.' + id });
        renderCategoriesTab(container);
      }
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
      '</div>' +
      '<div class="admin-table-wrap">' +
      '  <table class="admin-table">' +
      '    <thead><tr><th>ID</th><th>i18n Key</th><th>Actions</th></tr></thead>' +
      '    <tbody>';

    tags.forEach(function (t) {
      html += '<tr>' +
        '  <td><code>' + escapeHtml(t.id) + '</code></td>' +
        '  <td>' + escapeHtml(t.key) + '</td>' +
        '  <td class="admin-actions-cell">' +
        '    <button type="button" class="btn-sm btn-danger btn-del-tag" data-id="' + t.id + '">Delete</button>' +
        '  </td>' +
        '</tr>';
    });

    html += '</tbody></table></div>';
    container.innerHTML = html;

    container.querySelector('#btnAddTag').addEventListener('click', function () {
      var id = prompt('Enter new Tag ID (lowercase, e.g. b170):');
      if (id) {
        id = id.toLowerCase().replace(/[^a-z0-9_-]/g, '');
        window.POUCHEN_DATA_MANAGER.addTag({ id: id, key: 'tag.' + id });
        renderTagsTab(container);
      }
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
     TAB 4: WEBHOOK & ALERTS
     ========================================================================== */

  function renderWebhookTab(container) {
    var currentUrl = window.POUCHEN_WEBHOOK_URL || (window.POUCHEN_CONFIG ? window.POUCHEN_CONFIG.teamsWebhookUrl : '');
    var html =
      '<div class="panel">' +
      '  <h3>⚡ Power Automate &amp; Microsoft Teams Webhook Settings</h3>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:16px;">' +
      '    Submissions from the Feedback and Proposal forms are delivered directly via HTTP POST to this endpoint.' +
      '  </p>' +
      '  <label class="field">' +
      '    <span class="field-label">Active Webhook URL</span>' +
      '    <textarea id="adminWebhookInput" rows="3" style="font-family:var(--font-mono); font-size:0.85rem;">' + escapeHtml(currentUrl) + '</textarea>' +
      '  </label>' +
      '  <div style="display:flex; gap:12px; margin-top:16px; align-items:center;">' +
      '    <button type="button" class="btn btn-primary" id="btnSaveWebhook">Save Webhook</button>' +
      '    <button type="button" class="btn btn-ghost" id="btnTestWebhook">Send Test Alert</button>' +
      '    <span id="webhookTestResult" style="font-size:0.9rem; font-weight:600;"></span>' +
      '  </div>' +
      '</div>';

    container.innerHTML = html;

    container.querySelector('#btnSaveWebhook').addEventListener('click', function () {
      var val = document.getElementById('adminWebhookInput').value.trim();
      window.POUCHEN_DATA_MANAGER.setWebhookUrl(val);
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

      fetch(val, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) {
          if (r.ok || r.status === 200 || r.status === 202) {
            res.textContent = '✓ Webhook received HTTP ' + r.status + ' OK!';
            res.style.color = 'var(--success)';
          } else {
            res.textContent = '⚠ Server returned status: ' + r.status;
            res.style.color = 'var(--warning)';
          }
        })
        .catch(function (err) {
          res.textContent = '✕ Delivery failed: ' + err.message;
          res.style.color = 'var(--danger)';
        });
    });
  }

  /* ==========================================================================
     TAB 5: EXPORT & SYNC JSON
     ========================================================================== */

  function renderExportTab(container) {
    var rawJson = window.POUCHEN_DATA_MANAGER.exportJson();
    var html =
      '<div class="panel">' +
      '  <h3>📦 Export &amp; Git Deployment Sync</h3>' +
      '  <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:16px;">' +
      '    You can download the current live catalog as <code>data/systems.json</code> and commit it directly to Git. ' +
      '    This allows automated GitLab CI/CD cron jobs or pipelines to publish your latest changes across all factories.' +
      '  </p>' +
      '  <div style="display:flex; gap:12px; margin-bottom:16px; flex-wrap:wrap;">' +
      '    <button type="button" class="btn btn-primary" id="btnDownloadJson">⬇ Download systems.json</button>' +
      '    <button type="button" class="btn btn-ghost" id="btnCopyJson">📋 Copy JSON to Clipboard</button>' +
      '    <button type="button" class="btn btn-ghost" style="color:var(--danger);" id="btnResetDefaults">↺ Reset to Original Defaults</button>' +
      '    <span id="exportResult" style="font-size:0.9rem; font-weight:600; align-self:center;"></span>' +
      '  </div>' +
      '  <textarea id="adminJsonView" rows="12" style="font-family:var(--font-mono); font-size:0.8rem; width:100%;" readonly>' + escapeHtml(rawJson) + '</textarea>' +
      '</div>';

    container.innerHTML = html;

    container.querySelector('#btnDownloadJson').addEventListener('click', function () {
      var blob = new Blob([window.POUCHEN_DATA_MANAGER.exportJson()], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'systems.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });

    container.querySelector('#btnCopyJson').addEventListener('click', function () {
      var res = document.getElementById('exportResult');
      navigator.clipboard.writeText(window.POUCHEN_DATA_MANAGER.exportJson()).then(function () {
        res.textContent = '✓ Copied to clipboard!';
        res.style.color = 'var(--success)';
        setTimeout(function () { res.textContent = ''; }, 3000);
      });
    });

    container.querySelector('#btnResetDefaults').addEventListener('click', function () {
      if (confirm('Reset all catalog customizations back to factory defaults?')) {
        window.POUCHEN_DATA_MANAGER.resetToDefaults().then(function () {
          renderExportTab(container);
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
          openAdminPanel();
        } else {
          openLoginModal();
        }
      }
    });

    // Footer version click trigger
    var footerVer = document.getElementById('footerVersion');
    if (footerVer) {
      footerVer.addEventListener('click', function () {
        if (isAuthenticated()) {
          openAdminPanel();
        } else {
          openLoginModal();
        }
      });
    }

    // Also allow #/admin hash route
    function checkHashRoute() {
      if (window.location.hash === '#/admin') {
        if (isAuthenticated()) {
          openAdminPanel();
        } else {
          openLoginModal();
        }
      }
    }
    window.addEventListener('hashchange', checkHashRoute);
    checkHashRoute();
  }

  window.POUCHEN_ADMIN = {
    init: init,
    open: openAdminPanel
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
