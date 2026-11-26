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
  var userModifiedSelection = false;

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
   * Ensures default categories are selected initially (not overriding explicit user choices)
   */
  function ensureCategoriesSelected(force) {
    if (userModifiedSelection && !force) return;
    var rawSystems = window.POUCHEN_SYSTEMS || [];
    var categories = window.POUCHEN_CATEGORIES || [];

    function isItCat(catId, catObj) {
      if (!catId) return false;
      var cid = String(catId).toLowerCase().trim();
      if (cid === 'it' || cid === 'it-team' || cid === 'it systems') return true;
      if (catObj && catObj.label) {
        var lbl = (catObj.label.en || catObj.label || '').toString().toLowerCase().trim();
        if (lbl === 'it' || lbl === 'it team' || lbl === 'it systems') return true;
      }
      return false;
    }

    categories.forEach(function (c) {
      if (c.id && c.id !== 'all' && !isItCat(c.id, c)) selectedCategories.add(c.id);
    });
    rawSystems.forEach(function (s) {
      if (s.category && s.category !== 'all' && !isItCat(s.category)) selectedCategories.add(s.category);
    });
  }

  /**
   * Retrieves clean systems data catalog filtered by category
   */
  function getSystemsData(filterCatIds) {
    var rawSystems = window.POUCHEN_SYSTEMS || [];
    var categories = window.POUCHEN_CATEGORIES || [];
    var lang = getLocale();
    var filterSet = (filterCatIds && filterCatIds.length > 0) ? new Set(filterCatIds) : null;

    var filtered = rawSystems.filter(function (sys) {
      if (!filterSet) return true;
      return filterSet.has(sys.category || 'other');
    });

    return {
      systems: filtered.map(function (sys) {
        var name = (sys.name && sys.name.en) || (sys.name && sys.name[lang]) || sys.id || 'System';
        var desc = (sys.description && (sys.description.en || sys.description[lang])) || '';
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
   * Conforms exactly to standard RFC format matching test.html:
   * Bookmarks bar -> PMA (Root) -> Category (Subfolder) -> System Links
   */
  function generateNetscapeHtml(options) {
    options = options || {};
    var mainFolder = (options.mainFolder || 'PMA').trim() || 'PMA';
    var groupByCategory = options.groupByCategory !== false;
    
    ensureCategoriesSelected();
    var catIds = (options.categories && options.categories.length > 0)
      ? options.categories
      : (selectedCategories.size > 0 ? Array.from(selectedCategories) : null);
    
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
      '    <DT><H3 ADD_DATE="' + timestamp + '" LAST_MODIFIED="0" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>',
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
            label: (cat.label && cat.label.en) || cat.id.toUpperCase(),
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
        });
        lines.push('            </DL><p>');
      });
    } else {
      // Flat list directly under mainFolder ('PMA')
      systems.forEach(function (s) {
        lines.push('            <DT><A HREF="' + escapeHtml(s.url) + '" ADD_DATE="' + timestamp + '">' + escapeHtml(s.name) + '</A>');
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
    ensureCategoriesSelected();

    var exportCats = (options.categories && options.categories.length > 0)
      ? options.categories
      : Array.from(selectedCategories);

    if (exportCats.length === 0) {
      if (window.showToast) {
        window.showToast('Please select at least one category to export bookmarks.');
      } else {
        alert('Please select at least one category to export bookmarks.');
      }
      return;
    }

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

    badge.textContent = 'Selected: ' + count + ' of ' + allSystems.length + ' systems';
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
   * Fallback categories catalog if data is loading
   */
  var FALLBACK_CATEGORIES = [
    { id: 'mes', label: { en: 'MES' } },
    { id: 'erp', label: { en: 'ERP' } },
    { id: 'quality', label: { en: 'Quality' } },
    { id: 'warehouse', label: { en: 'Warehouse' } },
    { id: 'reporting', label: { en: 'Reporting & BI' } },
    { id: 'collaboration', label: { en: 'Collaboration' } },
    { id: 'infrastructure', label: { en: 'Infrastructure & IT' } },
    { id: 'hr', label: { en: 'HR' } }
  ];

  /**
   * Renders the category selection cards in the standalone Bookmarks view
   * Displays all categories and lists all included systems (English only)
   */
  function renderCategories() {
    var grid = document.getElementById('bmCategoriesGrid');
    if (!grid) return;

    var categories = window.POUCHEN_CATEGORIES || [];
    var allSystems = window.POUCHEN_SYSTEMS || [];

    // If data loader already completed (or globals already have categories), render immediately
    if (window.POUCHEN_DATA_LOADED || categories.length > 1 || allSystems.length > 0) {
      ensureCategoriesSelected();
      var listToRender = categories.filter(function (c) { return c.id !== 'all'; }).length > 0
        ? categories
        : FALLBACK_CATEGORIES;
      _doRenderCategories(grid, listToRender, allSystems);
      return;
    }

    // Data not ready yet — show loading and trigger loadData
    if (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.loadData) {
      grid.innerHTML = '<div class="bm-loading-row"><span class="bm-loading-text">⏳ Loading categories...</span></div>';
      window.POUCHEN_DATA_MANAGER.loadData().then(function () {
        var cats2 = window.POUCHEN_CATEGORIES || [];
        var sys2 = window.POUCHEN_SYSTEMS || [];
        ensureCategoriesSelected();
        _doRenderCategories(grid, cats2.filter(function (c) { return c.id !== 'all'; }).length > 0 ? cats2 : FALLBACK_CATEGORIES, sys2);
        updateCountBadge();
      });
      return;
    }

    // Absolute fallback
    ensureCategoriesSelected();
    _doRenderCategories(grid, FALLBACK_CATEGORIES, allSystems);
  }

  function _doRenderCategories(grid, categories, allSystems) {
    var html = '';

    categories.forEach(function (cat) {
      if (cat.id === 'all') return;
      var catId = cat.id;
      var label = (cat.label && cat.label.en) || catId.toUpperCase();
      var catSystems = allSystems.filter(function (s) { return s.category === catId; });
      var isChecked = selectedCategories.has(catId);
      var icon = CAT_ICONS[catId] || '🏷️';

      var sysPillsHtml = '';
      if (catSystems.length > 0) {
        sysPillsHtml += '<div class="bm-cat-systems-list">';
        catSystems.forEach(function (s) {
          var sName = (s.name && s.name.en) || (typeof s.name === 'string' ? s.name : s.id);
          sysPillsHtml += '<span class="bm-cat-sys-item">' + escapeHtml(sName) + '</span>';
        });
        sysPillsHtml += '</div>';
      } else {
        sysPillsHtml += '<div class="bm-cat-systems-list empty"><span class="bm-cat-sys-empty">— No systems —</span></div>';
      }

      html += '<label class="bm-cat-card' + (isChecked ? ' checked' : '') + '" data-cat="' + escapeHtml(catId) + '">';
      html += '  <div class="bm-cat-card-header">';
      html += '    <input type="checkbox" class="bm-cat-chk" data-cat="' + escapeHtml(catId) + '"' + (isChecked ? ' checked' : '') + '>';
      html += '    <span class="bm-cat-icon">' + icon + '</span>';
      html += '    <span class="bm-cat-name">' + escapeHtml(label) + '</span>';
      html += '    <span class="bm-cat-count">' + catSystems.length + ' systems</span>';
      html += '  </div>';
      html += sysPillsHtml;
      html += '</label>';
    });

    grid.innerHTML = html;

    grid.querySelectorAll('.bm-cat-chk').forEach(function (chk) {
      chk.addEventListener('change', function () {
        userModifiedSelection = true;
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
   * Initializes screenshot zoom lightbox popup
   */
  function initScreenshotLightbox() {
    var modal = document.getElementById('bmImageModal');
    var modalImg = document.getElementById('bmLightboxImg');
    var modalCaption = document.getElementById('bmLightboxCaption');
    var closeBtn = document.getElementById('bmLightboxClose');
    var backdrop = document.getElementById('bmLightboxBackdrop');

    if (!modal) return;

    function openLightbox(src, alt) {
      if (modalImg) modalImg.src = src;
      if (modalCaption) modalCaption.textContent = alt || 'Import Guide Screenshot';
      modal.hidden = false;
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      modal.classList.remove('open');
      modal.hidden = true;
      if (modalImg) modalImg.src = '';
      document.body.style.overflow = '';
    }

    // Attach click to all step screenshots
    document.querySelectorAll('.bm-step-screenshot, .bm-screenshot-wrap').forEach(function (el) {
      el.style.cursor = 'zoom-in';
      el.addEventListener('click', function (e) {
        e.preventDefault();
        var img = this.tagName === 'IMG' ? this : this.querySelector('img');
        if (img && img.src) {
          openLightbox(img.src, img.alt);
        }
      });
    });

    // Close on click outside (backdrop or container)
    if (backdrop) {
      backdrop.addEventListener('click', closeLightbox);
    }
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.classList.contains('bm-lightbox-container')) {
        closeLightbox();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeLightbox);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) {
        closeLightbox();
      }
    });
  }

  /**
   * Initializes and renders the standalone Bookmarks view
   */
  function render() {
    renderCategories();
    updateCountBadge();
    initScreenshotLightbox();
  }

  /**
   * Initializes the Guide/SOP page lightbox
   */
  function initGuide() {
    initScreenshotLightbox();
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

    // "How to Import Guide (SOP)" button & Back link — navigate reliably
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      var btn = e.target.closest('#btnShowGuide');
      if (btn) {
        e.preventDefault();
        window.location.hash = '#/bookmarks-guide';
        return;
      }
      var backBtn = e.target.closest('#btnBackToExport');
      if (backBtn) {
        e.preventDefault();
        window.location.hash = '#/bookmarks';
      }
    });

    // Select All button
    var btnSelectAll = document.getElementById('bmBtnSelectAll');
    if (btnSelectAll) {
      btnSelectAll.addEventListener('click', function () {
        userModifiedSelection = true;
        ensureCategoriesSelected(true);
        renderCategories();
      });
    }

    // Clear All button
    var btnDeselectAll = document.getElementById('bmBtnDeselectAll');
    if (btnDeselectAll) {
      btnDeselectAll.addEventListener('click', function () {
        userModifiedSelection = true;
        selectedCategories.clear();
        renderCategories();
      });
    }

    // Main download button
    var btnDownload = document.getElementById('btnDownloadBookmarks');
    if (btnDownload) {
      btnDownload.addEventListener('click', function () {
        ensureCategoriesSelected();
        var folderInput = document.getElementById('bmMainFolderName');
        var mainFolder = folderInput ? (folderInput.value.trim() || 'PMA') : 'PMA';
        var chkGroup = document.getElementById('chkGroupByCategory');
        var groupByCategory = chkGroup ? chkGroup.checked : true;

        var exportCats = Array.from(selectedCategories);
        if (exportCats.length === 0) {
          if (window.showToast) {
            window.showToast('Please select at least one category to export bookmarks.');
          } else {
            alert('Please select at least one category to export bookmarks.');
          }
          return;
        }

        downloadBookmarks({
          mainFolder: mainFolder,
          categories: exportCats,
          groupByCategory: groupByCategory
        });

        if (window.showToast) {
          window.showToast(mainFolder + '_System_Bookmarks.html downloaded!');
        }
      });
    }

    initScreenshotLightbox();

    // Re-render on locale change if on bookmarks page
    window.addEventListener('pouchen:localechange', function () {
      var view = document.getElementById('view-bookmarks');
      if (view && !view.hidden) {
        render();
      }
    });

    // Re-render on data change
    window.addEventListener('pouchen:datachange', function () {
      ensureCategoriesSelected();
      var view = document.getElementById('view-bookmarks');
      if (view && !view.hidden) {
        render();
      }
    });
  }

  window.POUCHEN_BOOKMARKS = {
    render: render,
    initGuide: initGuide,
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
