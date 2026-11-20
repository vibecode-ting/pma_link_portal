/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Standalone Browser Bookmarks Exporter & Universal Guide
 *
 * Universal Netscape Bookmark File Standard (RFC-compliant)
 * Exports PMA_System_Bookmarks.html with Category selection
 */

(function () {
  'use strict';

  var selectedCategories = new Set();
  var isInitialized = false;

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
   * Retrieves clean systems data catalog filtered by category
   */
  function getSystemsData(filterCatIds) {
    var rawSystems = window.POUCHEN_SYSTEMS || [];
    var categories = window.POUCHEN_CATEGORIES || [];
    var lang = getLocale();
    var filterSet = filterCatIds ? new Set(filterCatIds) : null;

    var filtered = rawSystems.filter(function (sys) {
      if (!filterSet) return true;
      return filterSet.has(sys.category || 'other');
    });

    return {
      systems: filtered.map(function (sys) {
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
    var mainFolder = (options.mainFolder || 'PMA').trim() || 'PMA';
    var groupByCategory = options.groupByCategory !== false;
    var includeDesc = options.includeDesc !== false;
    var catIds = options.categories || (selectedCategories.size > 0 ? Array.from(selectedCategories) : null);
    var data = getSystemsData(catIds);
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
      '    <DT><H3 ADD_DATE="' + timestamp + '" LAST_MODIFIED="' + timestamp + '" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>',
      '    <DL><p>',
      '        <DT><H3 ADD_DATE="' + timestamp + '" LAST_MODIFIED="' + timestamp + '">' + escapeHtml(mainFolder) + '</H3>',
      '        <DL><p>'
    ];

    if (groupByCategory) {
      // Group systems by category into SUB folders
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

      // Output each populated category as a SUB folder under mainFolder ('PMA')
      Object.keys(catMap).forEach(function (catId) {
        var cat = catMap[catId];
        if (cat.systems.length === 0) return;

        lines.push('            <DT><H3 ADD_DATE="' + timestamp + '" LAST_MODIFIED="' + timestamp + '">' + escapeHtml(cat.label) + '</H3>');
        lines.push('            <DL><p>');
        cat.systems.forEach(function (s) {
          lines.push('                <DT><A HREF="' + escapeHtml(s.url) + '" ADD_DATE="' + timestamp + '">' + escapeHtml(s.name) + '</A>');
          if (includeDesc && s.description) {
            lines.push('                <DD>' + escapeHtml(s.description));
          }
        });
        lines.push('            </DL><p>');
      });
    } else {
      // Flat list directly under mainFolder ('PMA')
      systems.forEach(function (s) {
        lines.push('            <DT><A HREF="' + escapeHtml(s.url) + '" ADD_DATE="' + timestamp + '">' + escapeHtml(s.name) + '</A>');
        if (includeDesc && s.description) {
          lines.push('            <DD>' + escapeHtml(s.description));
        }
      });
    }

    lines.push('        </DL><p>');
    lines.push('    </DL><p>');
    lines.push('</DL><p>');

    return lines.join('\n');
  }

  /**
   * Triggers download of generated bookmark HTML
   */
  function downloadBookmarks(options) {
    options = options || {};
    var mainFolder = (options.mainFolder || 'PMA').trim() || 'PMA';
    var fileName = mainFolder.replace(/[^a-zA-Z0-9_-]/g, '_') + '_System_Bookmarks.html';
    var html = generateNetscapeHtml(options);
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  /**
   * Updates the selected systems count indicator badge
   */
  function updateCountBadge() {
    var badge = document.getElementById('bmSelectedCountBadge');
    if (!badge) return;
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var count = allSystems.filter(function (s) {
      return selectedCategories.has(s.category || 'other');
    }).length;

    badge.textContent = t('bookmarks.selectedCount', { count: count, total: allSystems.length });
  }

  /**
   * Category icons dictionary
   */
  var CAT_ICONS = {
    erp: '📊',
    mes: '🏭',
    quality: '✅',
    warehouse: '📦',
    hr: '👥',
    reporting: '📈',
    collaboration: '💬',
    infrastructure: '🖥️',
    other: '🔗'
  };

  /**
   * Renders the category selection cards in the standalone Bookmarks view
   */
  function renderCategories() {
    var grid = document.getElementById('bmCategoriesGrid');
    if (!grid) return;

    var categories = window.POUCHEN_CATEGORIES || [];
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var lang = getLocale();

    // Default select all if empty
    if (selectedCategories.size === 0 && !isInitialized) {
      categories.forEach(function (c) {
        if (c.id !== 'all') selectedCategories.add(c.id);
      });
      // also add any categories from systems
      allSystems.forEach(function (s) {
        if (s.category) selectedCategories.add(s.category);
      });
      isInitialized = true;
    }

    var html = '';
    categories.forEach(function (cat) {
      if (cat.id === 'all') return;
      var catId = cat.id;
      var label = (cat.label && (cat.label[lang] || cat.label.en)) || catId.toUpperCase();
      var count = allSystems.filter(function (s) { return s.category === catId; }).length;
      var isChecked = selectedCategories.has(catId);
      var icon = CAT_ICONS[catId] || '🏷️';

      html += '<label class="bm-cat-card' + (isChecked ? ' checked' : '') + '">';
      html += '  <input type="checkbox" class="bm-cat-chk" data-cat="' + escapeHtml(catId) + '"' + (isChecked ? ' checked' : '') + '>';
      html += '  <span class="bm-cat-icon">' + icon + '</span>';
      html += '  <span class="bm-cat-name">' + escapeHtml(label) + '</span>';
      html += '  <span class="bm-cat-count">' + count + '</span>';
      html += '</label>';
    });

    grid.innerHTML = html;

    // Attach listeners
    grid.querySelectorAll('.bm-cat-chk').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var catId = this.getAttribute('data-cat');
        var card = this.closest('.bm-cat-card');
        if (this.checked) {
          selectedCategories.add(catId);
          if (card) card.classList.add('checked');
        } else {
          selectedCategories.delete(catId);
          if (card) card.classList.remove('checked');
        }
        updateCountBadge();
      });
    });

    updateCountBadge();
  }

  /**
   * Initializes and renders the standalone Bookmarks view
   */
  function render() {
    renderCategories();
    updateCountBadge();
  }

  function init() {
    if (typeof document === 'undefined' || !document.getElementById) return;

    // Gallery button navigation to Bookmarks page
    var btnExport = document.getElementById('btnExportBookmarks');
    if (btnExport) {
      btnExport.addEventListener('click', function () {
        window.location.hash = '#/bookmarks';
      });
    }

    // Select All button
    var btnSelectAll = document.getElementById('bmBtnSelectAll');
    if (btnSelectAll) {
      btnSelectAll.addEventListener('click', function () {
        var categories = window.POUCHEN_CATEGORIES || [];
        var allSystems = window.POUCHEN_SYSTEMS || [];
        categories.forEach(function (c) { if (c.id !== 'all') selectedCategories.add(c.id); });
        allSystems.forEach(function (s) { if (s.category) selectedCategories.add(s.category); });
        renderCategories();
      });
    }

    // Clear All button
    var btnDeselectAll = document.getElementById('bmBtnDeselectAll');
    if (btnDeselectAll) {
      btnDeselectAll.addEventListener('click', function () {
        selectedCategories.clear();
        renderCategories();
      });
    }

    // Main download button
    var btnDownload = document.getElementById('btnDownloadBookmarks');
    if (btnDownload) {
      btnDownload.addEventListener('click', function () {
        var folderInput = document.getElementById('bmMainFolderName');
        var mainFolder = folderInput ? (folderInput.value.trim() || 'PMA') : 'PMA';
        var chkGroup = document.getElementById('chkGroupByCategory');
        var groupByCategory = chkGroup ? chkGroup.checked : true;
        var chkDesc = document.getElementById('chkIncludeDesc');
        var includeDesc = chkDesc ? chkDesc.checked : true;

        downloadBookmarks({
          mainFolder: mainFolder,
          categories: Array.from(selectedCategories),
          groupByCategory: groupByCategory,
          includeDesc: includeDesc
        });

        if (window.showToast) {
          window.showToast(mainFolder + '_System_Bookmarks.html downloaded successfully!');
        }
      });
    }

    // Re-render on locale change if on bookmarks page
    window.addEventListener('pouchen:localechange', function () {
      var view = document.getElementById('view-bookmarks');
      if (view && !view.hidden) {
        render();
      }
    });
  }

  window.POUCHEN_BOOKMARKS = {
    render: render,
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
