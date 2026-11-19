/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Browser Bookmarks Exporter & Instructions Engine
 *
 * Universal Netscape Bookmark File Standard (RFC-compliant)
 * Compatible with Chrome, Firefox, Edge, Safari, Opera, Brave
 * Clean modular architecture extensible for future Browser Extensions & Sync APIs
 */

(function () {
  'use strict';

  var currentBrowser = 'chrome';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function t(key, vars) {
    return window.POUCHEN_I18N ? window.POUCHEN_I18N.t(key, vars) : key;
  }

  function getLocale() {
    return window.POUCHEN_I18N ? window.POUCHEN_I18N.getLocale() : 'en';
  }

  /**
   * Retrieves clean systems data catalog
   */
  function getSystemsData() {
    var rawSystems = window.POUCHEN_SYSTEMS || [];
    var categories = window.POUCHEN_CATEGORIES || [];
    var lang = getLocale();

    return {
      systems: rawSystems.map(function (sys) {
        var name = (sys.name && (sys.name[lang] || sys.name.en)) || sys.id || 'System';
        var desc = (sys.description && (sys.description[lang] || sys.description.en)) || '';
        var category = sys.category || 'other';
        return {
          id: sys.id,
          name: name,
          url: sys.url || '#',
          category: category,
          description: desc,
          tags: sys.tags || []
        };
      }),
      categories: categories
    };
  }

  /**
   * Generates Netscape Bookmark HTML
   */
  function generateNetscapeHtml(options) {
    options = options || {};
    var groupByCategory = options.groupByCategory !== false;
    var data = getSystemsData();
    var systems = data.systems;
    var categories = data.categories;
    var lang = getLocale();
    var timestamp = Math.floor(Date.now() / 1000);

    var lines = [
      '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
      '<!-- This is an automatically generated file.',
      '     It will be read and overwritten.',
      '     DO NOT EDIT! -->',
      '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
      '<TITLE>Bookmarks</TITLE>',
      '<H1>Bookmarks</H1>',
      '<DL><p>',
      '    <DT><H3 ADD_DATE="' + timestamp + '" LAST_MODIFIED="' + timestamp + '" PERSONAL_TOOLBAR_FOLDER="true">Pouchen Systems</H3>',
      '    <DL><p>'
    ];

    if (groupByCategory) {
      // Group systems by category
      var catMap = {};
      categories.forEach(function (cat) {
        if (cat.id !== 'all') {
          catMap[cat.id] = {
            id: cat.id,
            label: (cat.label && (cat.label[lang] || cat.label.en)) || cat.id.toUpperCase(),
            systems: []
          };
        }
      });

      // Populate systems into categories
      systems.forEach(function (sys) {
        var c = sys.category;
        if (!catMap[c]) {
          catMap[c] = {
            id: c,
            label: c.toUpperCase(),
            systems: []
          };
        }
        catMap[c].systems.push(sys);
      });

      // Output each category with systems
      Object.keys(catMap).forEach(function (catId) {
        var cat = catMap[catId];
        if (cat.systems.length === 0) return;

        lines.push('        <DT><H3 ADD_DATE="' + timestamp + '" LAST_MODIFIED="' + timestamp + '">' + escapeHtml(cat.label) + '</H3>');
        lines.push('        <DL><p>');
        cat.systems.forEach(function (s) {
          lines.push('            <DT><A HREF="' + escapeHtml(s.url) + '" ADD_DATE="' + timestamp + '">' + escapeHtml(s.name) + '</A>');
          if (s.description) {
            lines.push('            <DD>' + escapeHtml(s.description));
          }
        });
        lines.push('        </DL><p>');
      });
    } else {
      // Flat list
      systems.forEach(function (s) {
        lines.push('        <DT><A HREF="' + escapeHtml(s.url) + '" ADD_DATE="' + timestamp + '">' + escapeHtml(s.name) + '</A>');
        if (s.description) {
          lines.push('        <DD>' + escapeHtml(s.description));
        }
      });
    }

    lines.push('    </DL><p>');
    lines.push('</DL><p>');

    return lines.join('\n');
  }

  /**
   * Triggers download of generated bookmark HTML
   */
  function downloadBookmarks(options) {
    var html = generateNetscapeHtml(options);
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'pouchen_systems_bookmarks.html';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  /**
   * Browser-specific step-by-step instructions with quirks
   */
  var INSTRUCTIONS = {
    chrome: {
      name: 'Google Chrome',
      icon: '🌐',
      shortcut: 'Ctrl + Shift + O',
      macShortcut: 'Cmd + Option + B',
      steps: [
        'Press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>O</kbd> (Mac: <kbd>Cmd</kbd> + <kbd>Option</kbd> + <kbd>B</kbd>) to open the <strong>Bookmark Manager</strong>.',
        'In the upper-right corner of the Bookmark Manager, click the <strong>three vertical dots (⋮)</strong> icon.',
        'Click <strong>"Import bookmarks"</strong> and select the downloaded <code>pouchen_systems_bookmarks.html</code> file.'
      ],
      quirkTitle: 'Chrome Specific Quirk',
      quirk: 'Chrome automatically places newly imported bookmarks inside an <strong>"Imported"</strong> folder on your Bookmarks Bar (or inside "Other Bookmarks"). Simply open that folder and drag the <strong>"Pouchen Systems"</strong> folder directly onto your Bookmarks Bar for quick 1-click access!',
      tip: 'Toggle Bookmarks Bar visibility anytime using <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>B</kbd>.'
    },
    firefox: {
      name: 'Mozilla Firefox',
      icon: '🦊',
      shortcut: 'Ctrl + Shift + O',
      macShortcut: 'Cmd + Shift + O',
      steps: [
        'Press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>O</kbd> (Mac: <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>O</kbd>) to open the <strong>Library</strong> window.',
        'On the top toolbar, click the <strong>"Import and Backup"</strong> menu button.',
        'Choose <strong>"Import Bookmarks from HTML…"</strong> and select the downloaded <code>pouchen_systems_bookmarks.html</code> file.'
      ],
      quirkTitle: 'Firefox Specific Quirk',
      quirk: 'Firefox imports bookmarks into the <strong>"Bookmarks Menu"</strong> folder rather than the Bookmarks Toolbar. In the Library window, click "Bookmarks Menu", find the <strong>"Pouchen Systems"</strong> folder, and drag it into the <strong>"Bookmarks Toolbar"</strong> folder on the left pane.',
      tip: 'Toggle the Firefox Bookmarks Toolbar by pressing <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>B</kbd>.'
    },
    edge: {
      name: 'Microsoft Edge',
      icon: '🌊',
      shortcut: 'Ctrl + Shift + O',
      macShortcut: 'Cmd + Shift + O',
      steps: [
        'Press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>O</kbd> to open the <strong>Favorites</strong> flyout.',
        'Click the <strong>three dots (⋯)</strong> icon at the top of the Favorites menu and click <strong>"Import favorites"</strong>.',
        'Under "Import from", select <strong>"Favorites or bookmarks HTML file"</strong> from the dropdown, click <strong>"Choose file"</strong>, and pick the downloaded HTML.'
      ],
      quirkTitle: 'Microsoft Edge Quirk',
      quirk: 'Edge creates an <strong>"Imported"</strong> folder inside your Favorites. Open it and drag <strong>"Pouchen Systems"</strong> onto the Favorites Bar. If your Favorites bar is hidden, press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>B</kbd> to show it.',
      tip: 'In Edge Settings > Appearance, you can set "Show favorites bar" to "Always".'
    },
    other: {
      name: 'Safari & Other Browsers',
      icon: '🧭',
      shortcut: 'Menu Bar > File > Import',
      steps: [
        'In your browser\'s top menu bar, select <strong>File > Import From > Bookmarks HTML File…</strong>',
        'Choose the downloaded <code>pouchen_systems_bookmarks.html</code> file and click <strong>Import</strong>.',
        'Locate the newly imported <strong>"Pouchen Systems"</strong> folder and drag it directly onto your Bookmarks/Favorites toolbar.'
      ],
      quirkTitle: 'General Compatibility Note',
      quirk: 'This file uses the universally accepted Netscape Bookmark format developed by Netscape and supported by Opera, Brave, Vivaldi, Arc, Safari, and all Chromium browsers.',
      tip: 'Press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>B</kbd> (Mac: <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>B</kbd>) in most browsers to toggle the Bookmarks Bar.'
    }
  };

  function renderInstructions(browserId) {
    var pane = document.getElementById('browserInstructionsPane');
    if (!pane) return;

    var info = INSTRUCTIONS[browserId] || INSTRUCTIONS.chrome;
    var isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    var shortcutText = isMac && info.macShortcut ? info.macShortcut : info.shortcut;

    var html = '<div class="browser-guide-card">';
    html += '  <div class="browser-guide-header">';
    html += '    <div class="guide-title-row">';
    html += '      <span class="guide-icon">' + info.icon + '</span>';
    html += '      <h3 class="guide-title">' + escapeHtml(info.name) + ' Import Instructions</h3>';
    html += '    </div>';
    html += '    <span class="guide-shortcut-badge" title="Shortcut to open bookmarks">' + shortcutText + '</span>';
    html += '  </div>';

    html += '  <ol class="guide-steps-list">';
    info.steps.forEach(function (step) {
      html += '    <li>' + step + '</li>';
    });
    html += '  </ol>';

    html += '  <div class="guide-quirk-box">';
    html += '    <div class="quirk-header">';
    html += '      <span class="quirk-icon">⚠️</span>';
    html += '      <strong>' + escapeHtml(info.quirkTitle) + '</strong>';
    html += '    </div>';
    html += '    <p class="quirk-body">' + info.quirk + '</p>';
    html += '  </div>';

    if (info.tip) {
      html += '  <div class="guide-tip-row">';
      html += '    <span class="tip-icon">💡</span> <span class="tip-text">' + info.tip + '</span>';
      html += '  </div>';
    }

    html += '</div>';

    pane.innerHTML = html;
  }

  function setBrowser(browserId) {
    currentBrowser = browserId;
    document.querySelectorAll('.browser-tab-btn').forEach(function (btn) {
      var match = btn.getAttribute('data-browser') === browserId;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-selected', match ? 'true' : 'false');
    });
    renderInstructions(browserId);
  }

  function openModal() {
    var modal = document.getElementById('exportBookmarksModal');
    if (!modal) return;

    // Detect browser automatically on open
    var ua = navigator.userAgent.toLowerCase();
    var defaultB = 'chrome';
    if (ua.indexOf('firefox') !== -1) defaultB = 'firefox';
    else if (ua.indexOf('edg/') !== -1) defaultB = 'edge';
    else if (ua.indexOf('safari') !== -1 && ua.indexOf('chrome') === -1) defaultB = 'other';

    setBrowser(defaultB);

    // Update count badge
    var countEl = document.getElementById('bookmarkSystemsCount');
    if (countEl) {
      var allSystems = window.POUCHEN_SYSTEMS || [];
      countEl.textContent = allSystems.length + ' systems';
    }

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    var modal = document.getElementById('exportBookmarksModal');
    if (modal) {
      modal.hidden = true;
      document.body.style.overflow = '';
    }
  }

  function init() {
    if (typeof document === 'undefined' || !document.getElementById) return;
    // Open button in Gallery
    var btnExport = document.getElementById('btnExportBookmarks');
    if (btnExport) {
      btnExport.addEventListener('click', openModal);
    }

    // Modal Close buttons
    var btnClose = document.getElementById('bookmarkModalClose');
    var btnDone = document.getElementById('bookmarkModalDone');
    var modal = document.getElementById('exportBookmarksModal');

    if (btnClose) btnClose.addEventListener('click', closeModal);
    if (btnDone) btnDone.addEventListener('click', closeModal);

    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && !modal.hidden) {
        closeModal();
      }
    });

    // Browser tab buttons
    document.querySelectorAll('.browser-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var b = this.getAttribute('data-browser');
        if (b) setBrowser(b);
      });
    });

    // Download button
    var btnDownload = document.getElementById('btnDownloadBookmarks');
    if (btnDownload) {
      btnDownload.addEventListener('click', function () {
        var chkGroup = document.getElementById('chkGroupByCategory');
        var groupByCategory = chkGroup ? chkGroup.checked : true;
        downloadBookmarks({ groupByCategory: groupByCategory });

        // Show download success toast
        if (window.showToast) {
          window.showToast('Bookmarks downloaded successfully!');
        }
      });
    }
  }

  window.POUCHEN_BOOKMARKS = {
    openModal: openModal,
    closeModal: closeModal,
    setBrowser: setBrowser,
    generateNetscapeHtml: generateNetscapeHtml,
    downloadBookmarks: downloadBookmarks,
    getSystemsData: getSystemsData,
    init: init
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
