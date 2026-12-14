/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Lazy-Loaded User & Admin Tutorial Operations Manual (#/tutorial)
 */

(function () {
  'use strict';

  var activeTab = 'user';

  function t(key, fallback) {
    if (window.POUCHEN_I18N && typeof window.POUCHEN_I18N.t === 'function') {
      var val = window.POUCHEN_I18N.t(key);
      if (val && val !== key) return val;
    }
    return fallback !== undefined ? fallback : key;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function tutIcon(name, size) {
    var sz = size || 18;
    var attr = 'viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    switch (name) {
      case 'arrow-left':
        return '<svg ' + attr + '><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>';
      case 'book-open':
        return '<svg ' + attr + '><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
      case 'user':
        return '<svg ' + attr + '><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
      case 'shield':
        return '<svg ' + attr + '><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
      case 'globe':
        return '<svg ' + attr + '><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
      case 'layout-grid':
        return '<svg ' + attr + '><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>';
      case 'users':
        return '<svg ' + attr + '><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
      case 'message-square':
        return '<svg ' + attr + '><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
      case 'lock':
        return '<svg ' + attr + '><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
      case 'plus-square':
        return '<svg ' + attr + '><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>';
      case 'sliders':
        return '<svg ' + attr + '><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></svg>';
      case 'file-spreadsheet':
        return '<svg ' + attr + '><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/></svg>';
      case 'rocket':
        return '<svg ' + attr + '><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>';
      case 'zoom-in':
        return '<svg ' + attr + '><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/></svg>';
      default:
        return '';
    }
  }

  function formatBulletHtml(rawText) {
    var text = String(rawText || '').trim();
    var m = text.match(/^([^:：]+?(?:\([^)]*\))?)(?:[:：]|-(?=\s))\s*(.+)$/);
    if (m) {
      return '<strong class="tutorial-kw">' + escapeHtml(m[1].trim()) + '</strong> ' + escapeHtml(m[2].trim());
    }
    return escapeHtml(text);
  }

  function renderSectionCard(cfg) {
    var bulletsHtml = (cfg.bullets || []).map(function (bKey) {
      return '<li>' + formatBulletHtml(t(bKey)) + '</li>';
    }).join('');

    var ssHtml = '';
    if (cfg.screenshot) {
      var cap = cfg.ssCaptionKey ? t(cfg.ssCaptionKey) : '';
      ssHtml =
        '<div class="tutorial-ss-card">' +
        '  <div class="tutorial-ss-frame" role="button" tabindex="0" data-ss-src="' + escapeHtml(cfg.screenshot) + '" data-ss-cap="' + escapeHtml(cap) + '" title="' + escapeHtml(t('tutorial.zoomHint', 'Click screenshot to zoom')) + '">' +
        '    <img src="' + escapeHtml(cfg.screenshot) + '" alt="' + escapeHtml(cap) + '" loading="lazy" onerror="this.closest(\'.tutorial-ss-card\').style.display=\'none\'">' +
        '    <span class="tutorial-ss-zoom-pill">' + tutIcon('zoom-in', 13) + ' <span>' + escapeHtml(t('tutorial.zoomHint', 'Click screenshot to zoom')) + '</span></span>' +
        '  </div>' +
        (cap ? '<p class="tutorial-ss-caption">' + escapeHtml(cap) + '</p>' : '') +
        '</div>';
    }

    return (
      '<article class="tutorial-module-card">' +
      '  <div class="tutorial-module-head">' +
      '    <div class="tutorial-module-icon">' + tutIcon(cfg.icon, 20) + '</div>' +
      '    <div class="tutorial-module-titles">' +
      '      <span class="tutorial-module-badge">' + escapeHtml(t(cfg.badgeKey)) + '</span>' +
      '      <h2>' + escapeHtml(t(cfg.titleKey)) + '</h2>' +
      '    </div>' +
      '  </div>' +
      '  <div class="tutorial-module-body' + (ssHtml ? ' has-screenshot' : '') + '">' +
      '    <ul class="tutorial-bullets">' + bulletsHtml + '</ul>' +
      ssHtml +
      '  </div>' +
      '</article>'
    );
  }

  function openLightbox(src, caption) {
    var modal = document.getElementById('bmImageModal');
    var img = document.getElementById('bmLightboxImg');
    var capEl = document.getElementById('bmLightboxCaption');
    if (!modal || !img) return;
    img.src = src;
    img.alt = caption || 'Screenshot Preview';
    if (capEl) capEl.textContent = caption || '';
    modal.classList.add('open');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function bindEvents(view) {
    view.querySelectorAll('.tutorial-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextTab = this.getAttribute('data-tab') === 'admin' ? 'admin' : 'user';
        switchTab(nextTab);
      });
    });

    view.querySelectorAll('.tutorial-ss-frame').forEach(function (frame) {
      var triggerZoom = function () {
        var src = frame.getAttribute('data-ss-src');
        var cap = frame.getAttribute('data-ss-cap');
        if (src) openLightbox(src, cap);
      };
      frame.addEventListener('click', triggerZoom);
      frame.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerZoom();
        }
      });
    });

    var openAdminBtn = view.querySelector('#btnTutorialOpenAdmin');
    if (openAdminBtn) {
      openAdminBtn.addEventListener('click', function () {
        if (window.POUCHEN_ADMIN && window.POUCHEN_ADMIN.open) {
          window.POUCHEN_ADMIN.open();
        } else {
          window.location.hash = '#/admin';
        }
      });
    }
  }

  function render(tabOverride) {
    var view = document.getElementById('view-tutorial');
    if (!view) return;

    if (tabOverride === 'user' || tabOverride === 'admin') {
      activeTab = tabOverride;
    }

    var isAdminTab = activeTab === 'admin';

    var userModules = [
      {
        icon: 'globe',
        badgeKey: 'tutorial.user.controls.badge',
        titleKey: 'tutorial.user.controls.title',
        bullets: [
          'tutorial.user.controls.b1',
          'tutorial.user.controls.b2',
          'tutorial.user.controls.b3',
          'tutorial.user.controls.b4'
        ],
        screenshot: 'ss/guide_user_header.png',
        ssCaptionKey: 'tutorial.user.controls.ssCaption'
      },
      {
        icon: 'layout-grid',
        badgeKey: 'tutorial.user.gallery.badge',
        titleKey: 'tutorial.user.gallery.title',
        bullets: [
          'tutorial.user.gallery.b1',
          'tutorial.user.gallery.b2',
          'tutorial.user.gallery.b3',
          'tutorial.user.gallery.b4'
        ],
        screenshot: 'ss/guide_user_gallery.png',
        ssCaptionKey: 'tutorial.user.gallery.ssCaption'
      },
      {
        icon: 'users',
        badgeKey: 'tutorial.user.team.badge',
        titleKey: 'tutorial.user.team.title',
        bullets: [
          'tutorial.user.team.b1',
          'tutorial.user.team.b2',
          'tutorial.user.team.b3',
          'tutorial.user.team.b4'
        ],
        screenshot: 'ss/guide_user_team.png',
        ssCaptionKey: 'tutorial.user.team.ssCaption'
      },
      {
        icon: 'message-square',
        badgeKey: 'tutorial.user.feedback.badge',
        titleKey: 'tutorial.user.feedback.title',
        bullets: [
          'tutorial.user.feedback.b1',
          'tutorial.user.feedback.b2',
          'tutorial.user.feedback.b3',
          'tutorial.user.feedback.b4'
        ],
        screenshot: 'ss/guide_user_feedback.png',
        ssCaptionKey: 'tutorial.user.feedback.ssCaption'
      }
    ];

    var adminModules = [
      {
        icon: 'lock',
        badgeKey: 'tutorial.admin.access.badge',
        titleKey: 'tutorial.admin.access.title',
        bullets: [
          'tutorial.admin.access.b1',
          'tutorial.admin.access.b2',
          'tutorial.admin.access.b3'
        ]
      },
      {
        icon: 'plus-square',
        badgeKey: 'tutorial.admin.method1.badge',
        titleKey: 'tutorial.admin.method1.title',
        bullets: [
          'tutorial.admin.method1.b1',
          'tutorial.admin.method1.b2',
          'tutorial.admin.method1.b3',
          'tutorial.admin.method1.b4'
        ],
        screenshot: 'ss/guide_admin_systems.png',
        ssCaptionKey: 'tutorial.admin.method1.ssCaption'
      },
      {
        icon: 'sliders',
        badgeKey: 'tutorial.admin.sorting.badge',
        titleKey: 'tutorial.admin.sorting.title',
        bullets: [
          'tutorial.admin.sorting.b1',
          'tutorial.admin.sorting.b2',
          'tutorial.admin.sorting.b3',
          'tutorial.admin.sorting.b4'
        ],
        screenshot: 'ss/guide_admin_tags.png',
        ssCaptionKey: 'tutorial.admin.sorting.ssCaption'
      },
      {
        icon: 'file-spreadsheet',
        badgeKey: 'tutorial.admin.method2.badge',
        titleKey: 'tutorial.admin.method2.title',
        bullets: [
          'tutorial.admin.method2.b1',
          'tutorial.admin.method2.b2',
          'tutorial.admin.method2.b3',
          'tutorial.admin.method2.b4'
        ],
        screenshot: 'ss/guide_admin_excel.png',
        ssCaptionKey: 'tutorial.admin.method2.ssCaption'
      },
      {
        icon: 'rocket',
        badgeKey: 'tutorial.admin.deploy.badge',
        titleKey: 'tutorial.admin.deploy.title',
        bullets: [
          'tutorial.admin.deploy.b1',
          'tutorial.admin.deploy.b2',
          'tutorial.admin.deploy.b3'
        ]
      }
    ];

    var modulesHtml = (isAdminTab ? adminModules : userModules).map(renderSectionCard).join('');

    view.innerHTML =
      '<div class="tutorial-page-shell">' +
      '  <div class="tutorial-top-nav-row">' +
      '    <a href="#/gallery" class="btn btn-primary tutorial-back-home-btn" id="btnTutorialBackHome">' +
      '      ' + tutIcon('arrow-left', 16) +
      '      <span>' + escapeHtml(t('tutorial.backHome', 'Back to Gallery / Home')) + '</span>' +
      '    </a>' +
      (isAdminTab
        ? '    <button type="button" class="btn btn-secondary" id="btnTutorialOpenAdmin">' +
          '      ' + tutIcon('lock', 15) +
          '      <span>' + escapeHtml(t('tutorial.openAdminBtn', 'Open Admin Panel')) + '</span>' +
          '    </button>'
        : '') +
      '  </div>' +

      '  <div class="tutorial-hero-banner">' +
      '    <div class="tutorial-hero-content">' +
      '      <span class="tutorial-hero-badge">' + escapeHtml(t('tutorial.badge')) + '</span>' +
      '      <h1 class="tutorial-hero-title">' + tutIcon('book-open', 26) + ' <span>' + escapeHtml(t('tutorial.title')) + '</span></h1>' +
      '      <p class="tutorial-hero-sub">' + escapeHtml(t('tutorial.subtitle')) + '</p>' +
      '    </div>' +
      '    <div class="tutorial-tab-bar" role="tablist" aria-label="Tutorial Modules">' +
      '      <button type="button" class="tutorial-tab-btn' + (!isAdminTab ? ' active' : '') + '" data-tab="user" role="tab" aria-selected="' + (!isAdminTab ? 'true' : 'false') + '">' +
      '        ' + tutIcon('user', 16) + ' <span>' + escapeHtml(t('tutorial.tab.user')) + '</span>' +
      '      </button>' +
      '      <button type="button" class="tutorial-tab-btn' + (isAdminTab ? ' active' : '') + '" data-tab="admin" role="tab" aria-selected="' + (isAdminTab ? 'true' : 'false') + '">' +
      '        ' + tutIcon('shield', 16) + ' <span>' + escapeHtml(t('tutorial.tab.admin')) + '</span>' +
      '      </button>' +
      '    </div>' +
      '  </div>' +

      '  <div class="tutorial-intro-note">' +
      '    ' + tutIcon(isAdminTab ? 'shield' : 'user', 16) +
      '    <span>' + escapeHtml(t(isAdminTab ? 'tutorial.admin.intro' : 'tutorial.user.intro')) + '</span>' +
      '  </div>' +

      '  <div class="tutorial-modules-stack">' + modulesHtml + '</div>' +
      '</div>';

    bindEvents(view);
  }

  function switchTab(tabName) {
    activeTab = tabName === 'admin' ? 'admin' : 'user';
    if (window.location.hash.indexOf('#/tutorial') === 0) {
      try {
        history.replaceState(null, '', '#/tutorial?tab=' + activeTab);
      } catch (e) {}
    }
    render(activeTab);
  }

  window.addEventListener('pouchen:localechange', function () {
    var view = document.getElementById('view-tutorial');
    if (view && !view.hidden) {
      render(activeTab);
    }
  });

  window.POUCHEN_TUTORIAL = {
    render: render,
    switchTab: switchTab
  };
})();
