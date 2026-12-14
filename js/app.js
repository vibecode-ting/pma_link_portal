/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Main Application Orchestrator
 */

(function () {
  'use strict';

  var activeCategory = 'all';
  function getDefaultCategory() {
    return 'all';
  }

  var activeTags = new Set();
  var keepCatTagMode = false;
  var isMultiTagMode = false;
  var hideItHoverMode = true;
  var searchQuery = '';
  var currentDensity = 'l'; // Default L (4 cards)
  var currentViewMode = 'grid'; // 'grid' or 'list'
  var currentTeamClickMode = 'open'; // 'open' (default direct launch) or 'gallery' (filter in gallery)
  var currentTeamPlant = 'all'; // 'all' or specific plant like 'B150 ( PMA )'
  var urlStateTimer = null;

  var pinnedSystems = [];
  var cardOrder = [];

  try {
    var savedKeepCatTag = localStorage.getItem('pouchen.keep_cat_tag');
    if (savedKeepCatTag !== null) keepCatTagMode = savedKeepCatTag === 'true';
    var savedMultiTag = localStorage.getItem('pouchen.multi_tag');
    if (savedMultiTag !== null) isMultiTagMode = savedMultiTag === 'true';
    var savedHideHover = localStorage.getItem('pouchen.hide_it_hover');
    if (savedHideHover !== null) hideItHoverMode = savedHideHover === 'true';
    var savedD = localStorage.getItem('pouchen.density');
    if (savedD) currentDensity = savedD;
    var savedMode = localStorage.getItem('pouchen.team_click_mode');
    if (savedMode) currentTeamClickMode = savedMode;
    var savedView = localStorage.getItem('pouchen.view_mode');
    if (savedView) currentViewMode = savedView;
    var savedPins = localStorage.getItem('pouchen.pins');
    if (savedPins) pinnedSystems = JSON.parse(savedPins);
    var savedOrder = localStorage.getItem('pouchen.card_order');
    if (savedOrder) cardOrder = JSON.parse(savedOrder);
  } catch (e) {}

  var searchInput = document.getElementById('searchInput');
  var searchClear = document.getElementById('searchClear');
  var teamSearchInput = document.getElementById('teamSearchInput');
  var teamSearchClear = document.getElementById('teamSearchClear');
  var categorySelectEl = document.getElementById('categorySelect');
  var tagChipsEl = document.getElementById('tagChips');
  var chkKeepCatTagEl = document.getElementById('chkKeepCatTag');
  var chkMultiTagEl = document.getElementById('chkMultiTag');
  var chkHideItHoverEl = document.getElementById('chkHideItHover');
  var clearFiltersBtn = document.getElementById('clearFilters');
  var emptyClearBtn = document.getElementById('emptyClear');
  var cardGridEl = document.getElementById('cardGrid');
  var tableViewWrapEl = document.getElementById('tableViewWrap');
  var tableBodyEl = document.getElementById('tableBody');
  var emptyStateEl = document.getElementById('emptyState');
  var resultCountEl = document.getElementById('resultCount');
  var navToggleBtn = document.getElementById('navToggle');
  var mobileNavEl = document.getElementById('mobileNav');
  var btnViewGrid = document.getElementById('btnViewGrid');
  var btnViewList = document.getElementById('btnViewList');
  var densityButtons = document.querySelectorAll('.density-btn');

  function t(key, vars) {
    return window.POUCHEN_I18N ? window.POUCHEN_I18N.t(key, vars) : key;
  }

  function getLocale() {
    return window.POUCHEN_I18N ? window.POUCHEN_I18N.getLocale() : 'en';
  }

  // System SVG Fallback Sprites
  var ICONS = {
    erp: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/><rect x="2" y="3" width="20" height="18" rx="3"/></svg>',
    mes: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 20h20M5 20V8l5 4V8l5 4V4h4v16"/></svg>',
    quality: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    warehouse: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
    hr: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    reporting: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
    collaboration: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    infrastructure: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>',
    compliance: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    default: '<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>'
  };

  var DEFAULT_SYSTEM_ICON = 'assets/icons/system.png';

  function getFallbackSystemIconSrc() {
    return (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.resolveIconSrc)
      ? window.POUCHEN_DATA_MANAGER.resolveIconSrc(DEFAULT_SYSTEM_ICON)
      : DEFAULT_SYSTEM_ICON;
  }

  window.POUCHEN_ON_SYS_ICON_ERR = function (imgEl) {
    if (!imgEl || imgEl.dataset.fallbackApplied === '1') {
      if (imgEl) imgEl.style.display = 'none';
      return;
    }
    imgEl.dataset.fallbackApplied = '1';
    var fb = getFallbackSystemIconSrc();
    imgEl.src = fb;
    if (imgEl.previousElementSibling && imgEl.previousElementSibling.classList && imgEl.previousElementSibling.classList.contains('card-thumb-bg')) {
      imgEl.previousElementSibling.dataset.fallbackApplied = '1';
      imgEl.previousElementSibling.src = fb;
    }
  };

  /**
   * Render System Icon — smart blur: only blur if image is NOT 2:1 aspect ratio
   * Falls back to assets/icons/system.png when unassigned or if image fails to load.
   */
  function renderSystemIcon(iconPath) {
    var cleanPath = (iconPath && typeof iconPath === 'string') ? iconPath.trim() : '';
    var isImage = Boolean(cleanPath) && (
      cleanPath.indexOf('/') !== -1 ||
      cleanPath.indexOf('.') !== -1 ||
      cleanPath.indexOf('http') === 0 ||
      cleanPath.indexOf('data:') === 0
    );
    var targetPath = isImage ? cleanPath : DEFAULT_SYSTEM_ICON;
    var resolvedPath = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.resolveIconSrc)
      ? window.POUCHEN_DATA_MANAGER.resolveIconSrc(targetPath)
      : targetPath;
    var escapedSrc = escapeHtml(resolvedPath);
    return '<div class="card-thumb-wrapper">' +
      '<img src="' + escapedSrc + '" class="card-thumb-bg" aria-hidden="true" onerror="window.POUCHEN_ON_SYS_ICON_ERR&&window.POUCHEN_ON_SYS_ICON_ERR(this)">' +
      '<img src="' + escapedSrc + '" class="card-thumb-img" alt="logo" loading="lazy"' +
      ' onload="(function(img){if(img.closest&&img.closest(\'.table-icon-wrap\')){img.style.objectFit=\'contain\';return;}var r=img.naturalWidth/img.naturalHeight;var bg=img.previousSibling;if(bg){if(r>=1.7&&r<=2.3){bg.style.display=\'none\';img.style.objectFit=\'cover\';}else{bg.style.display=\'\';img.style.objectFit=\'contain\';}};})(this)"' +
      ' onerror="window.POUCHEN_ON_SYS_ICON_ERR&&window.POUCHEN_ON_SYS_ICON_ERR(this)">' +
      '</div>';
  }

  function formatMetaTimestamp(isoStr) {
    if (!isoStr) return '';
    try {
      var d = new Date(isoStr);
      if (isNaN(d.getTime())) return String(isoStr);
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    } catch (e) {
      return String(isoStr);
    }
  }

  function sortListBySerial(list, keepAllFirst) {
    return (list || []).map(function (item, idx) {
      return { item: item, idx: idx };
    }).sort(function (a, b) {
      if (keepAllFirst) {
        if (a.item.id === 'all' && b.item.id !== 'all') return -1;
        if (b.item.id === 'all' && a.item.id !== 'all') return 1;
      }
      var sa = (a.item && a.item.serial !== undefined && a.item.serial !== null && a.item.serial !== '')
        ? Number(a.item.serial) : (a.idx + (keepAllFirst ? 0 : 1));
      var sb = (b.item && b.item.serial !== undefined && b.item.serial !== null && b.item.serial !== '')
        ? Number(b.item.serial) : (b.idx + (keepAllFirst ? 0 : 1));
      if (!isFinite(sa)) sa = a.idx + 1;
      if (!isFinite(sb)) sb = b.idx + 1;
      return (sa - sb) || (a.idx - b.idx);
    }).map(function (entry) { return entry.item; });
  }

  /* Update Footer Version & About Released Badge from meta.json */
  function syncHeaderMeta() {
    var fv = document.getElementById('footerVersion');
    var av = document.getElementById('aboutVersionBadge');
    var avVal = document.getElementById('aboutVersionValue');
    if (!fv && !av && !avVal) return;
    var meta = window.POUCHEN_META || {};
    var ver = meta.version || '1.1.0';
    var displayVer = /^\d/.test(ver) ? ('v' + ver) : ver;
    var formattedTs = formatMetaTimestamp(meta.updatedAt);
    var oneLineTip = 'Released Version: ' + displayVer + (formattedTs ? ' · Last Updated: ' + formattedTs : '');
    if (fv) {
      fv.textContent = 'ver:' + ver;
      fv.title = oneLineTip;
    }
    if (avVal) avVal.textContent = displayVer;
    if (av) av.title = oneLineTip;
  }

  /* Render Category Dropdown (Live from categories.json, EN label + counts) */
  function renderCategoryDropdown() {
    if (!categorySelectEl) categorySelectEl = document.getElementById('categorySelect');
    if (!categorySelectEl) return;
    var categories = sortListBySerial(window.POUCHEN_CATEGORIES || [], true);
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var totalCount = allSystems.filter(function (s) { return !s.hideFromAll; }).length;
    var html = '';

    var isAllSelected = activeCategory === 'all';
    html += '<option value="all"' + (isAllSelected ? ' selected' : '') + '>Categories: ALL (' + totalCount + ')</option>';

    categories.forEach(function (cat) {
      if (cat.id === 'all') return;
      var isSelected = activeCategory === cat.id;
      var label = (cat.label && cat.label.en) || (typeof cat.label === 'string' ? cat.label : '') || cat.id.toUpperCase();
      var count = allSystems.filter(function (s) { return !s.hideFromAll && s.category === cat.id; }).length;
      html += '<option value="' + cat.id + '"' + (isSelected ? ' selected' : '') + '>' +
        escapeHtml(label.toUpperCase()) + ' (' + count + ')' +
        '</option>';
    });

    categorySelectEl.innerHTML = html;
  }

  function updateTagTabActiveStates() {
    if (!tagChipsEl) return;
    var isAllActive = activeTags.size === 0;
    tagChipsEl.querySelectorAll('.tag-tab').forEach(function (btn) {
      var tagId = btn.getAttribute('data-tag');
      var isAct = (tagId === 'all') ? isAllActive : activeTags.has(tagId);
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
  }

  function applyTagSelection(tagId) {
    if (tagId === 'all') {
      activeTags.clear();
    } else if (!isMultiTagMode) {
      if (activeTags.has(tagId)) {
        activeTags.clear();
      } else {
        activeTags.clear();
        activeTags.add(tagId);
      }
    } else {
      if (activeTags.has(tagId)) {
        activeTags.delete(tagId);
      } else {
        activeTags.add(tagId);
      }
    }
  }

  function syncKeepCatTagUI() {
    if (!chkKeepCatTagEl) chkKeepCatTagEl = document.getElementById('chkKeepCatTag');
    if (!chkKeepCatTagEl) return;
    chkKeepCatTagEl.checked = keepCatTagMode;
    chkKeepCatTagEl.onchange = function () {
      keepCatTagMode = !!this.checked;
      try { localStorage.setItem('pouchen.keep_cat_tag', keepCatTagMode ? 'true' : 'false'); } catch (e) {}
    };
  }

  function syncMultiTagUI() {
    if (!chkMultiTagEl) chkMultiTagEl = document.getElementById('chkMultiTag');
    if (tagChipsEl) {
      tagChipsEl.classList.toggle('is-multi-tag', isMultiTagMode);
    }
    if (!chkMultiTagEl) return;
    chkMultiTagEl.checked = isMultiTagMode;
    chkMultiTagEl.onchange = function () {
      isMultiTagMode = !!this.checked;
      try { localStorage.setItem('pouchen.multi_tag', isMultiTagMode ? 'true' : 'false'); } catch (e) {}
      if (tagChipsEl) {
        tagChipsEl.classList.toggle('is-multi-tag', isMultiTagMode);
      }
      if (!isMultiTagMode && activeTags.size > 1) {
        var firstTag = activeTags.values().next().value;
        activeTags.clear();
        if (firstTag) activeTags.add(firstTag);
        updateTagTabActiveStates();
        updateGallery();
        syncUrlState();
      }
      if (window.requestAnimationFrame) {
        window.requestAnimationFrame(applyTagRowsCap);
      } else {
        applyTagRowsCap();
      }
    };
  }

  function syncHideItHoverUI() {
    if (!chkHideItHoverEl) chkHideItHoverEl = document.getElementById('chkHideItHover');
    if (chkHideItHoverEl) {
      chkHideItHoverEl.checked = hideItHoverMode;
      chkHideItHoverEl.onchange = function () {
        hideItHoverMode = !!this.checked;
        try { localStorage.setItem('pouchen.hide_it_hover', hideItHoverMode ? 'true' : 'false'); } catch (e) {}
        if (cardGridEl) {
          cardGridEl.classList.toggle('hide-it-hover', hideItHoverMode);
        }
      };
    }
    if (cardGridEl) {
      cardGridEl.classList.toggle('hide-it-hover', hideItHoverMode);
    }
  }

  var tagsBarExpanded = false;

  function formatMoreTagsLabel(count) {
    var txt = t('gallery.tagsMore', { count: count });
    return (txt && txt !== 'gallery.tagsMore') ? txt : ('+' + count + ' more');
  }

  function formatLessTagsLabel() {
    var txt = t('gallery.tagsLess');
    return (txt && txt !== 'gallery.tagsLess') ? txt : 'Show less';
  }

  function applyTagRowsCap() {
    if (!tagChipsEl) return;
    var oldToggle = tagChipsEl.querySelector('.tag-more-toggle');
    if (oldToggle && oldToggle.parentNode) oldToggle.parentNode.removeChild(oldToggle);

    var btns = Array.prototype.slice.call(tagChipsEl.querySelectorAll('.tag-tab'));
    if (btns.length === 0) return;

    btns.forEach(function (b) {
      b.hidden = false;
      b.style.minWidth = '';
      b.style.width = '';
    });

    // Determine distinct row top offsets inside flex-wrap container
    var rowTops = [];
    btns.forEach(function (b) {
      var top = b.offsetTop;
      if (rowTops.length === 0 || Math.abs(top - rowTops[rowTops.length - 1]) > 4) {
        rowTops.push(top);
      }
    });

    if (rowTops.length <= 2) {
      tagsBarExpanded = false;
      return;
    }

    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'tag-more-toggle';

    if (tagsBarExpanded) {
      toggleBtn.setAttribute('data-expanded', 'true');
      toggleBtn.textContent = formatLessTagsLabel();
      toggleBtn.addEventListener('click', function () {
        tagsBarExpanded = false;
        applyTagRowsCap();
      });
      tagChipsEl.appendChild(toggleBtn);
      return;
    }

    var maxSecondRowTop = rowTops[1] + 4;
    var visibleBtns = [];
    var hiddenBtns = [];

    btns.forEach(function (b) {
      if (b.offsetTop <= maxSecondRowTop) {
        visibleBtns.push(b);
      } else {
        b.hidden = true;
        hiddenBtns.push(b);
      }
    });

    if (hiddenBtns.length === 0) return;

    // Auto-expand if an active filter tag sits beyond Row 2 so selection stays visible
    if (hiddenBtns.some(function (b) { return b.classList.contains('active'); })) {
      tagsBarExpanded = true;
      btns.forEach(function (b) { b.hidden = false; });
      toggleBtn.setAttribute('data-expanded', 'true');
      toggleBtn.textContent = formatLessTagsLabel();
      toggleBtn.addEventListener('click', function () {
        tagsBarExpanded = false;
        applyTagRowsCap();
      });
      tagChipsEl.appendChild(toggleBtn);
      return;
    }

    toggleBtn.setAttribute('data-expanded', 'false');
    toggleBtn.textContent = formatMoreTagsLabel(hiddenBtns.length);
    toggleBtn.addEventListener('click', function () {
      tagsBarExpanded = true;
      applyTagRowsCap();
    });

    tagChipsEl.insertBefore(toggleBtn, hiddenBtns[0]);

    // Ensure the +N more button itself fits on row 2 without wrapping to row 3
    while (toggleBtn.offsetTop > maxSecondRowTop && visibleBtns.length > 1) {
      var candidate = visibleBtns.pop();
      candidate.hidden = true;
      hiddenBtns.unshift(candidate);
      toggleBtn.textContent = formatMoreTagsLabel(hiddenBtns.length);
      tagChipsEl.insertBefore(toggleBtn, candidate);
    }
  }

  /* Render Tag Filter Tabs — stable rectangular toggle buttons */
  function renderTagTabs() {
    if (!tagChipsEl) tagChipsEl = document.getElementById('tagChips');
    if (!tagChipsEl) return;
    var tags = sortListBySerial(window.POUCHEN_TAGS || [], false);
    var isAllActive = activeTags.size === 0;
    var html = '';

    html += '<button type="button" class="tag-tab' + (isAllActive ? ' active' : '') + '" data-tag="all" aria-pressed="' + (isAllActive ? 'true' : 'false') + '">';
    html += '<span class="tag-label">ALL</span>';
    html += '</button>';

    tags.forEach(function (tag) {
      var isSelected = activeTags.has(tag.id);
      var label = (tag.label && tag.label.en) || (typeof tag.label === 'string' ? tag.label : '') || tag.id.toUpperCase();

      html += '<button type="button" class="tag-tab' + (isSelected ? ' active' : '') + '" data-tag="' + tag.id + '" aria-pressed="' + (isSelected ? 'true' : 'false') + '">';
      html += '<span class="tag-label">' + escapeHtml(label.toUpperCase()) + '</span>';
      html += '</button>';
    });

    tagChipsEl.classList.toggle('is-multi-tag', isMultiTagMode);
    tagChipsEl.innerHTML = html;

    applyTagRowsCap();
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(applyTagRowsCap);
    }

    tagChipsEl.querySelectorAll('.tag-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tagId = this.getAttribute('data-tag');
        if (!keepCatTagMode) {
          activeCategory = 'all';
          if (categorySelectEl) categorySelectEl.value = 'all';
        }
        applyTagSelection(tagId);
        updateTagTabActiveStates();
        updateGallery();
        syncUrlState();
      });
    });
    renderBorderLegends();
  }

  /* Density & View Mode Setup (Default 6 Cards in Grid View) */
  function applyDensity(density) {
    currentDensity = 'm';
    try { localStorage.setItem('pouchen.density', 'm'); } catch (e) {}
    if (cardGridEl) {
      cardGridEl.classList.remove('density-s', 'density-l', 'cols-3', 'cols-4', 'cols-6');
      cardGridEl.classList.add('density-m', 'cols-5');
    }
    return;
    currentDensity = 's';
    try {
      localStorage.setItem('pouchen.density', 's');
    } catch (e) {}

    if (cardGridEl) {
      cardGridEl.classList.remove('density-m', 'density-l', 'cols-3', 'cols-4', 'cols-5');
      cardGridEl.classList.add('density-s', 'cols-6');
    }
  }

  function applyViewMode(mode) {
    currentViewMode = mode === 'list' ? 'list' : 'grid';
    try {
      localStorage.setItem('pouchen.view_mode', currentViewMode);
    } catch (e) {}

    if (btnViewGrid && btnViewList) {
      btnViewGrid.classList.toggle('active', currentViewMode === 'grid');
      btnViewGrid.setAttribute('aria-pressed', currentViewMode === 'grid' ? 'true' : 'false');
      btnViewList.classList.toggle('active', currentViewMode === 'list');
      btnViewList.setAttribute('aria-pressed', currentViewMode === 'list' ? 'true' : 'false');
    }

    var densityGroup = document.getElementById('densitySwitch');
    if (densityGroup) {
      densityGroup.style.display = currentViewMode === 'grid' ? 'inline-flex' : 'none';
    }

    if (cardGridEl && tableViewWrapEl) {
      if (currentViewMode === 'list') {
        cardGridEl.hidden = true;
        cardGridEl.style.display = 'none';
        tableViewWrapEl.hidden = false;
        tableViewWrapEl.style.display = 'block';
      } else {
        cardGridEl.hidden = false;
        cardGridEl.style.display = 'grid';
        tableViewWrapEl.hidden = true;
        tableViewWrapEl.style.display = 'none';
      }
    }

    updateGallery();
  }

  /* Comprehensive Filter Catalog (Super Fast In-Memory) */
  function resolveMember(mId, localTeam) {
    if (!mId) return null;
    localTeam = localTeam || window.POUCHEN_TEAM || [];
    var curArea = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.getCurrentArea)
      ? window.POUCHEN_DATA_MANAGER.getCurrentArea()
      : 'MM';
    var found = localTeam.find(function (m) { return m.id === mId; });
    if (found) {
      return found.area ? found : Object.assign({}, found, { area: curArea });
    }
    if (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.getAllRegionMembers) {
      var all = window.POUCHEN_DATA_MANAGER.getAllRegionMembers();
      return all.find(function (m) { return m.id === mId; }) || null;
    }
    return null;
  }

  function buildMemberTeamRoute(member, sys) {
    if (!member || !member.id) return '#/team';
    var curArea = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.getCurrentArea)
      ? String(window.POUCHEN_DATA_MANAGER.getCurrentArea() || 'MM').toUpperCase()
      : 'MM';
    var memberArea = String(member.area || curArea).toUpperCase();
    var useAreaPrefix = !!(sys && sys.crossRegion) || (memberArea !== curArea);
    if (useAreaPrefix) {
      return '#/team?member=' + encodeURIComponent(memberArea.toLowerCase()) + '/' + encodeURIComponent(member.id);
    }
    return '#/team?member=' + encodeURIComponent(member.id);
  }

  function getFilteredSystems() {
    var list = window.POUCHEN_SYSTEMS || [];
    var teamList = window.POUCHEN_TEAM || [];
    var q = searchQuery.trim().toLowerCase();

    return list.filter(function (sys) {
      if (sys.hideFromAll && activeTags.size === 0) return false;
      // 1. Category match
      if (activeCategory !== 'all' && sys.category !== activeCategory) {
        return false;
      }

      // 2. Tags match (must contain all active tags)
      if (activeTags.size > 0) {
        var sysTags = sys.tags || [];
        var allMatched = true;
        activeTags.forEach(function (t) {
          if (sysTags.indexOf(t) === -1) {
            allMatched = false;
          }
        });
        if (!allMatched) return false;
      }

      // 3. Instant Search across Name, Category, Tags, Description, URL, Support Member
      if (q) {
        var handler = resolveMember(sys.handledBy, teamList);
        var handlerName = handler ? (handler.name + ' ' + (handler.nickname || '')).toLowerCase() : '';

        var nameEn = (sys.name && sys.name.en) ? sys.name.en.toLowerCase() : '';
        var nameMy = (sys.name && sys.name.my) ? sys.name.my.toLowerCase() : '';
        var nameTw = (sys.name && sys.name['zh-TW']) ? sys.name['zh-TW'].toLowerCase() : '';

        var catStr = (sys.category || '').toLowerCase();
        var tagsStr = (sys.tags || []).join(' ').toLowerCase();
        var urlStr = (sys.url || '').toLowerCase();
        var idStr = (sys.id || '').toLowerCase();

        var matches = nameEn.indexOf(q) !== -1 ||
          nameMy.indexOf(q) !== -1 ||
          nameTw.indexOf(q) !== -1 ||
          catStr.indexOf(q) !== -1 ||
          tagsStr.indexOf(q) !== -1 ||
          urlStr.indexOf(q) !== -1 ||
          idStr.indexOf(q) !== -1 ||
          handlerName.indexOf(q) !== -1;

        if (!matches) return false;
      }

      return true;
    });
  }

  function buildCardItDetailsHtml(name, allTags, handler, backupItems, isBackFace, sys) {
    var html = '';
    html += '    <div class="hover-head' + (isBackFace ? ' card-back-head' : '') + '">';
    html += '      <span class="hover-sys-name">' + escapeHtml(name) + '</span>';
    if (isBackFace) {
      html += '      <button type="button" class="card-flip-back-btn" title="Flip back" aria-label="Flip back">↺</button>';
    }
    html += '    </div>';
    if (allTags.length > 0) {
      html += '    <div class="hover-tags-row">';
      allTags.forEach(function (tagId) {
        html += '<span class="hover-tag-pill">' + escapeHtml(tagId.toUpperCase()) + '</span>';
      });
      html += '    </div>';
    }

    var hasAnyoneAssigned = !!handler || backupItems.length > 0;
    if (!hasAnyoneAssigned) {
      var unassignedMsg = t('card.unassigned');
      if (!unassignedMsg || unassignedMsg === 'card.unassigned') unassignedMsg = 'No specific person has been assigned responsibility for this system.';
      html += '    <div class="hover-unassigned-notice">' + escapeHtml(unassignedMsg) + '</div>';
      return html;
    }

    html += '    <div class="hover-info-block">';
    if (handler) {
      var hName = handler.name || handler.nickname || '';
      var hExt = handler.extension ? handler.extension.replace(/^Ext\.?\s*:?\s*/i, '').trim() : '';
      var hMobile = handler.mobile ? handler.mobile.trim() : '';
      var hEmail = handler.email ? handler.email.trim() : '';

      html += '      <div class="hover-main-block">';
      if (isBackFace && handler.id) {
        var teamHref = buildMemberTeamRoute(handler, sys);
        html += '        <div class="hover-main-title-row">';
        html += '          <span class="hover-main-title">Main Support IT</span>';
        html += '          <a href="' + escapeHtml(teamHref) + '" class="back-team-link" title="View ' + escapeHtml(hName) + ' in IT Team">Team ↗</a>';
        html += '        </div>';
      } else {
        html += '        <div class="hover-main-title">Main Support IT</div>';
      }
      html += '        <div class="hover-main-name">' + escapeHtml(hName) + '</div>';

      var mainOneLineParts = [];
      if (hExt) mainOneLineParts.push('Ext: ' + hExt);
      if (hMobile) mainOneLineParts.push(hMobile);
      if (mainOneLineParts.length > 0) {
        var mainPhoneLine = mainOneLineParts.join(' · ');
        html += '        <div class="hover-main-contact hover-contact-oneline" title="' + escapeHtml(mainPhoneLine) + '">' + escapeHtml(mainPhoneLine) + '</div>';
      }
      if (hEmail) {
        html += '        <div class="hover-main-contact hover-contact-email" title="' + escapeHtml(hEmail) + '">' + escapeHtml(hEmail) + '</div>';
      }
      html += '      </div>';
    }

    if (backupItems.length > 0) {
      var backupLinesHtml = '';
      backupItems.forEach(function (b) {
        var bParts = [];
        if (b.ext) bParts.push('Ext: ' + b.ext);
        if (b.mobile) bParts.push(b.mobile);
        var bPhoneLine = bParts.join(' · ');
        backupLinesHtml += '<div class="hover-backup-entry">';
        backupLinesHtml += '  <div class="hover-backup-line hover-backup-name">' + escapeHtml(b.name) + '</div>';
        if (bPhoneLine) {
          backupLinesHtml += '  <div class="hover-backup-line hover-contact-oneline" title="' + escapeHtml(bPhoneLine) + '">' + escapeHtml(bPhoneLine) + '</div>';
        }
        backupLinesHtml += '</div>';
      });
      html += '      <div class="hover-backup-block">';
      html += '        <div class="hover-backup-title">Backup Support IT</div>';
      html += '        <div class="hover-backup-items">' + backupLinesHtml + '</div>';
      html += '      </div>';
    }
    html += '    </div>';
    return html;
  }

  function normalizeHexColor(val) {
    var s = String(val || '').trim();
    if (!s || s.toLowerCase() === 'none' || s.toLowerCase() === 'null') return '';
    if (s.charAt(0) !== '#' && /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(s)) s = '#' + s;
    return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(s) ? s.toLowerCase() : '';
  }

  function hexToRgba(hex, alpha) {
    var clean = normalizeHexColor(hex).slice(1);
    if (!clean) return 'rgba(59, 130, 246, ' + alpha + ')';
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var num = parseInt(clean, 16);
    var r = (num >> 16) & 255;
    var g = (num >> 8) & 255;
    var b = num & 255;
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
  }

  function getTagBorderConfig(tag) {
    if (!tag || !tag.id) return null;
    var idLow = String(tag.id).toLowerCase();
    var hasExplicit = tag.borderColor !== undefined || tag.borderPx !== undefined;
    var col = normalizeHexColor(tag.borderColor);
    var px = parseInt(String(tag.borderPx || 0), 10) || 0;
    if (!hasExplicit) {
      if (idLow === 'prd') { col = '#10b981'; px = 2; }
      else if (idLow === 'qas') { col = '#f59e0b'; px = 2; }
    }
    if (!col || px <= 0) return null;
    return { color: col, px: Math.min(12, Math.max(1, px)) };
  }

  function renderBorderLegends() {
    var wrap = document.getElementById('galleryBorderLegends');
    if (!wrap) return;
    var tags = sortListBySerial(window.POUCHEN_TAGS || [], false);
    var itemsHtml = '';
    var hasCustomBorder = false;
    tags.forEach(function (tg) {
      var cfg = getTagBorderConfig(tg);
      if (!cfg) return;
      hasCustomBorder = true;
      var labelEn = ((tg.label && tg.label.en) || tg.id || '').toUpperCase();
      var swWidth = Math.min(4, Math.max(1, cfg.px));
      var text = labelEn + ' (' + cfg.px + 'px)';
      itemsHtml += '<span class="border-legend-item" title="' + escapeHtml(labelEn + ' border: ' + cfg.px + 'px ' + cfg.color) + '">' +
        '<span class="legend-swatch" style="border-color:' + escapeHtml(cfg.color) + ';border-width:' + swWidth + 'px;background:' + escapeHtml(hexToRgba(cfg.color, 0.14)) + ';" aria-hidden="true"></span>' +
        '<span>' + escapeHtml(text) + '</span>' +
        '</span>';
    });
    if (!hasCustomBorder) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      return;
    }
    wrap.hidden = false;
    var normTxt = t('gallery.legend.normal');
    if (!normTxt || normTxt === 'gallery.legend.normal') normTxt = 'Normal';
    itemsHtml += '<span class="border-legend-item" title="Standard / Other systems display a neutral border">' +
      '<span class="legend-swatch is-normal" aria-hidden="true"></span>' +
      '<span>' + escapeHtml(normTxt) + '</span>' +
      '</span>';
    wrap.innerHTML = itemsHtml;
  }

  /* Render Gallery (Grid and Table Views) */
  function updateGallery(options) {
    options = options || {};
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var teamList = window.POUCHEN_TEAM || [];
    var lang = getLocale();

    var filtered = sortListBySerial(getFilteredSystems(), false);

    try {
      var storedOrder = localStorage.getItem('pouchen.card_order');
      cardOrder = storedOrder ? JSON.parse(storedOrder) : [];
    } catch (e) {}

    // Apply custom card order (intersect saved order with filtered)
    if (cardOrder.length > 0) {
      filtered.sort(function (a, b) {
        var ai = cardOrder.indexOf(a.id);
        var bi = cardOrder.indexOf(b.id);
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      });
    }

    // Pinned systems float to top
    if (pinnedSystems.length > 0) {
      filtered.sort(function (a, b) {
        var ap = pinnedSystems.indexOf(a.id) !== -1 ? 0 : 1;
        var bp = pinnedSystems.indexOf(b.id) !== -1 ? 0 : 1;
        return ap - bp;
      });
    }

    var hasFilters = activeCategory !== 'all' || activeTags.size > 0 || searchQuery.trim() !== '';

    if (clearFiltersBtn) {
      clearFiltersBtn.hidden = !hasFilters;
    }

    if (resultCountEl) {
      resultCountEl.classList.toggle('is-filtered', hasFilters);
      if (hasFilters) {
        resultCountEl.innerHTML =
          '<span class="result-count-num">' + filtered.length + '</span>' +
          '<span class="result-count-sep">/</span>' +
          '<span class="result-count-total">' + allSystems.length + '</span>' +
          '<span class="result-count-label">systems</span>';
      } else {
        resultCountEl.innerHTML =
          '<span class="result-count-num">' + allSystems.length + '</span>' +
          '<span class="result-count-label">systems total</span>';
      }
    }

    if (emptyStateEl) {
      if (filtered.length === 0) {
        if (cardGridEl) {
          cardGridEl.innerHTML = '';
          cardGridEl.style.display = 'none';
        }
        if (tableBodyEl) tableBodyEl.innerHTML = '';
        if (tableViewWrapEl) {
          tableViewWrapEl.hidden = true;
          tableViewWrapEl.style.display = 'none';
        }
        emptyStateEl.hidden = false;
        return;
      } else {
        emptyStateEl.hidden = true;
      }
    }

    if (currentViewMode === 'list') {
      if (cardGridEl) {
        cardGridEl.hidden = true;
        cardGridEl.style.display = 'none';
      }
      if (tableViewWrapEl) {
        tableViewWrapEl.hidden = false;
        tableViewWrapEl.style.display = 'block';
      }
    } else {
      if (cardGridEl) {
        cardGridEl.hidden = false;
        cardGridEl.style.display = 'grid';
      }
      if (tableViewWrapEl) {
        tableViewWrapEl.hidden = true;
        tableViewWrapEl.style.display = 'none';
      }
    }

    // 1. Render Grid Cards
    if (cardGridEl) {
      var tagBorderMap = {};
      (window.POUCHEN_TAGS || []).forEach(function (tg) {
        var cfg = getTagBorderConfig(tg);
        if (cfg) tagBorderMap[String(tg.id).toLowerCase()] = cfg;
      });

      var gridHtml = '';

      filtered.forEach(function (sys) {
        var name = (sys.name && sys.name.en) || sys.id;
        var catLabel = (sys.category || 'OTHER').toUpperCase();
        var statusKey = 'status.' + (sys.status || 'active');
        var statusClass = 'badge-' + (sys.status || 'active');

        var handler = resolveMember(sys.handledBy, teamList);

        // Clean truncated URL display
        var displayUrl = (sys.url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
        if (displayUrl.length > 28) displayUrl = displayUrl.slice(0, 26) + '…';

        // Tag pills for top-right of header row (max 2 visible, +N overflow badge)
        var tagsHtml = '';
        var allTags = sys.tags || [];
        var visibleTags = allTags.slice(0, 2);
        var overflowCount = allTags.length - visibleTags.length;
        visibleTags.forEach(function (tagId) {
          var tagLabel = tagId.toUpperCase();
          tagsHtml += '<button type="button" class="card-tag-pill" data-tag="' + tagId + '" title="Filter: ' + escapeHtml(tagLabel) + '">' + escapeHtml(tagLabel) + '</button>';
        });
        if (overflowCount > 0) {
          var allTagLabels = allTags.map(function(t) { return t.toUpperCase(); }).join(', ');
          tagsHtml += '<span class="card-tag-overflow" title="' + escapeHtml(allTagLabels) + '">+' + overflowCount + '</span>';
        }

        // Dynamic tag-based border color & width (QAS -> PRD -> first configured tag -> default)
        var lowerTags = allTags.map(function (t) { return (t || '').toLowerCase(); });
        var matchedBorder = null;
        if (lowerTags.indexOf('qas') !== -1 && tagBorderMap.qas) {
          matchedBorder = tagBorderMap.qas;
        } else if (lowerTags.indexOf('prd') !== -1 && tagBorderMap.prd) {
          matchedBorder = tagBorderMap.prd;
        } else {
          for (var ti = 0; ti < lowerTags.length; ti++) {
            if (tagBorderMap[lowerTags[ti]]) {
              matchedBorder = tagBorderMap[lowerTags[ti]];
              break;
            }
          }
        }
        var borderClass = matchedBorder ? ' card-border-custom' : ' card-border-default';
        var borderStyleAttr = matchedBorder
          ? ' style="--card-tag-border-color:' + escapeHtml(matchedBorder.color) + ';--card-tag-border-width:' + matchedBorder.px + 'px;--card-tag-border-glow:' + escapeHtml(hexToRgba(matchedBorder.color, 0.34)) + ';"'
          : '';

        // Main Card (role=button, clickable to launch URL on front face)
        var isPinned = pinnedSystems.indexOf(sys.id) !== -1;
        var pinnedCardClass = isPinned ? ' pinned-card' : '';
        gridHtml += '<article class="system-card' + pinnedCardClass + borderClass + '"' + borderStyleAttr + ' data-id="' + sys.id + '" data-url="' + escapeHtml(sys.url) + '" role="button" tabindex="0" title="' + escapeHtml(name) + '">';
        gridHtml += '  <div class="system-card-inner">';
        gridHtml += '    <div class="card-face card-front-face">';

        // Pinned: show gold star at top-RIGHT corner (always visible when pinned)
        if (isPinned) {
          gridHtml += '      <span class="card-pinned-indicator" title="Pinned to top" aria-hidden="true">⭐</span>';
        }

        // Pin/Star button: top-RIGHT, only shown on hover
        gridHtml += '      <button type="button" class="card-pin-btn' + (isPinned ? ' pinned' : '') + '" data-id="' + sys.id + '" title="' + (isPinned ? 'Unpin' : 'Pin to top') + '" aria-label="' + (isPinned ? 'Unpin' : 'Pin to top') + '"><span class="pin-star-icon">' + (isPinned ? '⭐' : '☆') + '</span></button>';

        // 1. TOP HEADER ROW: Category Badge on Left, Tag Pills on Right
        gridHtml += '      <div class="card-header-bar">';
        gridHtml += '        <div style="display:flex;align-items:center;gap:4px;">';
        gridHtml += '          <span class="card-cat-badge">' + escapeHtml(catLabel) + '</span>';
        if (sys.crossRegion) {
          gridHtml += '          <span class="badge badge-cross-region" title="Cross Region IT Support Enabled">🌐 Region</span>';
        }
        gridHtml += '        </div>';
        if (tagsHtml) {
          gridHtml += '        <div class="card-tag-pills-wrap">' + tagsHtml + '</div>';
        }
        gridHtml += '      </div>';

        // 2. HERO LOGO BOX
        gridHtml += '      <div class="card-hero-icon" aria-hidden="true">' + renderSystemIcon(sys.icon) + '</div>';

        // 3. CARD INFO: Title, URL, System IT flip button (no duplicate QAS badges)
        gridHtml += '      <div class="card-info">';
        gridHtml += '        <h2 class="card-title" title="' + escapeHtml(name) + '">' + escapeHtml(name) + '</h2>';
        gridHtml += '        <div class="card-url-row">';
        gridHtml += '          <span class="status-dot status-dot-' + (sys.status || 'active') + '" title="' + escapeHtml(t(statusKey)) + '"></span>';
        gridHtml += '          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/></svg>';
        gridHtml += '          <span class="card-url-text" title="' + escapeHtml(sys.url) + '">' + escapeHtml(displayUrl) + '</span>';
        gridHtml += '        </div>';

        // Resolve backup members upfront for both hover overlay & back face
        var backupItems = [];
        if (sys.backupBy && Array.isArray(sys.backupBy)) {
          sys.backupBy.forEach(function (bId) {
            var bm = resolveMember(bId, teamList);
            if (bm) {
              var bmName = bm.name || bm.nickname || bId;
              var curBarea = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
              if (bm.area && bm.area !== curBarea) {
                bmName = '[' + bm.area + '] ' + bmName;
              }
              var bmExt = bm.extension ? bm.extension.replace(/^Ext\.?\s*:?\s*/i, '').trim() : '';
              var bmMobile = bm.mobile ? bm.mobile.trim() : '';
              backupItems.push({ name: bmName, ext: bmExt, mobile: bmMobile });
            } else if (bId) {
              backupItems.push({ name: bId, ext: '', mobile: '' });
            }
          });
        }

        // System IT area button — clicking flips the card to view Main/Backup Support & Full Tags
        if (handler) {
          var handlerName = handler.nickname || handler.name.split(' ')[0];
          var curArea = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
          if (handler.area && handler.area !== curArea) {
            handlerName = '[' + handler.area + '] ' + handlerName;
          }
          var handlerExt = handler.extension ? handler.extension.replace(/^Ext\.?\s*:?\s*/i, '') : '';
          var itLabel = t('card.systemIt', { name: handlerName });
          if (itLabel === 'card.systemIt') itLabel = 'System IT : ' + handlerName;

          gridHtml += '        <div class="card-handler-row">';
          gridHtml += '          <button type="button" class="card-handler-chip lead card-flip-trigger" data-handler-id="' + escapeHtml(handler.id) + '" title="Click to flip card &amp; view IT support details">';
          gridHtml += '            <span class="chip-name">' + escapeHtml(itLabel) + '</span>';
          if (handlerExt) {
            gridHtml += '            <span class="chip-ext">(' + escapeHtml(handlerExt) + ')</span>';
          }
          gridHtml += '          </button>';
          gridHtml += '        </div>';
        } else {
          gridHtml += '        <div class="card-handler-row">';
          gridHtml += '          <button type="button" class="card-handler-chip card-flip-trigger card-handler-unassigned" title="Click to flip card &amp; view full tags / support info">';
          gridHtml += '            <span class="chip-name">System IT : —</span>';
          gridHtml += '          </button>';
          gridHtml += '        </div>';
        }

        gridHtml += '      </div>'; // End card-info

        // 4. HOVER OVERLAY (Active only when #chkHideItHover is unchecked)
        gridHtml += '      <div class="card-hover-overlay" aria-hidden="true">';
        gridHtml += buildCardItDetailsHtml(name, allTags, handler, backupItems, false, sys);
        gridHtml += '      </div>';

        gridHtml += '    </div>'; // End card-front-face

        // 5. BACK FACE (Shown when System IT area button is clicked to flip)
        gridHtml += '    <div class="card-face card-back-face" aria-hidden="true">';
        gridHtml += buildCardItDetailsHtml(name, allTags, handler, backupItems, true, sys);
        gridHtml += '    </div>';

        gridHtml += '  </div>'; // End system-card-inner
        gridHtml += '</article>';
      });

      cardGridEl.innerHTML = gridHtml;
      syncHideItHoverUI();

      // Card click → open URL on front face (ignore when flipped or clicking interactive chips/tags/pin)
      cardGridEl.querySelectorAll('.system-card').forEach(function (card) {
        card.addEventListener('click', function (e) {
          var sel = window.getSelection ? window.getSelection().toString() : '';
          if (sel || e.target.closest('.card-tag-pill') || e.target.closest('.card-handler-chip') || e.target.closest('.card-flip-trigger') || e.target.closest('.card-flip-back-btn') || e.target.closest('.back-team-link') || e.target.closest('.hover-support-link') || e.target.closest('a') || e.target.closest('.card-pin-btn')) {
            return;
          }
          if (this.classList.contains('is-flipped')) {
            return;
          }
          var url = this.getAttribute('data-url');
          if (url) window.open(url, '_blank', 'noopener,noreferrer');
        });
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && this.classList.contains('is-flipped')) {
            e.preventDefault();
            this.classList.remove('is-flipped');
            return;
          }
          if (e.key === 'Enter' || e.key === ' ') {
            if (e.target.closest('.card-tag-pill') || e.target.closest('.card-handler-chip') || e.target.closest('.card-flip-trigger') || e.target.closest('.card-flip-back-btn') || e.target.closest('.card-pin-btn')) return;
            if (this.classList.contains('is-flipped')) return;
            e.preventDefault();
            var url = this.getAttribute('data-url');
            if (url) window.open(url, '_blank', 'noopener,noreferrer');
          }
        });
      });

      // System IT button click → flip card to show backside
      cardGridEl.querySelectorAll('.card-flip-trigger').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var card = this.closest('.system-card');
          if (card) {
            card.classList.add('is-flipped');
            var backFace = card.querySelector('.card-back-face');
            if (backFace) backFace.setAttribute('aria-hidden', 'false');
          }
        });
      });

      // Backside flip-back button click (or back header click) → flip back to front
      cardGridEl.querySelectorAll('.card-flip-back-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var card = this.closest('.system-card');
          if (card) {
            card.classList.remove('is-flipped');
            var backFace = card.querySelector('.card-back-face');
            if (backFace) backFace.setAttribute('aria-hidden', 'true');
          }
        });
      });

      // Backside Team profile link
      cardGridEl.querySelectorAll('.back-team-link').forEach(function (lnk) {
        lnk.addEventListener('click', function (e) {
          e.stopPropagation();
        });
      });

      // Pin button click handlers (grid)
      cardGridEl.querySelectorAll('.card-pin-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var sysId = this.getAttribute('data-id');
          var idx = pinnedSystems.indexOf(sysId);
          if (idx !== -1) {
            pinnedSystems.splice(idx, 1);
          } else {
            pinnedSystems.push(sysId);
          }
          try { localStorage.setItem('pouchen.pins', JSON.stringify(pinnedSystems)); } catch (ex) {}
          updateGallery();
        });
      });

      // Init drag & drop
      initCardDragDrop();

      // Tag pill click filter (respects Multi-Tag checkbox)
      cardGridEl.querySelectorAll('.card-tag-pill').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var tagId = this.getAttribute('data-tag');
          if (tagId) {
            if (!keepCatTagMode) {
              activeCategory = 'all';
              if (categorySelectEl) categorySelectEl.value = 'all';
            }
            if (!isMultiTagMode) {
              activeTags.clear();
            }
            activeTags.add(tagId);
            updateTagTabActiveStates();
            updateGallery();
            syncUrlState();
          }
        });
      });
    }

    // 2. Render Table / List View
    if (tableBodyEl) {
      var tableHtml = '';

      filtered.forEach(function (sys) {
        var name = (sys.name && sys.name.en) || sys.id;
        var statusKey = 'status.' + (sys.status || 'active');
        var statusClass = 'badge-' + (sys.status || 'active');
        var catLabel = (sys.category || 'OTHER').toUpperCase();
        var isPinned = pinnedSystems.indexOf(sys.id) !== -1;

        var handler = resolveMember(sys.handledBy, teamList);

        tableHtml += '<tr data-id="' + sys.id + '">';
        tableHtml += '  <td class="table-pin-col"><button type="button" class="table-pin-btn' + (isPinned ? ' pinned' : '') + '" data-id="' + sys.id + '" title="' + (isPinned ? 'Unpin' : 'Pin to top') + '">' + (isPinned ? '⭐' : '☆') + '</button></td>';
        tableHtml += '  <td class="table-icon-cell"><div class="table-icon-wrap">' + renderSystemIcon(sys.icon) + '</div></td>';
        tableHtml += '  <td class="table-name-cell"><div class="table-name-top"><a href="' + escapeHtml(sys.url) + '" target="_blank" rel="noopener noreferrer" class="table-sys-name" title="Open ' + escapeHtml(name) + '">' + escapeHtml(name) + ' ↗</a></div><div class="table-sys-url" title="' + escapeHtml(sys.url) + '"><span class="status-dot status-dot-' + (sys.status || 'active') + '" title="' + t(statusKey) + '"></span><span class="table-url-text">' + escapeHtml(sys.url) + '</span></div></td>';
        tableHtml += '  <td><span class="card-category">' + escapeHtml(catLabel) + '</span>' + (sys.crossRegion ? ' <span class="badge badge-cross-region" style="font-size:0.65rem;" title="Cross Region IT Support">🌐 Region</span>' : '') + '</td>';
        // Description hidden from list view per user request
        tableHtml += '  <td>';
        (sys.tags || []).forEach(function (tagId) {
          tableHtml += '<span class="table-tag-pill">' + escapeHtml(tagId.toUpperCase()) + '</span> ';
        });
        tableHtml += '  </td>';
        tableHtml += '  <td>';
        if (handler) {
          var handlerName = handler.nickname || handler.name.split(' ')[0];
          var curArea = window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM';
          if (handler.area && handler.area !== curArea) {
            handlerName = '[' + handler.area + '] ' + handlerName;
          }
          var handlerExt = handler.extension ? handler.extension.replace('Ext. ', '').replace('Ext: ', '') : '';
          var itLabel = t('card.systemIt', { name: handlerName });
          if (itLabel === 'card.systemIt') itLabel = 'System IT : ' + handlerName;
          var tableTeamHref = buildMemberTeamRoute(handler, sys);
          tableHtml += '<a href="' + escapeHtml(tableTeamHref) + '" class="table-handler-pill lead" title="System IT: ' + escapeHtml(handler.name) + '" onclick="event.stopPropagation(); window.location.hash=\'' + escapeHtml(tableTeamHref) + '\';">' + escapeHtml(itLabel) + (handlerExt ? ' (' + escapeHtml(handlerExt) + ')' : '') + '</a>';
        } else {
          tableHtml += '<span style="opacity:0.4; font-size:0.78rem;">—</span>';
        }
        tableHtml += '  </td>';
        tableHtml += '  <td><span class="badge ' + statusClass + '">' + t(statusKey) + '</span></td>';
        tableHtml += '</tr>';
      });

      tableBodyEl.innerHTML = tableHtml;

      // Size each list-view icon container to 80% of its own row's height while keeping full aspect ratio
      if (tableViewWrapEl && !tableViewWrapEl.hidden && window.requestAnimationFrame) {
        window.requestAnimationFrame(function () {
          tableBodyEl.querySelectorAll('tr').forEach(function (tr) {
            var wrap = tr.querySelector('.table-icon-wrap');
            if (!wrap) return;
            wrap.style.height = '28px';
            var rowH = tr.getBoundingClientRect().height;
            if (rowH > 0) {
              wrap.style.height = Math.max(32, Math.round(rowH * 0.8)) + 'px';
            } else {
              wrap.style.height = '';
            }
          });
        });
      }

      // Table pin button click handler
      tableBodyEl.querySelectorAll('.table-pin-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var sysId = this.getAttribute('data-id');
          var idx = pinnedSystems.indexOf(sysId);
          if (idx !== -1) {
            pinnedSystems.splice(idx, 1);
          } else {
            pinnedSystems.push(sysId);
          }
          try { localStorage.setItem('pouchen.pins', JSON.stringify(pinnedSystems)); } catch (ex) {}
          updateGallery();
        });
      });

      // Init table drag & drop for resorting in list view
      initTableDragDrop();
    }
  }

  /* Native HTML5 Drag and Drop Table Row Reordering with LocalStorage Persistence */
  function initTableDragDrop() {
    if (!tableBodyEl) return;
    var rows = tableBodyEl.querySelectorAll('tr[data-id]');
    var draggedRow = null;

    rows.forEach(function (row) {
      row.setAttribute('draggable', 'true');

      row.addEventListener('dragstart', function (e) {
        if (e.target.closest('a') || e.target.closest('button')) {
          e.preventDefault();
          return;
        }
        draggedRow = this;
        this.classList.add('row-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', this.getAttribute('data-id') || '');
      });

      row.addEventListener('dragend', function () {
        this.classList.remove('row-dragging');
        rows.forEach(function (r) { r.classList.remove('row-drag-over'); });
        draggedRow = null;
      });

      row.addEventListener('dragover', function (e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (this !== draggedRow) {
          this.classList.add('row-drag-over');
        }
      });

      row.addEventListener('dragleave', function () {
        this.classList.remove('row-drag-over');
      });

      row.addEventListener('drop', function (e) {
        e.preventDefault();
        this.classList.remove('row-drag-over');
        if (!draggedRow || draggedRow === this) return;

        var draggedId = draggedRow.getAttribute('data-id');
        var targetId = this.getAttribute('data-id');

        var currentIds = Array.from(tableBodyEl.querySelectorAll('tr[data-id]')).map(function (r) {
          return r.getAttribute('data-id');
        });

        var fromIdx = currentIds.indexOf(draggedId);
        var toIdx = currentIds.indexOf(targetId);

        if (fromIdx !== -1 && toIdx !== -1) {
          currentIds.splice(fromIdx, 1);
          currentIds.splice(toIdx, 0, draggedId);
          cardOrder = currentIds;
          try {
            localStorage.setItem('pouchen.card_order', JSON.stringify(cardOrder));
          } catch (ex) {}
          updateGallery();
        }
      });
    });
  }

  /* Native HTML5 Drag and Drop Card Reordering with LocalStorage Persistence */
  function initCardDragDrop() {
    if (!cardGridEl) return;
    var cards = cardGridEl.querySelectorAll('.system-card');
    var draggedCard = null;

    cards.forEach(function (card) {
      card.setAttribute('draggable', 'true');

      card.addEventListener('dragstart', function (e) {
        if (this.classList.contains('is-flipped') || e.target.closest('.card-tag-pill') || e.target.closest('.card-handler-chip') || e.target.closest('.card-flip-trigger') || e.target.closest('.card-flip-back-btn') || e.target.closest('.card-pin-btn') || e.target.closest('a')) {
          e.preventDefault();
          return;
        }
        draggedCard = this;
        this.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', this.getAttribute('data-id') || '');
      });

      card.addEventListener('dragend', function () {
        this.classList.remove('dragging');
        cards.forEach(function (c) { c.classList.remove('drag-over'); });
        draggedCard = null;
      });

      card.addEventListener('dragover', function (e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (this !== draggedCard) {
          this.classList.add('drag-over');
        }
      });

      card.addEventListener('dragleave', function () {
        this.classList.remove('drag-over');
      });

      card.addEventListener('drop', function (e) {
        e.preventDefault();
        this.classList.remove('drag-over');
        if (!draggedCard || draggedCard === this) return;

        var draggedId = draggedCard.getAttribute('data-id');
        var targetId = this.getAttribute('data-id');

        var currentCards = Array.from(cardGridEl.querySelectorAll('.system-card')).map(function (c) {
          return c.getAttribute('data-id');
        });

        var fromIdx = currentCards.indexOf(draggedId);
        var toIdx = currentCards.indexOf(targetId);

        if (fromIdx !== -1 && toIdx !== -1) {
          currentCards.splice(fromIdx, 1);
          currentCards.splice(toIdx, 0, draggedId);
          cardOrder = currentCards;
          try {
            localStorage.setItem('pouchen.card_order', JSON.stringify(cardOrder));
          } catch (ex) {}
          updateGallery();
        }
      });
    });
  }

  /* Universal Toast Notification */
  function showToast(message, duration) {
    duration = duration || 2500;
    var region = document.getElementById('toastRegion');
    if (!region) return;
    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    region.appendChild(toast);
    setTimeout(function () {
      toast.classList.add('show');
    }, 10);
    setTimeout(function () {
      toast.classList.remove('show');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, duration);
  }
  window.showToast = showToast;

  function escapeHtml(str) {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* Clear all filters */
  function clearAllFilters() {
    activeCategory = 'all';
    activeTags.clear();
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    if (searchClear) searchClear.hidden = true;
    if (categorySelectEl) categorySelectEl.value = 'all';
    renderCategoryDropdown();
    updateTagTabActiveStates();
    updateGallery();
    syncUrlState();
  }

  /* Deep Link URL State Synchronization (Debounced to guarantee 0ms lag!) */
  function syncUrlState() {
    clearTimeout(urlStateTimer);
    urlStateTimer = setTimeout(function () {
      var route = getActiveRoute();
      if (route !== 'gallery') return;

      var params = [];
      if (activeCategory !== 'all') {
        params.push('cat=' + encodeURIComponent(activeCategory));
      }
      if (activeTags.size > 0) {
        params.push('tags=' + encodeURIComponent(Array.from(activeTags).join(',')));
      }
      if (searchQuery.trim()) {
        params.push('q=' + encodeURIComponent(searchQuery.trim()));
      }

      var hash = '#/gallery' + (params.length > 0 ? '?' + params.join('&') : '');
      if (window.location.hash !== hash) {
        history.replaceState(null, '', hash);
      }
    }, 250);
  }

  function readUrlState() {
    activeTags.clear();
    searchQuery = '';
    var rawHash = window.location.hash || '#/gallery';
    var qIndex = rawHash.indexOf('?');
    if (qIndex === -1) {
      activeCategory = getDefaultCategory();
      return;
    }

    var queryString = rawHash.slice(qIndex + 1);
    var searchParams = new URLSearchParams(queryString);

    var cat = searchParams.get('cat');
    activeCategory = cat ? cat : getDefaultCategory();

    var tags = searchParams.get('tags');
    if (tags) {
      tags.split(',').forEach(function (t) {
        if (t.trim()) activeTags.add(t.trim());
      });
      if (activeTags.size > 1) {
        isMultiTagMode = true;
        if (chkMultiTagEl) chkMultiTagEl.checked = true;
      }
      if (activeCategory !== 'all' && activeTags.size > 0) {
        keepCatTagMode = true;
        if (chkKeepCatTagEl) chkKeepCatTagEl.checked = true;
      }
    }

    var q = searchParams.get('q');
    if (q) {
      searchQuery = q;
      if (searchInput) {
        searchInput.value = q;
        if (searchClear) searchClear.hidden = false;
      }
    }
  }

  /* Routing (Cleanly handles query strings & direct URLs) */
  function getActiveRoute() {
    var searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has('member') || searchParams.get('route') === 'team') return 'team';
    if (window.location.pathname.indexOf('/team') !== -1) return 'team';

    var rawHash = window.location.hash || '#/gallery';
    var hash = rawHash.split('?')[0];
    if (hash.indexOf('#/team') === 0 || hash.indexOf('#team') === 0) return 'team';
    if (hash.indexOf('#/feedback') === 0 || hash.indexOf('#feedback') === 0) return 'feedback';
    if (hash.indexOf('#/about') === 0 || hash.indexOf('#about') === 0) return 'about';
    if (hash.indexOf('#/admin') === 0 || hash.indexOf('#admin') === 0) return 'admin';
    if (hash.indexOf('#/tutorial') === 0 || hash.indexOf('#tutorial') === 0) return 'tutorial';
    if (hash.indexOf('#/bookmarks-guide') === 0) return 'bookmarks-guide';
    if (hash.indexOf('#/bookmarks') === 0 || hash.indexOf('#bookmarks') === 0) return 'bookmarks';
    return 'gallery';
  }

  function getTeamMemberParam() {
    var rawHash = window.location.hash || '';
    var qIndex = rawHash.indexOf('?');
    if (qIndex !== -1) {
      var hashParams = new URLSearchParams(rawHash.slice(qIndex + 1));
      var m = hashParams.get('member');
      if (m) return m.trim();
      var q = hashParams.get('q');
      if (q) return q.trim();
    }
    var searchParams = new URLSearchParams(window.location.search);
    var sm = searchParams.get('member');
    if (sm) return sm.trim();
    var sq = searchParams.get('q');
    if (sq) return sq.trim();
    return '';
  }

  function getTeamPlantParam() {
    var rawHash = window.location.hash || '';
    var qIndex = rawHash.indexOf('?');
    if (qIndex !== -1) {
      var hashParams = new URLSearchParams(rawHash.slice(qIndex + 1));
      var p = hashParams.get('plant');
      if (p) return p.trim();
    }
    return '';
  }

  function getTeamAreaParam() {
    var rawHash = window.location.hash || '';
    var qIndex = rawHash.indexOf('?');
    if (qIndex !== -1) {
      var a = new URLSearchParams(rawHash.slice(qIndex + 1)).get('area');
      if (a) return a.trim().toUpperCase();
    }
    var sa = new URLSearchParams(window.location.search).get('area');
    return sa ? sa.trim().toUpperCase() : '';
  }

  /* Smart Member Finder Matcher */
  function matchMember(member, query, allSystems) {
    if (!query) return true;
    var q = query.trim().toLowerCase();
    if (!q) return true;

    // 1. Employee ID / User ID / SSO (exact or partial)
    var id = (member.id || '').toLowerCase();
    if (id === q || id.indexOf(q) !== -1) return true;

    // 2. Name & Nickname
    var name = (member.name || '').toLowerCase();
    var nickname = (member.nickname || '').toLowerCase();
    if (name.indexOf(q) !== -1 || nickname.indexOf(q) !== -1) return true;

    // 3. Email & SSO prefix
    var email = (member.email || '').toLowerCase();
    var emailPrefix = email.split('@')[0];
    if (email.indexOf(q) !== -1 || emailPrefix.indexOf(q) !== -1) return true;

    // 4. Phone / Mobile (digits & formatted)
    var mobile = (member.mobile || '').toLowerCase();
    var mobileDigits = mobile.replace(/\D/g, '');
    var queryDigits = q.replace(/\D/g, '');
    if (mobile.indexOf(q) !== -1) return true;
    if (queryDigits.length >= 3 && mobileDigits.indexOf(queryDigits) !== -1) return true;

    // 5. Extension (digits & formatted)
    var ext = (member.extension || '').toLowerCase();
    var extDigits = ext.replace(/\D/g, '');
    if (ext.indexOf(q) !== -1) return true;
    if (queryDigits.length >= 3 && extDigits.indexOf(queryDigits) !== -1) return true;

    // 6. Factory / Plant & Website
    var plant = (member.plant || '').toLowerCase();
    if (plant.indexOf(q) !== -1) return true;
    var website = (member.website || '').toLowerCase();
    if (website.indexOf(q) !== -1) return true;

    // 7. Systems (Main & Backup — both member metadata and visible systems catalog assignments)
    var allSys = (member.mainSystems || []).concat(member.backupSystems || []);
    if (Array.isArray(allSystems)) {
      allSystems.forEach(function (s) {
        if (!s || s.hideFromMemberCard) return;
        var isAssigned = s.handledBy === member.id || (Array.isArray(s.backupBy) && s.backupBy.indexOf(member.id) !== -1);
        if (isAssigned) {
          var sName = (s.name && s.name.en) || (typeof s.name === 'string' ? s.name : '') || s.id;
          if (sName) allSys.push(sName);
          if (s.id) allSys.push(s.id);
        }
      });
    }
    if (allSys.some(function (s) { return String(s || '').toLowerCase().indexOf(q) !== -1; })) return true;

    return false;
  }

  var teamSearchQuery = '';
  var teamUrlTimer = null;

  function syncTeamUrlState() {
    clearTimeout(teamUrlTimer);
    teamUrlTimer = setTimeout(function () {
      var route = getActiveRoute();
      if (route !== 'team') return;
      var q = teamSearchQuery.trim();
      var hash = '#/team' + (q ? '?member=' + encodeURIComponent(q) : '');
      if (window.location.hash !== hash) {
        history.replaceState(null, '', hash);
      }
    }, 250);
  }

  function clearTeamFilter() {
    teamSearchQuery = '';
    currentTeamPlant = 'all';
    if (teamSearchInput) {
      teamSearchInput.value = '';
      if (teamSearchClear) teamSearchClear.hidden = true;
    }
    if (searchInput && getActiveRoute() === 'team') {
      searchInput.value = '';
      if (searchClear) searchClear.hidden = true;
    }
    if (window.location.hash.indexOf('?') !== -1) {
      history.pushState(null, '', '#/team');
    } else if (new URLSearchParams(window.location.search).has('member')) {
      history.pushState(null, '', window.location.pathname + '#/team');
    }
    renderTeamView();
  }

  function getSystemIconEmoji(name) {
    var n = (name || '').toLowerCase();
    if (n.indexOf('shoe') !== -1 && n.indexOf('mes') !== -1) return '👟';
    if (n.indexOf('sole') !== -1 && n.indexOf('mes') !== -1) return '🏭';
    if (n.indexOf('mps') !== -1) return '⚙️';
    if (n.indexOf('report') !== -1 || n.indexOf('legacy') !== -1) return '📄';
    if (n.indexOf('meeting') !== -1 || n.indexOf('iis') !== -1) return '👥';
    if (n.indexOf('dashboard') !== -1) return '📊';
    if (n.indexOf('grafana') !== -1) return '🌀';
    if (n.indexOf('serp') !== -1 || n.indexOf('erp') !== -1) return '🌐';
    if (n.indexOf('sd') !== -1 || n.indexOf('shipping') !== -1) return '📦';
    if (n.indexOf('first sale') !== -1) return '🛒';
    if (n.indexOf('b2b') !== -1) return '🤝';
    if (n.indexOf('icutting') !== -1) return '✂️';
    if (n.indexOf('wms') !== -1) return '🏬';
    if (n.indexOf('qmgt') !== -1 || n.indexOf('quality') !== -1) return '🛡️';
    return '🔹';
  }

  /* Crisp Inline SVG Flags (Zero Text, 100% Platform Independent) */
  function getLanguageBadge(code) {
    var c = (code || '').toUpperCase();
    if (c === 'EN') {
      return '<span class="ocp-flag-badge" title="English">' +
        '<svg class="flag-svg" viewBox="0 0 60 30" width="22" height="14" aria-hidden="true">' +
        '<clipPath id="uk-clip"><path d="M0 0v30h60V0z"/></clipPath>' +
        '<g clip-path="url(#uk-clip)">' +
        '<path d="M0 0v30h60V0z" fill="#012169"/>' +
        '<path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/>' +
        '<path d="M0 0l60 30m0-30L0 30" stroke="#C8102E" stroke-width="4"/>' +
        '<path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/>' +
        '<path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/>' +
        '</g></svg>' +
        '</span>';
    }
    if (c === 'MM') {
      return '<span class="ocp-flag-badge" title="Burmese (Myanmar)">' +
        '<svg class="flag-svg" viewBox="0 0 60 36" width="22" height="14" aria-hidden="true">' +
        '<rect width="60" height="12" fill="#FECB00"/>' +
        '<rect y="12" width="60" height="12" fill="#34B233"/>' +
        '<rect y="24" width="60" height="12" fill="#EA2839"/>' +
        '<polygon points="30,6 33.7,17.4 45.7,17.4 36,24.4 39.7,35.8 30,28.8 20.3,35.8 24,24.4 14.3,17.4 26.3,17.4" fill="#fff"/>' +
        '</svg>' +
        '</span>';
    }
    if (c === 'TW' || c === 'ZH') {
      return '<span class="ocp-flag-badge" title="Traditional Chinese (Taiwan)">' +
        '<svg class="flag-svg" viewBox="0 0 60 40" width="22" height="14" aria-hidden="true">' +
        '<rect width="60" height="40" fill="#FE0000"/>' +
        '<rect width="30" height="20" fill="#000095"/>' +
        '<circle cx="15" cy="10" r="4.5" fill="#fff"/>' +
        '<circle cx="15" cy="10" r="3.7" fill="#000095"/>' +
        '<circle cx="15" cy="10" r="3" fill="#fff"/>' +
        '</svg>' +
        '</span>';
    }
    if (c === 'VI' || c === 'VN') {
      return '<span class="ocp-flag-badge" title="Vietnamese">' +
        '<svg class="flag-svg" viewBox="0 0 60 40" width="22" height="14" aria-hidden="true">' +
        '<rect width="60" height="40" fill="#DA251D"/>' +
        '<polygon points="30,8 33.5,18.8 44.8,18.8 35.6,25.4 39.1,36.2 30,29.5 20.9,36.2 24.4,25.4 15.2,18.8 26.5,18.8" fill="#FFFF00"/>' +
        '</svg>' +
        '</span>';
    }
    return '';
  }

  /* Lucide Icons Helper (Exact lucide-react SVG geometry & attributes) */
  function lucideIcon(name, size, extraClass) {
    var sz = size || 14;
    var cls = 'lucide lucide-' + name + (extraClass ? ' ' + extraClass : '');
    var attr = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + cls + '" aria-hidden="true"';
    switch (name) {
      case 'phone':
        return '<svg ' + attr + '><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
      case 'mail':
        return '<svg ' + attr + '><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>';
      case 'message-square':
        return '<svg ' + attr + '><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
      case 'globe':
        return '<svg ' + attr + '><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';
      case 'shield':
        return '<svg ' + attr + '><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>';
      case 'users':
        return '<svg ' + attr + '><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
      case 'search':
        return '<svg ' + attr + '><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
      case 'arrow-up-right':
        return '<svg ' + attr + '><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>';
      case 'maximize-2':
        return '<svg ' + attr + '><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';
      default:
        return '';
    }
  }

  function normalizeWebsiteUrl(rawUrl) {
    var s = String(rawUrl || '').trim();
    if (!s || /^javascript:/i.test(s) || /^data:/i.test(s)) return '';
    if (!/^https?:\/\//i.test(s)) {
      s = 'https://' + s.replace(/^\/+/, '');
    }
    return s;
  }

  function formatWebsiteLabel(href) {
    return String(href || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  }

  function adjustColorBrightness(hex, percent) {
    hex = (hex || '#0b6bcb').replace(/^#/, '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var num = parseInt(hex, 16);
    if (isNaN(num)) return '#0369a1';
    var r = (num >> 16) + Math.round(255 * (percent / 100));
    var g = ((num >> 8) & 0x00FF) + Math.round(255 * (percent / 100));
    var b = (num & 0x0000FF) + Math.round(255 * (percent / 100));
    r = Math.min(255, Math.max(0, r));
    g = Math.min(255, Math.max(0, g));
    b = Math.min(255, Math.max(0, b));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function setupTeamClickModeToggle() {
    var btnOpen = document.getElementById('btnModeOpen');
    var btnGallery = document.getElementById('btnModeGallery');
    if (!btnOpen || !btnGallery) return;

    btnOpen.classList.toggle('active', currentTeamClickMode === 'open');
    btnGallery.classList.toggle('active', currentTeamClickMode === 'gallery');

    btnOpen.onclick = function () {
      currentTeamClickMode = 'open';
      try { localStorage.setItem('pouchen.team_click_mode', 'open'); } catch (e) {}
      btnOpen.classList.add('active');
      btnGallery.classList.remove('active');
      renderTeamView();
    };

    btnGallery.onclick = function () {
      currentTeamClickMode = 'gallery';
      try { localStorage.setItem('pouchen.team_click_mode', 'gallery'); } catch (e) {}
      btnGallery.classList.add('active');
      btnOpen.classList.remove('active');
      renderTeamView();
    };
  }

  function setupTeamShowSystemsToggle(forceReset) {
    var chk = document.getElementById('chkTeamShowSystems');
    var teamGrid = document.getElementById('teamGrid');
    var actionGroup = document.getElementById('teamClickActionGroup');
    if (!chk) return;
    if (forceReset) {
      chk.checked = false;
      try { localStorage.removeItem('pouchen.team_show_systems'); } catch (e) {}
    }
    var showSystems = Boolean(chk.checked);
    if (teamGrid) teamGrid.classList.toggle('team-compact-only', !showSystems);
    if (actionGroup) actionGroup.hidden = !showSystems;
    chk.onchange = function () {
      var isChecked = !!this.checked;
      if (teamGrid) teamGrid.classList.toggle('team-compact-only', !isChecked);
      if (actionGroup) actionGroup.hidden = !isChecked;
    };
  }

  function renderPlantFilterButtons(plantList) {
    var container = document.getElementById('teamPlantFilters');
    if (!container) return;

    var html = '<button type="button" class="team-plant-btn' + (currentTeamPlant === 'all' ? ' active' : '') + '" data-plant="all">All</button>';
    plantList.forEach(function (p) {
      var isAct = currentTeamPlant.toLowerCase() === p.toLowerCase();
      html += '<button type="button" class="team-plant-btn' + (isAct ? ' active' : '') + '" data-plant="' + escapeHtml(p) + '">' + escapeHtml(p) + '</button>';
    });

    container.innerHTML = html;

    container.querySelectorAll('.team-plant-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentTeamPlant = this.getAttribute('data-plant');
        renderTeamView();
      });
    });
  }

  function parseRegionTeamQuery(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/^([a-z0-9]{2,6})\/(.*)$/i);
    if (m) {
      var cand = m[1].toUpperCase();
      var areas = window.POUCHEN_AREAS || {};
      if (areas[cand] || cand === 'MM' || cand === 'TW' || cand === 'VN') {
        return { area: cand, subQuery: m[2].trim(), isCrossRegion: true };
      }
    }
    return { area: null, subQuery: s, isCrossRegion: false };
  }

  /* Render IT Team Directory */
  function renderTeamView() {
    var teamGridEl = document.getElementById('teamGrid');
    if (!teamGridEl) return;

    setupTeamClickModeToggle();
    setupTeamShowSystemsToggle();

    var dm = window.POUCHEN_DATA_MANAGER;
    var curWorkspaceArea = (dm && dm.getCurrentArea) ? dm.getCurrentArea() : 'MM';
    var team = window.POUCHEN_TEAM || [];
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var lang = getLocale();

    // Query from URL parameter or header search
    var memberParam = getTeamMemberParam();
    var areaParam = getTeamAreaParam();
    var query = (teamSearchQuery || memberParam || '').trim();
    var parsed = parseRegionTeamQuery(query);
    var targetArea = parsed.area || areaParam || curWorkspaceArea;
    var isCrossArea = Boolean(parsed.isCrossRegion || (areaParam && areaParam !== curWorkspaceArea));
    var effectiveQuery = parsed.isCrossRegion ? parsed.subQuery : query;

    if (isCrossArea && dm && dm.getRegionMembers) {
      var regionTeam = dm.getRegionMembers(targetArea);
      var regionSys = dm.getRegionSystems ? dm.getRegionSystems(targetArea) : [];
      if (regionTeam.length === 0 && !teamGridEl._crossRegionFetched && dm.fetchAllRegionMembers) {
        teamGridEl._crossRegionFetched = true;
        Promise.all([
          dm.fetchAllRegionMembers(),
          dm.fetchAllRegionSystems ? dm.fetchAllRegionSystems() : Promise.resolve()
        ]).then(function () {
          renderTeamView();
        });
        return;
      }
      team = regionTeam;
      if (regionSys && regionSys.length > 0) {
        allSystems = regionSys;
      }
    }

    // Sync team search input & clear button
    if (teamSearchInput) {
      if (teamSearchInput.value !== query && document.activeElement !== teamSearchInput) {
        teamSearchInput.value = query;
      }
      if (teamSearchClear) {
        teamSearchClear.hidden = !query;
      }
    }

    // Filter out specific dummy/test placeholders only (do not filter out admin created members)
    var realTeam = sortListBySerial(team.filter(function (m) {
      var name = (m.name || '').trim();
      var id = (m.id || '').trim();
      if (name === 'TEST NEW EMPLOYEE' || id === 'erer') return false;
      return true;
    }), false);
    allSystems = sortListBySerial(allSystems, false);

    // Collect available unique plant/team values from realTeam
    var plantSet = [];
    realTeam.forEach(function (m) {
      var p = (m.team && String(m.team).trim()) || (m.plant ? String(m.plant).split('|')[0].trim() : 'PMA');
      if (p && plantSet.indexOf(p) === -1) {
        plantSet.push(p);
      }
    });
    if (currentTeamPlant && currentTeamPlant !== 'all') {
      var hasPlant = plantSet.some(function (p) { return p.toLowerCase() === currentTeamPlant.toLowerCase(); });
      if (!hasPlant) currentTeamPlant = 'all';
    }
    renderPlantFilterButtons(plantSet);

    // Filter members by effective query and plant
    var filteredTeam = realTeam.filter(function (m) {
      var queryMatch = matchMember(m, effectiveQuery, allSystems);
      if (!queryMatch) return false;
      if (currentTeamPlant && currentTeamPlant !== 'all') {
        var p = (m.team && String(m.team).trim()) || (m.plant ? String(m.plant).split('|')[0].trim() : 'PMA');
        return p.toLowerCase() === currentTeamPlant.toLowerCase();
      }
      return true;
    });

    // Update member count indicator in blue sub-header docked bar
    var teamMemberCount = document.getElementById('teamMemberCount');
    var teamEmptyState = document.getElementById('teamEmptyState');

    if (teamMemberCount) {
      var areaPrefix = isCrossArea ? ('[' + targetArea + '] ') : '';
      if (effectiveQuery || (currentTeamPlant && currentTeamPlant !== 'all')) {
        teamMemberCount.textContent = areaPrefix + t('team.search.showing', { count: filteredTeam.length, total: realTeam.length });
      } else {
        teamMemberCount.textContent = areaPrefix + t('team.search.allCount', { count: realTeam.length });
      }
    }

    if (filteredTeam.length === 0) {
      teamGridEl.innerHTML = '';
      teamGridEl.hidden = true;
      if (teamEmptyState) teamEmptyState.hidden = false;
      return;
    }

    teamGridEl.hidden = false;
    if (teamEmptyState) teamEmptyState.hidden = true;

    var html = '';

    filteredTeam.forEach(function (member) {
      var nickname = member.nickname || (member.name ? member.name.split(' ')[0] : 'Member');
      var color = member.color || '#0b6bcb';
      var colorTint = color + '15';
      var rawAvatar = member.avatar || 'assets/icons/avatar.svg';
      var avatarSrc = (dm && dm.resolveIconSrc) ? dm.resolveIconSrc(rawAvatar) : rawAvatar;
      var memberAreaBadge = (isCrossArea || (member.area && member.area !== curWorkspaceArea))
        ? '<span class="team-area-chip">' + escapeHtml(member.area || targetArea) + '</span>'
        : '';
      var flagsHtml = (member.languages || ['EN', 'MM']).map(getLanguageBadge).join(' ');

      var rawName = (member.name || nickname).replace(/\s*\([^)]*\)\s*$/, '').trim();

      // Auto-sync assigned systems from systems.json (excluding hideFromMemberCard: true)
      var hiddenOnCardNames = {};
      allSystems.forEach(function (s) {
        if (s && s.hideFromMemberCard) {
          if (s.id) hiddenOnCardNames[String(s.id).toLowerCase()] = true;
          var sn = (s.name && s.name.en) || (typeof s.name === 'string' ? s.name : '');
          if (sn) hiddenOnCardNames[sn.toLowerCase().trim()] = true;
        }
      });

      var assignedSys = allSystems.filter(function (s) {
        return !s.hideFromMemberCard && s.handledBy === member.id;
      });
      var backupAssignedSys = allSystems.filter(function (s) {
        if (s.hideFromMemberCard) return false;
        var bk = s.backupBy || [];
        return bk.indexOf(member.id) !== -1;
      });

      var mainSys = assignedSys.map(function (s) {
        return (s.name && s.name.en) || s.id;
      });

      var backupSys = backupAssignedSys.map(function (s) {
        return (s.name && s.name.en) || s.id;
      });

      // Also include legacy member.backupSystems (text list) if no backupBy in systems
      if (backupSys.length === 0 && member.backupSystems && member.backupSystems.length > 0) {
        backupSys = (member.backupSystems || []).filter(function (s) {
          var sl = (s || '').toLowerCase().trim();
          return sl && sl !== 'erer' && sl.indexOf('test') === -1 && !hiddenOnCardNames[sl];
        });
      }

      function buildSysChipHtml(sysName) {
        var foundSys = allSystems.find(function (s) {
          var nEn = (s.name && s.name.en) ? s.name.en.toLowerCase() : '';
          var sId = (s.id || '').toLowerCase();
          var target = sysName.toLowerCase();
          return sId === target || nEn === target || target.indexOf(nEn) !== -1 || (nEn && nEn.indexOf(target) !== -1);
        });
        if (foundSys && foundSys.hideFromMemberCard) return '';

        var displayName = foundSys ? ((foundSys.name && foundSys.name.en) || foundSys.id) : sysName;
        var href = '#/gallery?q=' + encodeURIComponent(displayName);
        var targetAttr = '';
        var relAttr = '';
        var arrowSvg = lucideIcon('search', 13);
        var actionTitle = 'View & highlight in Gallery: ' + displayName;

        if (currentTeamClickMode === 'open') {
          if (foundSys && foundSys.url) {
            href = foundSys.url;
            targetAttr = ' target="_blank"';
            relAttr = ' rel="noopener noreferrer"';
            arrowSvg = lucideIcon('arrow-up-right', 13);
            actionTitle = 'Direct Open: ' + displayName + ' (opens in new tab)';
          }
        }

        var sysTags = (foundSys && Array.isArray(foundSys.tags)) ? foundSys.tags.map(function (tg) { return String(tg || '').toLowerCase(); }) : [];
        var dotClass = sysTags.indexOf('qas') !== -1 ? 'is-qas' : (sysTags.indexOf('prd') !== -1 ? 'is-prd' : 'is-neutral');

        return '<a href="' + href + '"' + targetAttr + relAttr + ' class="team-sys-pill ' + dotClass + '" title="' + escapeHtml(actionTitle) + '">' +
          '<span class="sys-pill-main">' +
            '<span class="team-sys-dot ' + dotClass + '" aria-hidden="true"></span>' +
            '<span class="sys-pill-name">' + escapeHtml(displayName) + '</span>' +
          '</span>' +
          '<span class="sys-pill-arrow">' + arrowSvg + '</span>' +
          '</a>';
      }

      var mainSysHtml = '';
      if (mainSys.length === 0) {
        mainSysHtml = '<span class="sys-empty-note">— None assigned —</span>';
      } else {
        mainSys.forEach(function (sysName) {
          mainSysHtml += buildSysChipHtml(sysName);
        });
      }

      var backupSysHtml = '';
      if (backupSys.length === 0) {
        backupSysHtml = '<span class="sys-empty-note">— None assigned —</span>';
      } else {
        backupSys.forEach(function (sysName) {
          backupSysHtml += buildSysChipHtml(sysName);
        });
      }

      var teamsMail = (member.teams || '').trim();
      var websiteHref = normalizeWebsiteUrl(member.website);
      var websiteLabel = formatWebsiteLabel(websiteHref);
      var fullPlant = (member.plant || 'B150 ( PMA ) | PCB IT Team · F2 Software Team').trim();
      var plantDisplay = member.plant ? member.plant.split('|')[0].trim() : 'PMA';

      // Download file name format: {name}_{yyyymmdd}.png
      var now = new Date();
      var yyyymmdd = '' + now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
      var cardFileName = (nickname || member.id).replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + yyyymmdd + '.png';

      html += '<article class="ocp-card team-horizontal-card" style="--member-theme:' + color + ';" data-member-id="' + escapeHtml(member.id) + '">';

      // LEFT COLUMN: Rectangular Team Badge above photo + Square Photo Frame + Full Name + Single-Line Identity (when Show Systems OFF) + Contacts
      html += '  <div class="team-card-left" style="background: linear-gradient(180deg, ' + colorTint + ' 0%, var(--surface-alt) 100%);">';
      var teamNameVal = member.team || member.plant || 'BUIT - PCB Team';
      html += '    <span class="member-team-name" title="' + escapeHtml(teamNameVal) + '">' + escapeHtml(teamNameVal) + '</span>';
      html += '    <div class="member-avatar-box square-frame" data-avatar="' + escapeHtml(avatarSrc) + '" data-name="' + escapeHtml(nickname) + '" data-sub="' + escapeHtml(rawName + ' (' + member.id + ')') + '" title="Click to view full photo">';
      html += '      <img src="' + escapeHtml(avatarSrc) + '" alt="' + escapeHtml(nickname) + '" class="member-avatar-img square-img" onerror="this.src=\'assets/icons/it.png\'">';
      html += '      <div class="avatar-zoom-badge" aria-hidden="true">' + lucideIcon('maximize-2', 13) + '</div>';
      html += '    </div>';
      html += '    <div class="member-fullname-left" title="' + escapeHtml(rawName) + '">' + escapeHtml(rawName) + '</div>';
      html += '    <div class="team-compact-identity">';
      html += '      <div class="team-compact-id-row">';
      html += '        <span class="team-compact-nick" style="color:' + color + ';" title="' + escapeHtml(nickname) + '">' + escapeHtml(nickname) + '</span>';
      html += '        <span class="team-nick-sep" aria-hidden="true">-</span>';
      html += memberAreaBadge;
      html += '        <span class="team-id-chip">(' + escapeHtml(member.id) + ')</span>';
      html += '      </div>';
      html += '      <div class="member-flags-strip" title="Spoken Languages">' + flagsHtml + '</div>';
      html += '    </div>';

      // Vertical Contact Links: Extension + Mobile Phone, Email, Microsoft Teams, Website URL (All Lucide SVG icons)
      html += '    <div class="team-left-contact">';
      var extClean = member.extension ? member.extension.replace('Ext. ', '').replace('Ext: ', '').trim() : '';
      var mobileClean = member.mobile ? member.mobile.trim() : '';
      if (extClean || mobileClean) {
        html += '      <div class="left-contact-item phone-item" title="Phone Contacts">';
        html += '        ' + lucideIcon('phone', 14, 'contact-svg');
        html += '        <div class="left-contact-phone-wrap">';
        if (extClean) {
          html += '          <span class="contact-ext-badge">Ext: ' + escapeHtml(extClean) + '</span>';
        }
        if (extClean && mobileClean) {
          html += '          <span class="contact-phone-sep">·</span>';
        }
        if (mobileClean) {
          html += '          <a href="tel:' + escapeHtml(mobileClean) + '" class="left-contact-link mobile-link">' + escapeHtml(mobileClean) + '</a>';
        }
        html += '        </div>';
        html += '      </div>';
      }

      if (member.email) {
        html += '      <div class="left-contact-item" title="Send Email: ' + escapeHtml(member.email) + '">';
        html += '        ' + lucideIcon('mail', 14, 'contact-svg');
        html += '        <a href="mailto:' + escapeHtml(member.email) + '" class="left-contact-link email-link" title="' + escapeHtml(member.email) + '">' + escapeHtml(member.email) + '</a>';
        html += '      </div>';
      }

      if (teamsMail) {
        html += '      <div class="left-contact-item teams-item" title="Chat on Microsoft Teams: ' + escapeHtml(teamsMail) + '">';
        html += '        ' + lucideIcon('message-square', 14, 'contact-svg teams-svg');
        html += '        <a href="https://teams.microsoft.com/l/chat/0/0?users=' + encodeURIComponent(teamsMail) + '" target="_blank" rel="noopener noreferrer" class="left-contact-link teams-link" title="Open Teams chat: ' + escapeHtml(teamsMail) + '">' + escapeHtml(teamsMail) + '</a>';
        html += '      </div>';
      }

      if (websiteHref) {
        html += '      <div class="left-contact-item website-item" title="Visit Website: ' + escapeHtml(websiteHref) + '">';
        html += '        ' + lucideIcon('globe', 14, 'contact-svg website-svg');
        html += '        <a href="' + escapeHtml(websiteHref) + '" target="_blank" rel="noopener noreferrer" class="left-contact-link website-link" title="' + escapeHtml(websiteHref) + '">' + escapeHtml(websiteLabel) + '</a>';
        html += '      </div>';
      }
      html += '    </div>';
      html += '  </div>';

      // RIGHT COLUMN: Single-Line Nickname - (id) + Flags, Two Columns Systems
      html += '  <div class="team-card-right">';
      html += '    <div class="team-identity-bar">';
      html += '      <div class="team-name-row">';
      html += '        <h2 class="team-member-name" style="color:' + color + ';" title="' + escapeHtml(nickname) + '">' + escapeHtml(nickname) + '</h2>';
      html += '        <span class="team-nick-sep" aria-hidden="true">-</span>';
      html += memberAreaBadge;
      html += '        <span class="team-id-chip" title="Unique Employee ID">(' + escapeHtml(member.id) + ')</span>';
      html += '      </div>';
      html += '      <div class="team-top-right-bar">';
      html += '        <div class="member-flags-strip" title="Spoken Languages">' + flagsHtml + '</div>';
      html += '        ';
      html += '      </div>';
      html += '    </div>';

      // Systems Sections: Two columns grid inside member card (Main Systems & Backup Support)
      html += '    <div class="team-systems-sections">';

      // Main Systems Section
      html += '      <div class="team-sys-section main-systems-sec">';
      html += '        <div class="team-sys-section-header">';
      html += '          <div class="sys-sec-title-wrap">';
      html += '            <span class="sys-title-icon" style="color:' + color + ';">' + lucideIcon('shield', 14) + '</span>';
      html += '            <span class="sys-sec-title" style="color:' + color + ';">' + t('team.mainSystems') + '</span>';
      html += '          </div>';
      html += '        </div>';
      html += '        <div class="team-sys-chips-wrap">' + mainSysHtml + '</div>';
      html += '      </div>';

      // Backup Support Section
      html += '      <div class="team-sys-section backup-systems-sec">';
      html += '        <div class="team-sys-section-header">';
      html += '          <div class="sys-sec-title-wrap">';
      html += '            <span class="sys-title-icon">' + lucideIcon('users', 14) + '</span>';
      html += '            <span class="sys-sec-title">' + t('team.backupSystems') + '</span>';
      html += '          </div>';
      html += '        </div>';
      html += '        <div class="team-sys-chips-wrap">' + backupSysHtml + '</div>';
      html += '      </div>';

      html += '    </div>'; // End team-systems-sections
      html += '  </div>'; // End team-card-right
      html += '</article>';
    });

    teamGridEl.innerHTML = html;

    // Avatar preview click handlers
    teamGridEl.querySelectorAll('.member-avatar-box').forEach(function (box) {
      box.addEventListener('click', function () {
        var src = this.getAttribute('data-avatar');
        var name = this.getAttribute('data-name');
        var sub = this.getAttribute('data-sub');
        openAvatarPreview(src, name, sub);
      });
    });

    // Download contact card buttons
    // Download card feature removed
  }

  /* Member Contact Card Image Downloader (Canvas 2D, Retina 2x) */
  function downloadMemberContactCard(memberId) {
    var team = window.POUCHEN_TEAM || [];
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var member = team.find(function (m) { return m.id === memberId; });
    if (!member) return;

    var nickname = member.nickname || (member.name ? member.name.split(' ')[0] : 'Member');
    var rawName = (member.name || nickname).replace(/\s*\([^)]*\)\s*$/, '').trim();
    var color = member.color || '#0b6bcb';
    var assignedSys = allSystems.filter(function (s) { return s.handledBy === member.id; });
    var mainSys = (member.mainSystems || []).slice();
    assignedSys.forEach(function (s) {
      var sName = (s.name && s.name.en) || (typeof s.name === 'string' ? s.name : s.id);
      if (!mainSys.some(function (m) { return m.toLowerCase() === sName.toLowerCase() || m.toLowerCase() === s.id.toLowerCase(); })) {
        mainSys.push(sName);
      }
    });
    var backupSys = (member.backupSystems || []).slice();

    var plantDisp = member.plant ? member.plant.split('|')[0].trim() : 'PMA';
    var extClean = member.extension ? member.extension.replace('Ext. ', '').replace('Ext: ', '').trim() : '';
    var mobileClean = member.mobile ? member.mobile.trim() : '';
    var teamsMail = (member.teams || '').trim();

    var W = 900;
    var H = 540;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    function renderAndDownload(img) {
      // 1. Background
      var bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#0f172a');
      bgGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Accent border & top bar
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);

      ctx.fillStyle = color;
      ctx.fillRect(0, 0, W, 8);

      // Subtle glow
      var glowGrad = ctx.createRadialGradient(120, 120, 10, 120, 120, 260);
      glowGrad.addColorStop(0, color + '30');
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, 420, 420);

      // Left column separator
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(270, 30);
      ctx.lineTo(270, H - 55);
      ctx.stroke();

      // Plant Badge above photo (Full Plant Display)
      var avX = 65;
      var avY = 65;
      var avS = 140;

      var plantDispFull = member.plant ? member.plant.trim() : 'PMA | MM-IT Team';
      var badgeW = 210;
      var badgeX = avX + (avS - badgeW) / 2;

      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(badgeX, avY - 35, badgeW, 26, 6);
      else ctx.rect(badgeX, avY - 35, badgeW, 26);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      var plantTextCanvas = plantDispFull;
      if (plantTextCanvas.length > 28) plantTextCanvas = plantTextCanvas.slice(0, 26) + '…';
      ctx.fillText('🏭 ' + plantTextCanvas, badgeX + badgeW / 2, avY - 18);

      // Square Avatar with rounded corners
      var avR = 14;
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(avX, avY, avS, avS, avR);
      else ctx.rect(avX, avY, avS, avS);
      ctx.closePath();
      ctx.clip();
      if (img && img.naturalWidth) {
        ctx.drawImage(img, avX, avY, avS, avS);
      } else {
        ctx.fillStyle = color;
        ctx.fillRect(avX, avY, avS, avS);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 50px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(nickname.charAt(0).toUpperCase(), avX + avS / 2, avY + avS / 2);
      }
      ctx.restore();

      // Avatar square border
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(avX, avY, avS, avS, avR);
      else ctx.rect(avX, avY, avS, avS);
      ctx.stroke();

      // Full Name under avatar
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rawName, avX + avS / 2, avY + avS + 26);

      // Left Column Contact Details
      var contactY = avY + avS + 58;
      ctx.textAlign = 'left';
      var textLeft = 32;

      // Merged Phone (Ext first, then Mobile)
      if (extClean || mobileClean) {
        ctx.fillStyle = color;
        ctx.font = '14px sans-serif';
        ctx.fillText('📞', textLeft, contactY);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 12px sans-serif';
        var phoneStr = '';
        if (extClean) phoneStr += 'Ext: ' + extClean;
        if (extClean && mobileClean) phoneStr += ' · ';
        if (mobileClean) phoneStr += mobileClean;
        ctx.fillText(phoneStr, textLeft + 24, contactY);
        contactY += 26;
      }

      if (member.email) {
        ctx.fillStyle = color;
        ctx.font = '14px sans-serif';
        ctx.fillText('✉️', textLeft, contactY);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '11px sans-serif';
        var em = member.email;
        if (em.length > 32) em = em.slice(0, 30) + '…';
        ctx.fillText(em, textLeft + 22, contactY);
        contactY += 26;
      }

      if (teamsMail) {
        ctx.fillStyle = '#6264a7';
        ctx.font = '14px sans-serif';
        ctx.fillText('💬', textLeft, contactY);
        ctx.fillStyle = '#a5b4fc';
        ctx.font = '11px sans-serif';
        var tm = teamsMail;
        if (tm.length > 32) tm = tm.slice(0, 30) + '…';
        ctx.fillText(tm, textLeft + 22, contactY);
        contactY += 26;
      }

      // Right Column Header: Member Name & Languages (No overlap between nickname and ID)
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(nickname, 300, 68);

      var nickWidth = ctx.measureText(nickname).width;
      var idOffset = Math.max(300 + nickWidth + 14, 320 + nickWidth);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px monospace';
      ctx.fillText('(' + member.id + ')', idOffset, 68);

      // Spoken Languages on right header with flags alongside keywords
      var langLabelMap = {
        'EN': '🇬🇧 English (EN)',
        'MM': '🇲🇲 Burmese (MM)',
        'MY': '🇲🇲 Burmese (MM)',
        'ZH': '🇹🇼 Chinese (ZH)',
        'TW': '🇹🇼 Chinese (ZH)',
        'CN': '🇨🇳 Chinese (ZH)',
        'TH': '🇹🇭 Thai (TH)',
        'VN': '🇻🇳 Vietnamese (VN)'
      };
      var memberLangs = (member.languages && member.languages.length) ? member.languages : ['EN', 'MM'];
      var flagsText = memberLangs.map(function (code) {
        var c = (code || '').toUpperCase().trim();
        return langLabelMap[c] || (c + ' (Spoken)');
      }).join(' · ');

      ctx.textAlign = 'right';
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12.5px sans-serif';
      ctx.fillText('🗣️ ' + flagsText, W - 35, 68);

      // Two columns for Main Systems & Backup Support
      var col1X = 300;
      var col2X = 590;
      var sysY = 125;

      // Col 1 Title: Main Systems
      ctx.textAlign = 'left';
      ctx.fillStyle = color;
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('👑 Main Systems (' + mainSys.length + ')', col1X, sysY);

      // Col 2 Title: Backup Support
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('👥 Backup Support (' + backupSys.length + ')', col2X, sysY);

      function drawSysList(list, startX, startY, isMain) {
        var curY = startY + 22;
        var maxItems = 9;
        var displayList = list.slice(0, maxItems);
        displayList.forEach(function (sysName) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
          ctx.fillRect(startX, curY - 14, 260, 24);
          ctx.strokeStyle = isMain ? color + '60' : 'rgba(255, 255, 255, 0.12)';
          ctx.lineWidth = 1;
          ctx.strokeRect(startX, curY - 14, 260, 24);

          ctx.fillStyle = '#f1f5f9';
          ctx.font = '13px sans-serif';
          var sTrunc = sysName.length > 28 ? sysName.slice(0, 26) + '…' : sysName;
          ctx.fillText(sTrunc, startX + 10, curY + 3);
          curY += 30;
        });
        if (list.length > maxItems) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = 'italic 12px sans-serif';
          ctx.fillText('+ ' + (list.length - maxItems) + ' more systems…', startX + 10, curY + 3);
        } else if (list.length === 0) {
          ctx.fillStyle = '#64748b';
          ctx.font = 'italic 13px sans-serif';
          ctx.fillText('— None assigned —', startX + 10, curY + 3);
        }
      }

      drawSysList(mainSys, col1X, sysY, true);
      drawSysList(backupSys, col2X, sysY, false);

      // Bottom Branding Footer
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(0, H - 46, W, 46);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Pouchen Myanmar Adidas · MM-IT PCB Team Directory', 35, H - 18);
      ctx.textAlign = 'right';
      ctx.fillText('Generated: ' + new Date().toLocaleDateString(), W - 35, H - 18);

      // Download [name_yyyymmdd.png]
      var nowD = new Date();
      var yyyymmdd = '' + nowD.getFullYear() + String(nowD.getMonth() + 1).padStart(2, '0') + String(nowD.getDate()).padStart(2, '0');
      var fileName = (nickname || member.id).replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + yyyymmdd + '.png';

      canvas.toBlob(function (blob) {
        if (!blob) return;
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

        if (window.showToast) {
          window.showToast('Downloaded ' + fileName);
        }
      });
    }

    var avatarImg = new Image();
    avatarImg.crossOrigin = 'anonymous';
    avatarImg.onload = function () { renderAndDownload(avatarImg); };
    avatarImg.onerror = function () { renderAndDownload(null); };
    avatarImg.src = member.avatar || 'assets/icons/it.png';
  }

  /* Avatar Preview Modal Manager */
  function openAvatarPreview(src, name, sub) {
    var modal = document.getElementById('avatarPreviewModal');
    var img = document.getElementById('previewAvatarImg');
    var title = document.getElementById('previewMemberName');
    var subEl = document.getElementById('previewMemberSub');
    if (!modal || !img) return;

    img.src = src;
    if (title) title.textContent = name || 'Employee Photo';
    if (subEl) subEl.textContent = sub || '';
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function initAvatarPreviewModal() {
    var modal = document.getElementById('avatarPreviewModal');
    var closeBtn = document.getElementById('previewModalClose');
    if (!modal) return;

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  var lastActiveRoute = null;
  var preTeamTheme = null;

  var tutorialModulePromise = null;

  function loadTutorialModule() {
    if (window.POUCHEN_TUTORIAL) {
      return Promise.resolve(window.POUCHEN_TUTORIAL);
    }
    if (tutorialModulePromise) {
      return tutorialModulePromise;
    }
    tutorialModulePromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      var build = getClientBuildId();
      var qs = (build && build !== 'dev') ? ('?v=' + encodeURIComponent(build)) : ('?_ts=' + Date.now());
      script.src = 'js/tutorial.js' + qs;
      script.async = true;
      script.onload = function () {
        if (window.POUCHEN_TUTORIAL && typeof window.POUCHEN_TUTORIAL.render === 'function') {
          resolve(window.POUCHEN_TUTORIAL);
        } else {
          tutorialModulePromise = null;
          reject(new Error('POUCHEN_TUTORIAL did not initialize'));
        }
      };
      script.onerror = function (err) {
        tutorialModulePromise = null;
        reject(err);
      };
      document.body.appendChild(script);
    });
    return tutorialModulePromise;
  }

  /* Core Router (Guarantees clean view switching) */
  function handleRoute() {
    var route = getActiveRoute();
    var enteringTeam = (lastActiveRoute !== 'team' && route === 'team');
    var leavingTeam = (lastActiveRoute === 'team' && route !== 'team');

    document.body.classList.toggle('admin-mode-active', route === 'admin');
    document.body.classList.toggle('team-route-active', route === 'team');

    if (enteringTeam && window.POUCHEN_THEME) {
      if (lastActiveRoute === null) {
        preTeamTheme = window.POUCHEN_THEME.getSavedTheme ? window.POUCHEN_THEME.getSavedTheme() : 'light';
      } else {
        preTeamTheme = window.POUCHEN_THEME.getTheme ? window.POUCHEN_THEME.getTheme() : 'light';
      }
      if (window.POUCHEN_THEME.setTheme) {
        window.POUCHEN_THEME.setTheme('dark', false);
      }
    } else if (leavingTeam && window.POUCHEN_THEME && window.POUCHEN_THEME.setTheme) {
      var restoreTheme = preTeamTheme || (window.POUCHEN_THEME.getSavedTheme ? window.POUCHEN_THEME.getSavedTheme() : 'light');
      window.POUCHEN_THEME.setTheme(restoreTheme, false);
    }
    lastActiveRoute = route;

    document.querySelectorAll('.view').forEach(function (v) {
      var isTarget = v.getAttribute('data-view') === route;
      v.hidden = !isTarget;
    });

    document.querySelectorAll('.nav-link').forEach(function (link) {
      var match = link.getAttribute('data-nav') === route;
      link.classList.toggle('active', match);
      link.setAttribute('aria-current', match ? 'page' : 'false');
    });

    var headerTutBtn = document.getElementById('headerTutorialBtn');
    if (headerTutBtn) {
      headerTutBtn.classList.toggle('active', route === 'tutorial');
      headerTutBtn.setAttribute('aria-current', route === 'tutorial' ? 'page' : 'false');
    }

    if (mobileNavEl) {
      mobileNavEl.hidden = true;
      if (navToggleBtn) navToggleBtn.setAttribute('aria-expanded', 'false');
    }

    // Header Search box ONLY visible in Gallery & IT team page (Hidden on Feedback, About, Bookmarks, Admin)
    var searchBox = document.getElementById('headerSearchWrap') || document.getElementById('headerSearchBox') || document.querySelector('.search-box');
    if (searchBox) {
      var isSearchVisible = (route === 'gallery' || route === 'team');
      searchBox.hidden = false;
      searchBox.style.visibility = isSearchVisible ? 'visible' : 'hidden';
      searchBox.style.pointerEvents = isSearchVisible ? '' : 'none';
      searchBox.style.display = isSearchVisible ? '' : 'none';
      if (!isSearchVisible) {
        var popover = document.getElementById('searchPopover');
        if (popover) popover.hidden = true;
        var toggleBtn = document.getElementById('headerSearchToggleBtn');
        if (toggleBtn) {
          toggleBtn.setAttribute('aria-expanded', 'false');
          toggleBtn.classList.remove('active');
        }
      }
    }

    if (route === 'team') {
      if (enteringTeam) {
        setupTeamShowSystemsToggle(true);
      }
      var plantParam = getTeamPlantParam();
      if (plantParam) {
        currentTeamPlant = plantParam;
        teamSearchQuery = '';
      } else if (enteringTeam) {
        currentTeamPlant = 'all';
      }
      var memberParam = getTeamMemberParam();
      if (memberParam) {
        teamSearchQuery = memberParam;
      } else if (!plantParam) {
        teamSearchQuery = '';
      }
      if (teamSearchInput) {
        teamSearchInput.value = teamSearchQuery;
        teamSearchInput.placeholder = t('team.search.placeholder');
        if (teamSearchClear) teamSearchClear.hidden = !teamSearchQuery;
      }
      renderTeamView();
    } else if (route === 'about') {
      renderAboutOrgTeams();
      } else if (route === 'gallery') {
      readUrlState();
      if (searchInput) {
        searchInput.value = searchQuery;
        searchInput.placeholder = t('search.placeholder');
        if (searchClear) searchClear.hidden = !searchQuery;
      }
      renderCategoryDropdown();
      renderTagTabs();
      renderBorderLegends();
      updateGallery();
      if (searchQuery.trim() && cardGridEl) {
        setTimeout(function () {
          var matching = cardGridEl.querySelector('.system-card');
          if (matching) {
            matching.scrollIntoView({ behavior: 'smooth', block: 'center' });
            matching.classList.add('target-highlight');
            setTimeout(function () { matching.classList.remove('target-highlight'); }, 3000);
          }
        }, 150);
      }
    } else if (route === 'feedback') {
      populateFormSelects();
      var fbHash = window.location.hash || '';
      var fbQIdx = fbHash.indexOf('?');
      var fbParams = fbQIdx !== -1 ? new URLSearchParams(fbHash.slice(fbQIdx)) : null;
      var fbTab = fbParams ? (fbParams.get('tab') || '').toLowerCase() : '';
      var fbSysParam = fbParams ? (fbParams.get('system') || '').trim() : '';

      if (window.POUCHEN_FEEDBACK) {
        if (fbTab === 'propose' || fbTab === 'submit') {
          window.POUCHEN_FEEDBACK.switchTab('submit');
        } else {
          window.POUCHEN_FEEDBACK.switchTab('feedback');
        }
        if (window.POUCHEN_FEEDBACK.syncRegionNotice) {
          window.POUCHEN_FEEDBACK.syncRegionNotice();
        }
      }

      var fbSystemSelect = document.getElementById('fbSystem');
      if (fbSystemSelect && fbSysParam) {
        var opts = Array.prototype.slice.call(fbSystemSelect.options || []);
        var targetOpt = opts.find(function (opt) {
          var oid = (opt.getAttribute('data-sys-id') || '').toLowerCase();
          var oval = (opt.value || '').toLowerCase();
          var qLow = fbSysParam.toLowerCase();
          return oid === qLow || oval === qLow;
        });
        if (targetOpt) fbSystemSelect.value = targetOpt.value;
      }
    } else if (route === 'bookmarks') {
      if (window.POUCHEN_BOOKMARKS && window.POUCHEN_BOOKMARKS.render) {
        window.POUCHEN_BOOKMARKS.render();
      }
    } else if (route === 'bookmarks-guide') {
      // Guide SOP page - init lightbox for screenshots
      if (window.POUCHEN_BOOKMARKS && window.POUCHEN_BOOKMARKS.initGuide) {
        window.POUCHEN_BOOKMARKS.initGuide();
      }
    } else if (route === 'tutorial') {
      var tutHash = window.location.hash || '';
      var tutQIdx = tutHash.indexOf('?');
      var tutParams = tutQIdx !== -1 ? new URLSearchParams(tutHash.slice(tutQIdx)) : null;
      var tutTab = tutParams ? (tutParams.get('tab') || '').toLowerCase() : '';
      var tutView = document.getElementById('view-tutorial');
      if (tutView && !tutView.querySelector('.tutorial-hero-banner')) {
        tutView.innerHTML =
          '<div class="tutorial-loading-shell" style="padding:48px 16px;text-align:center;color:var(--text-muted);">' +
          '  <div class="loading-spinner" style="margin:0 auto 12px;"></div>' +
          '  <p style="margin:0;font-size:0.92rem;">Loading tutorial guide…</p>' +
          '</div>';
      }
      loadTutorialModule().then(function (mod) {
        if (mod && mod.render && getActiveRoute() === 'tutorial') {
          mod.render(tutTab === 'admin' ? 'admin' : (tutTab === 'user' ? 'user' : undefined));
        }
      }).catch(function (err) {
        console.warn('[Tutorial] Failed to lazy-load module', err);
        var tv = document.getElementById('view-tutorial');
        if (tv && getActiveRoute() === 'tutorial') {
          tv.innerHTML =
            '<div class="tutorial-page-shell" style="padding:36px 16px;text-align:center;">' +
            '  <p style="color:#ef4444;font-weight:600;margin-bottom:12px;">Could not load the tutorial module (js/tutorial.js).</p>' +
            '  <a href="#/gallery" class="btn btn-primary" style="margin-right:8px;">Back to Gallery</a>' +
            '  <button type="button" class="btn btn-secondary" onclick="window.location.reload()">Reload</button>' +
            '</div>';
        }
      });
    }

    if (route === 'admin' && window.POUCHEN_ADMIN && window.POUCHEN_ADMIN.onRouteEnter) {
      window.POUCHEN_ADMIN.onRouteEnter();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* Form Dropdown Population */
  function populateFormSelects() {
    var fbSystem = document.getElementById('fbSystem');
    var subCategory = document.getElementById('subCategory');
    var subTags = document.getElementById('subTags');
    var lang = getLocale();

    if (fbSystem) {
      var sysHtml = '<option value="">' + t('feedback.system.none') + '</option>';
      sortListBySerial(window.POUCHEN_SYSTEMS || [], false).forEach(function (s) {
        var name = (s.name && s.name.en) || s.id;
        sysHtml += '<option value="' + escapeHtml(name) + '" data-sys-id="' + escapeHtml(s.id || '') + '">' + escapeHtml(name) + '</option>';
      });
      fbSystem.innerHTML = sysHtml;
    }

    if (subCategory) {
      var catHtml = '<option value="">— Select Category —</option>';
      sortListBySerial(window.POUCHEN_CATEGORIES || [], true).forEach(function (c) {
        if (c.id === 'all') return;
        var label = (c.label && c.label.en) || c.id.toUpperCase();
        catHtml += '<option value="' + c.id + '">' + escapeHtml(label) + '</option>';
      });
      subCategory.innerHTML = catHtml;
    }

    if (subTags) {
      var tagHtml = '';
      sortListBySerial(window.POUCHEN_TAGS || [], false).forEach(function (tg) {
        var label = (tg.label && tg.label.en) || tg.id.toUpperCase();
        tagHtml += '<option value="' + tg.id + '">' + escapeHtml(label) + '</option>';
      });
      subTags.innerHTML = tagHtml;
    }
  }

  /* Request URL Modal (Teams Webhook + Telegram Bot) */
  function initRequestUrlModal() {
    var btn = document.getElementById('btnRequestUrl');
    var modal = document.getElementById('requestUrlModal');
    var closeBtn = document.getElementById('reqModalClose');
    var cancelBtn = document.getElementById('reqModalCancel');
    var form = document.getElementById('requestUrlForm');
    var statusEl = document.getElementById('reqStatus');
    var submitBtn = document.getElementById('reqSubmitBtn');

    if (!btn) return;

    // Deep-link Gallery "+ Request URL" directly to #/feedback?tab=propose
    btn.addEventListener('click', function () {
      window.location.hash = '#/feedback?tab=propose';
    });

    if (!modal) return;

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
      if (form) form.reset();
      if (statusEl) { statusEl.hidden = true; statusEl.className = 'req-status'; }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var sysName = (document.getElementById('reqSystemName') || {}).value || '';
        var sysUrl  = (document.getElementById('reqSystemUrl')  || {}).value || '';
        var dept    = (document.getElementById('reqDepartment') || {}).value || '';
        var desc    = (document.getElementById('reqDescription')|| {}).value || '';
        var contact = (document.getElementById('reqContact')    || {}).value || '';

        if (!sysName.trim() || !sysUrl.trim()) {
          showReqStatus('Please fill in System Name and URL.', 'error');
          return;
        }

        if (!/^https?:\/\//i.test(sysUrl.trim())) {
          showReqStatus('URL must start with http:// or https://', 'error');
          return;
        }

        var config = window.POUCHEN_CONFIG || {};
        var webhookUrl = window.POUCHEN_WEBHOOK_URL ||
          (config.teamsWebhookUrl || config.teamsWebhook ||
          'https://default9417e3e0b05943b8938901df136425.6e.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/11/workflows/619045db728b4571bd5f01843af356f7/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=SbOATT_cfAplMfuWaZbGBKJskFEzuXz56XQqIuX_5d8');
        var tg = config.telegram || {};

        if (submitBtn) submitBtn.disabled = true;
        showReqStatus('Sending request to IT team…', '');

        var title = '✨ New System URL Request: ' + sysName;
        var facts = [
          { name: 'System Name', value: sysName },
          { name: 'URL',         value: sysUrl  },
          { name: 'Department',  value: dept    || '—' },
          { name: 'Description', value: desc    || '—' },
          { name: 'Requested By',value: contact || 'Anonymous' }
        ];

        var deliveries = [];
        var reqChannelIds = [];

        // 1. Teams Webhook (Power Automate endpoint)
        if (webhookUrl) {
          reqChannelIds.push('teams');
          var payload = {
            title: title,
            type: 'proposal',
            system: sysName,
            contact: contact,
            message: desc,
            pageUrl: window.location.href,
            timestamp: new Date().toISOString(),
            facts: facts,
            '@type': 'MessageCard',
            '@context': 'https://schema.org/extensions',
            summary: '[System Gallery] ' + title,
            themeColor: '0B6BCB',
            sections: [{ facts: facts, text: desc || 'No description provided.' }]
          };

          var bodyStr = JSON.stringify(payload);
          deliveries.push(
            fetch(webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: bodyStr
            }).then(function (res) {
              if (res.ok || res.status === 200 || res.status === 202) return 'teams';
              throw new Error('Teams HTTP ' + res.status);
            }).catch(function (err) {
              if (err && err.message && err.message.indexOf('Teams HTTP ') === 0) throw err;
              return fetch(webhookUrl, {
                method: 'POST',
                mode: 'no-cors',
                body: bodyStr
              }).then(function () { return 'teams'; });
            })
          );
        }

        // 2. Telegram Bot
        if (tg.botToken && tg.chatId) {
          reqChannelIds.push('telegram');
          var tgLines = [
            '<b>[Pouchen System Gallery] ↗ New System URL Request</b>',
            '',
            '<b>System:</b> ' + escapeHtml(sysName),
            '<b>URL:</b> ' + escapeHtml(sysUrl),
            '<b>Dept:</b> ' + escapeHtml(dept || '—'),
            '<b>Requester:</b> ' + escapeHtml(contact || 'Anonymous'),
            '',
            '<b>Description:</b>',
            escapeHtml(desc || 'No description provided.')
          ];
          var tgPayload = {
            chat_id: tg.chatId,
            parse_mode: 'HTML',
            text: tgLines.join('\n')
          };
          deliveries.push(
            fetch('https://api.telegram.org/bot' + tg.botToken + '/sendMessage', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(tgPayload)
            }).then(function (res) {
              if (res.ok) return 'telegram';
              throw new Error('Telegram HTTP ' + res.status);
            })
          );
        }

        Promise.allSettled(deliveries).then(function (results) {
          var channelStatuses = results.map(function (r, idx) {
            return { id: reqChannelIds[idx], ok: r.status === 'fulfilled' };
          });
          var successes = channelStatuses.filter(function (c) { return c.ok; });
          var mailSubject = '[New System URL Request] ' + sysName;
          var mailBody = 'System Name: ' + sysName + '\nURL: ' + sysUrl + '\nDepartment: ' + (dept || 'N/A') + '\nRequested By: ' + (contact || 'Anonymous') + '\n\nDescription:\n' + (desc || 'N/A');

          if (successes.length > 0) {
            if (form) form.reset();
            closeModal();
            if (window.POUCHEN_DELIVERY_POPUP) {
              window.POUCHEN_DELIVERY_POPUP({ ok: true, channels: channelStatuses });
            }
          } else {
            showReqStatus('❌ Failed to send to Teams/Telegram.', 'error');
            if (window.POUCHEN_DELIVERY_POPUP) {
              window.POUCHEN_DELIVERY_POPUP({ ok: false, channels: channelStatuses, mailSubject: mailSubject, mailBody: mailBody });
            }
          }
          return;
          var successes = results.filter(function (r) { return r.status === 'fulfilled'; });
          if (successes.length > 0) {
            showReqStatus('✅ Request sent successfully to IT Team! We will review and add it.', 'success');
            if (form) form.reset();
            setTimeout(function () { closeModal(); }, 2200);
          } else {
            var firstErr = results.find(function (r) { return r.status === 'rejected'; });
            var errMsg = firstErr ? firstErr.reason.message : 'Delivery error';
            showReqStatus('❌ Failed to send: ' + errMsg + '. Please email ting.hah@pouchen.com.mm', 'error');
          }
        }).catch(function (err) {
          showReqStatus('❌ Error: ' + err.message, 'error');
        }).finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
      });
    }

    function showReqStatus(msg, type) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.className = 'req-status' + (type ? ' ' + type : '');
      statusEl.hidden = false;
    }
  }

  function cleanupLegacySyncCaches() {
    ['pouchen.sync_mem_fallback', 'pouchen.backend_url', 'pouchen.backend_api_key'].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
    });
    try {
      if (window.indexedDB && typeof window.indexedDB.deleteDatabase === 'function') {
        window.indexedDB.deleteDatabase('pouchen_link_portal_db');
      }
    } catch (e) {}
  }

  /* App Initialization */
  function init() {
    cleanupLegacySyncCaches();
    initLiveReleaseSync();

    // Render non-catalog routes (like #/tutorial, #/about, #/admin) immediately without waiting for IP/JSON load
    var earlyRoute = getActiveRoute();
    if (earlyRoute !== 'gallery' && earlyRoute !== 'team') {
      handleRoute();
    }

    var dataPromise;
    try {
      dataPromise = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.loadData)
        ? window.POUCHEN_DATA_MANAGER.loadData()
        : Promise.resolve();
    } catch (e) {
      console.error('loadData init failure:', e);
      dataPromise = Promise.resolve();
    }

    dataPromise.then(function () {
      if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#/') {
        window.location.hash = '#/gallery';
      }
      if (getActiveRoute() === 'gallery') {
        activeCategory = 'all';
        activeTags.clear();
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        if (searchClear) searchClear.hidden = true;
        if ((window.location.hash || '').indexOf('?') !== -1) {
          try { history.replaceState(null, '', '#/gallery'); } catch (e) { window.location.hash = '#/gallery'; }
        }
      }
      readUrlState();
      syncHeaderMeta();
      renderCategoryDropdown();
      syncKeepCatTagUI();
      syncMultiTagUI();
      syncHideItHoverUI();
      renderTagTabs();
      renderBorderLegends();
      applyDensity(currentDensity);
      applyViewMode(currentViewMode);
      updateGallery();
      populateFormSelects();
      if (getActiveRoute() !== 'tutorial' || !document.querySelector('#view-tutorial .tutorial-hero-banner')) {
        handleRoute();
      }
      startQuoteTypingAnimation();
      renderAboutTaglines();
      renderAboutOrgTeams();
      initAboutBlueprint();
      initAreaSwitcher();
      initStickyHeaderAndPwa();
    }).catch(function (err) {
      console.error('App init error:', err);
      handleRoute();
      startQuoteTypingAnimation();
      renderAboutTaglines();
      renderAboutOrgTeams();
      initAboutBlueprint();
      initAreaSwitcher();
      initStickyHeaderAndPwa();
    });

    // Category dropdown event
    if (categorySelectEl) {
      categorySelectEl.addEventListener('change', function () {
        activeCategory = this.value;
        if (!keepCatTagMode) {
          activeTags.clear();
          updateTagTabActiveStates();
        }
        updateGallery();
        syncUrlState();
      });
    }

    // Density toggle buttons (S, M, L)
    densityButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var d = this.getAttribute('data-density');
        applyDensity(d);
      });
    });

    // View mode toggle buttons
    if (btnViewGrid) {
      btnViewGrid.addEventListener('click', function () {
        applyViewMode('grid');
      });
    }
    if (btnViewList) {
      btnViewList.addEventListener('click', function () {
        applyViewMode('list');
      });
    }

    // INSTANT SEARCH IN GALLERY & IT TEAM FILTER PANELS + DIRECT KEYBOARD TYPING
    function triggerGallerySearchChange() {
      if (!searchInput) return;
      var val = searchInput.value;
      if (searchClear) searchClear.hidden = !val;
      searchQuery = val;
      updateGallery();
      syncUrlState();
    }

    function triggerTeamSearchChange() {
      if (!teamSearchInput) return;
      var val = teamSearchInput.value;
      if (teamSearchClear) teamSearchClear.hidden = !val;
      teamSearchQuery = val;
      renderTeamView();
      syncTeamUrlState();
    }

    if (searchInput) {
      searchInput.addEventListener('input', triggerGallerySearchChange);
      searchInput.addEventListener('search', triggerGallerySearchChange);
      searchInput.addEventListener('keyup', triggerGallerySearchChange);
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          if (this.value) {
            this.value = '';
            triggerGallerySearchChange();
          }
        }
      });
    }

    if (teamSearchInput) {
      teamSearchInput.addEventListener('input', triggerTeamSearchChange);
      teamSearchInput.addEventListener('search', triggerTeamSearchChange);
      teamSearchInput.addEventListener('keyup', triggerTeamSearchChange);
      teamSearchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          if (this.value) {
            this.value = '';
            triggerTeamSearchChange();
          }
        }
      });
    }

    // Direct typing to auto searchbox typing across Gallery & IT Team
    document.addEventListener('keydown', function (e) {
      var route = getActiveRoute();
      if (route !== 'gallery' && route !== 'team') return;

      var targetInput = (route === 'team') ? teamSearchInput : searchInput;
      var triggerFn = (route === 'team') ? triggerTeamSearchChange : triggerGallerySearchChange;
      if (!targetInput) return;

      var activeTag = (document.activeElement && document.activeElement.tagName) || '';
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        return;
      }

      var modalOpen = document.querySelector('.modal-backdrop:not([hidden])');
      if (modalOpen) return;

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Escape') {
        var flipped = document.querySelectorAll('.system-card.is-flipped');
        if (flipped && flipped.length > 0) {
          flipped.forEach(function (c) {
            c.classList.remove('is-flipped');
            var bf = c.querySelector('.card-back-face');
            if (bf) bf.setAttribute('aria-hidden', 'true');
          });
        }
      }

      if (e.key && e.key.length === 1) {
        e.preventDefault();
        targetInput.focus();
        targetInput.value += e.key;
        triggerFn();
      } else if (e.key === 'Backspace') {
        if (targetInput.value.length > 0) {
          e.preventDefault();
          targetInput.focus();
          targetInput.value = targetInput.value.slice(0, -1);
          triggerFn();
        }
      }
    });

    if (searchClear) {
      searchClear.addEventListener('click', function () {
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        triggerGallerySearchChange();
      });
    }

    if (teamSearchClear) {
      teamSearchClear.addEventListener('click', function () {
        if (teamSearchInput) {
          teamSearchInput.value = '';
          teamSearchInput.focus();
        }
        triggerTeamSearchChange();
      });
    }

    // Team Empty State Show All button
    var teamEmptyClearBtn = document.getElementById('teamEmptyClearBtn');
    if (teamEmptyClearBtn) {
      teamEmptyClearBtn.addEventListener('click', function () {
        clearTeamFilter();
        if (teamSearchInput) {
          teamSearchInput.value = '';
          teamSearchInput.focus();
        }
      });
    }

    // Clear filter buttons
    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener('click', clearAllFilters);
    }
    if (emptyClearBtn) {
      emptyClearBtn.addEventListener('click', clearAllFilters);
    }
    var btnClearCatFilter = document.getElementById('btnClearCatFilter');
    if (btnClearCatFilter) {
      btnClearCatFilter.addEventListener('click', clearAllFilters);
    }

    // Mobile nav toggle
    if (navToggleBtn && mobileNavEl) {
      navToggleBtn.addEventListener('click', function () {
        var expanded = this.getAttribute('aria-expanded') === 'true';
        this.setAttribute('aria-expanded', !expanded ? 'true' : 'false');
        mobileNavEl.hidden = expanded;
      });
    }

    // Modals
    initRequestUrlModal();
    initAvatarPreviewModal();

    // Export Bookmarks button trigger
    var btnExportBookmarks = document.getElementById('btnExportBookmarks');
    if (btnExportBookmarks) {
      btnExportBookmarks.addEventListener('click', function (e) {
        e.preventDefault();
        window.location.hash = '#/bookmarks';
      });
    }

    // Footer author link: scroll cleanly to top if already viewing mm/tinghah
    var footerAuthorLink = document.getElementById('siteFooterAuthor');
    if (footerAuthorLink) {
      footerAuthorLink.addEventListener('click', function () {
        if (window.location.hash === '#/team?member=mm/tinghah') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }

    // Hash routing
    window.addEventListener('hashchange', handleRoute);

    // Recalculate 2-row tag wrap on viewport resize
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(applyTagRowsCap, 120);
    });

    // Locale change event (instant 0ms update, tag buttons never flicker)
    window.addEventListener('pouchen:localechange', function () {
      startQuoteTypingAnimation();
      renderAboutTaglines();
      renderCategoryDropdown();
      syncKeepCatTagUI();
      syncMultiTagUI();
      syncHideItHoverUI();
      updateTagTabActiveStates();
      applyTagRowsCap();
      renderBorderLegends();
      populateFormSelects();
      var route = getActiveRoute();
      if (route === 'team') {
      var plantParam = getTeamPlantParam();
      if (plantParam) {
        currentTeamPlant = plantParam;
        teamSearchQuery = '';
      }
        renderTeamView();
      } else if (route === 'feedback') {
        populateFormSelects();
        if (window.POUCHEN_FEEDBACK && window.POUCHEN_FEEDBACK.syncRegionNotice) {
          window.POUCHEN_FEEDBACK.syncRegionNotice();
        }
      } else if (route === 'bookmarks') {
        if (window.POUCHEN_BOOKMARKS && window.POUCHEN_BOOKMARKS.render) {
          window.POUCHEN_BOOKMARKS.render();
        }
      } else if (route === 'gallery') {
        updateGallery();
      }
    });

    // Dynamic data change event from Admin Hub
    window.addEventListener('pouchen:datachange', function () {
      syncHeaderMeta();
      renderCategoryDropdown();
      renderTagTabs();
      renderBorderLegends();
      updateGallery();
      populateFormSelects();
      renderAboutOrgTeams();
      if (getActiveRoute() === 'team') renderTeamView();
    });

    window.addEventListener('pouchen:crossregionloaded', function () {
      renderAboutOrgTeams();
      if (getActiveRoute() === 'gallery') updateGallery();
      if (getActiveRoute() === 'team') renderTeamView();
    });

    window.addEventListener('pouchen:areaschange', function () {
      renderAboutOrgTeams();
    });

    window.addEventListener('pouchen:areachange', function () {
      renderAboutOrgTeams();
      if (getActiveRoute() === 'team') {
        currentTeamPlant = 'all';
        teamSearchQuery = '';
        if (teamSearchInput) teamSearchInput.value = '';
        if (teamSearchClear) teamSearchClear.hidden = true;
        if (window.location.hash.indexOf('?') !== -1) {
          try { history.replaceState(null, '', '#/team'); } catch (e) {}
        }
      }
    });
  }


  function initAreaSwitcher() {
    var areaBtn = document.getElementById('headerAreaBtn');
    var areaMenu = document.getElementById('headerAreaMenu');
    var areaWrap = document.getElementById('headerAreaSwitchWrap');
    var curLabel = document.getElementById('currentAreaLabel');
    var mobileAreaBtns = document.querySelector('.mobile-area-btns');

    function renderAreaMenus() {
      var dm = window.POUCHEN_DATA_MANAGER;
      var areas = (dm && dm.getAvailableAreas)
        ? dm.getAvailableAreas()
        : Object.keys(window.POUCHEN_AREAS || {}).map(function (k) { return window.POUCHEN_AREAS[k]; });
      if (!areas || areas.length === 0) return;

      if (areaMenu) {
        var selectTitle = t('area.selectTitle');
        if (!selectTitle || selectTitle === 'area.selectTitle') selectTitle = 'Select Area Workspace';
        var menuHtml = '<div class="area-menu-header" data-i18n="area.selectTitle">' + escapeHtml(selectTitle) + '</div>';
        areas.forEach(function (a) {
          var flagSrc = a.flagSrc || a.flag || 'assets/flags/' + (a.filePrefix || 'mm') + '.svg';
          var sub = a.subtitle || ((a.ipPrefix ? (a.ipPrefix + 'x.x · ') : '') + (a.title || a.org || a.name));
          menuHtml += '<button type="button" class="area-opt" data-area="' + escapeHtml(a.id) + '">' +
            '<img src="' + escapeHtml(flagSrc) + '" alt="' + escapeHtml(a.id) + '" class="area-flag">' +
            '<span class="area-opt-info">' +
              '<strong>' + escapeHtml(a.name + ' (' + a.id + ')') + '</strong>' +
              '<small>' + escapeHtml(sub) + '</small>' +
            '</span>' +
          '</button>';
        });
        areaMenu.innerHTML = menuHtml;
      }

      if (mobileAreaBtns) {
        mobileAreaBtns.innerHTML = areas.map(function (a) {
          return '<button type="button" class="mobile-area-btn" data-area="' + escapeHtml(a.id) + '">' + escapeHtml(a.id) + '</button>';
        }).join('');
      }

      syncAreaUI(dm ? dm.getCurrentArea() : 'MM');
    }

    function syncAreaUI(area) {
      var a = (area || (window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM')).toUpperCase();
      if (curLabel) curLabel.textContent = a;
      document.querySelectorAll('.area-opt').forEach(function (btn) {
        var isMatch = btn.getAttribute('data-area') === a;
        btn.classList.toggle('active', isMatch);
        btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });
      document.querySelectorAll('.mobile-area-btn').forEach(function (btn) {
        var isMatch = btn.getAttribute('data-area') === a;
        btn.classList.toggle('active', isMatch);
      });
      var subEl = document.getElementById('headerAreaSub');
      if (subEl && window.POUCHEN_AREAS && window.POUCHEN_AREAS[a]) {
        subEl.textContent = window.POUCHEN_AREAS[a].org;
      }
    }

    renderAreaMenus();

    if (areaBtn && areaMenu) {
      areaBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = !areaMenu.hidden;
        areaMenu.hidden = isOpen;
        areaBtn.setAttribute('aria-expanded', String(!isOpen));
      });

      document.addEventListener('click', function (e) {
        if (areaWrap && !areaWrap.contains(e.target)) {
          areaMenu.hidden = true;
          areaBtn.setAttribute('aria-expanded', 'false');
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !areaMenu.hidden) {
          areaMenu.hidden = true;
          areaBtn.setAttribute('aria-expanded', 'false');
          areaBtn.focus();
        }
      });

      areaMenu.addEventListener('click', function (e) {
        var opt = e.target && e.target.closest ? e.target.closest('.area-opt') : null;
        if (!opt) return;
        var targetArea = opt.getAttribute('data-area');
        if (targetArea && window.POUCHEN_DATA_MANAGER) {
          window.POUCHEN_DATA_MANAGER.switchArea(targetArea);
        }
        areaMenu.hidden = true;
        areaBtn.setAttribute('aria-expanded', 'false');
      });
    }

    if (mobileAreaBtns) {
      mobileAreaBtns.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.mobile-area-btn') : null;
        if (!btn) return;
        var targetArea = btn.getAttribute('data-area');
        if (targetArea && window.POUCHEN_DATA_MANAGER) {
          window.POUCHEN_DATA_MANAGER.switchArea(targetArea);
        }
      });
    }

    window.addEventListener('pouchen:areaschange', function () {
      renderAreaMenus();
    });

    window.addEventListener('pouchen:localechange', function () {
      renderAreaMenus();
    });

    window.addEventListener('pouchen:areachange', function (e) {
      syncAreaUI(e.detail && e.detail.area);
      syncDetectedIpUI();
    });

    syncAreaUI(window.POUCHEN_DATA_MANAGER ? window.POUCHEN_DATA_MANAGER.getCurrentArea() : 'MM');

    function syncDetectedIpUI(ip) {
      var clientIp = (ip !== undefined) ? ip : (window.POUCHEN_DETECTED_IP || null);

      var el = document.getElementById('headerDetectedIp');
      var txt = document.getElementById('headerIpText');
      var regTag = document.getElementById('headerIpRegion');
      if (!el || !txt) return;

      if (clientIp) {
        txt.textContent = 'IP';
        el.classList.remove('not-detected');
        var reg = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.getIpRegion)
          ? window.POUCHEN_DATA_MANAGER.getIpRegion(clientIp)
          : null;
        var regCode = reg ? reg.code : '--';
        if (regTag) {
          regTag.textContent = regCode;
        }
        el.title = 'Client Machine IPv4: ' + clientIp + (reg ? ' (' + reg.name + ')' : '') + ' — Click to inspect';
      } else {
        txt.textContent = 'IP';
        el.classList.add('not-detected');
        if (regTag) {
          regTag.textContent = '--';
        }
        el.title = 'Client IPv4 not detected — Click to inspect / auto detect';
      }
      el.style.display = 'inline-flex';
    }

    syncDetectedIpUI();
    window.addEventListener('pouchen:ipdetected', function (e) {
      var detectedIp = e && e.detail ? e.detail.ip : null;
      syncDetectedIpUI(detectedIp);
      var modalEl = document.getElementById('clientIpModal');
      var inpEl = document.getElementById('clientIpInput');
      if (modalEl && !modalEl.hidden && inpEl) {
        inpEl.value = detectedIp || '';
        updateIpModalRegionAlert(detectedIp || '');
      }
    });

    // Client IP Status Modal (Read-only auto-detected IP + Auto Detect & Clear)
    var clientIpBtn = document.getElementById('headerDetectedIp');
    var clientIpModal = document.getElementById('clientIpModal');
    var clientIpInput = document.getElementById('clientIpInput');
    var clientIpClose = document.getElementById('clientIpModalClose');
    var clientIpReset = document.getElementById('clientIpResetBtn');
    var clientIpClear = document.getElementById('clientIpClearBtn');
    var clientIpRegionName = document.getElementById('clientIpRegionName');
    var clientIpStatusBadge = document.getElementById('clientIpStatusBadge');
    var clientIpRoutedArea = document.getElementById('clientIpRoutedArea');
    var clientIpStatusText = document.getElementById('clientIpStatusText');

    function updateIpModalRegionAlert(val) {
      var s = String(val || '').trim();
      var regCode = '--';
      var regName = 'None';
      var matchText = 'No internal IPv4 address detected. Click Auto Detect to scan network interface.';
      var dm = window.POUCHEN_DATA_MANAGER;
      var curArea = (dm ? dm.getCurrentArea() : 'MM').toUpperCase();

      if (!s) {
        regCode = '--';
        regName = curArea + ' Workspace (Active)';
        matchText = 'No internal IPv4 address detected. Click Auto Detect to scan network interface.';
      } else {
        var reg = (dm && dm.getIpRegion) ? dm.getIpRegion(s) : null;
        if (reg && reg.code && reg.code !== 'LAN') {
          regCode = reg.code;
          regName = reg.name;
          var areaMeta = (window.POUCHEN_AREAS && window.POUCHEN_AREAS[regCode]) || null;
          if (regCode === 'MM') matchText = t('clientIp.matchedMm') || 'Matched Myanmar factory subnet -> MM Workspace';
          else if (regCode === 'TW') matchText = t('clientIp.matchedTw') || 'Matched Taiwan factory subnet -> TW Workspace';
          else if (regCode === 'VN') matchText = t('clientIp.matchedVn') || 'Matched Vietnam factory subnet -> VN Workspace';
          else matchText = 'Matched ' + (areaMeta ? areaMeta.name : regCode) + ' subnet (' + (areaMeta && areaMeta.ipPrefix ? areaMeta.ipPrefix + 'x.x' : s) + ') -> ' + regCode + ' Workspace';
        } else {
          regCode = 'LAN';
          regName = 'Internal Network';
          matchText = t('clientIp.matchedOther') || 'Matched internal network IPv4';
        }
      }

      if (clientIpRegionName) {
        clientIpRegionName.textContent = matchText;
      }
      if (clientIpStatusBadge) {
        clientIpStatusBadge.textContent = regCode;
      }
      if (clientIpRoutedArea) {
        clientIpRoutedArea.textContent = regName;
      }
      if (clientIpStatusText) {
        clientIpStatusText.textContent = s ? s : ((window.t ? window.t('clientIp.notDetected') : '') || 'Not detected');
      }
    }

    if (clientIpBtn && clientIpModal) {
      clientIpBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (window.POUCHEN_I18N && window.POUCHEN_I18N.applyDOMTranslations) {
          window.POUCHEN_I18N.applyDOMTranslations();
        }
        var curIp = window.POUCHEN_DETECTED_IP || '';
        if (clientIpInput) {
          clientIpInput.value = curIp;
          updateIpModalRegionAlert(curIp);
        }
        clientIpModal.hidden = false;
      });

      if (clientIpClose) {
        clientIpClose.addEventListener('click', function () {
          clientIpModal.hidden = true;
        });
      }

      if (clientIpClear) {
        clientIpClear.addEventListener('click', function () {
          try {
            localStorage.removeItem('pouchen_client_ip');
            localStorage.removeItem('pouchen.detected_area');
            localStorage.removeItem('pouchen.ip_mic_permission');
          } catch (e) {}
          if (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.setClientIp) {
            window.POUCHEN_DATA_MANAGER.setClientIp(null);
          } else {
            window.POUCHEN_DETECTED_IP = null;
            syncDetectedIpUI(null);
          }
          if (clientIpInput) {
            clientIpInput.value = '';
            updateIpModalRegionAlert('');
          }
        });
      }

      if (clientIpReset) {
        clientIpReset.addEventListener('click', function () {
          var btn = this;
          var originalHtml = btn.innerHTML;
          btn.disabled = true;
          btn.innerHTML = '<span>Detecting…</span>';

          if (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.detectLocalIp) {
            window.POUCHEN_DATA_MANAGER.detectLocalIp(true, { forceFresh: true, explicit: true }).then(function (ip) {
              btn.disabled = false;
              btn.innerHTML = originalHtml;
              if (ip) {
                if (clientIpInput) {
                  clientIpInput.value = ip;
                  updateIpModalRegionAlert(ip);
                }
                if (window.POUCHEN_DATA_MANAGER.setClientIp) {
                  window.POUCHEN_DATA_MANAGER.setClientIp(ip);
                }
                syncDetectedIpUI(ip);
                var reg = window.POUCHEN_DATA_MANAGER.getIpRegion(ip);
                if (reg && reg.code && reg.code !== 'LAN' && window.POUCHEN_AREAS && window.POUCHEN_AREAS[reg.code]) {
                  var curArea = window.POUCHEN_DATA_MANAGER.getCurrentArea();
                  if (curArea !== reg.code && window.POUCHEN_DATA_MANAGER.switchArea) {
                    window.POUCHEN_DATA_MANAGER.switchArea(reg.code);
                  }
                }
              } else {
                if (window.POUCHEN_DATA_MANAGER.setClientIp) {
                  window.POUCHEN_DATA_MANAGER.setClientIp(null);
                }
                if (clientIpInput) {
                  clientIpInput.value = '';
                  updateIpModalRegionAlert('');
                }
                syncDetectedIpUI(null);
                alert('Could not detect local IPv4. Please allow microphone permission in your browser site settings to unmask mDNS local IP.');
              }
            }).catch(function () {
              btn.disabled = false;
              btn.innerHTML = originalHtml;
            });
          } else {
            btn.disabled = false;
            btn.innerHTML = originalHtml;
          }
        });
      }

      clientIpModal.addEventListener('click', function (e) {
        if (e.target === clientIpModal) clientIpModal.hidden = true;
      });

      window.addEventListener('pouchen:localechange', function () {
        if (!clientIpModal.hidden && clientIpInput) {
          updateIpModalRegionAlert(clientIpInput.value.trim());
        }
      });
    }
  }

  /* =========================================================
     Live Release Sync & Force Reload (Pinned Tabs / Cache Bust)
     ========================================================= */
  var RELOAD_GUARD_KEY = 'pouchen.reload_guard';
  var UPDATE_POLL_INTERVAL_MS = 120000;
  var UPDATE_CHECK_THROTTLE_MS = 15000;
  var initialServerMetaKey = null;
  var lastUpdateCheckAt = 0;
  var updateCheckInFlight = null;
  var pendingReleaseInfo = null;
  var dismissedUpdateKey = null;
  var liveReleaseSyncInitialized = false;

  function getClientBuildId() {
    try {
      var meta = document.querySelector('meta[name="app-build"]');
      return (meta && meta.getAttribute('content') ? meta.getAttribute('content') : 'dev').trim() || 'dev';
    } catch (e) {
      return 'dev';
    }
  }

  function hasUnsavedFormDraft() {
    var ids = ['fbMessage', 'subName', 'subUrl', 'subDesc', 'reqSystemName', 'reqSystemUrl'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && String(el.value || '').trim().length > 0) return true;
    }
    return false;
  }

  function canAutoReloadSafely(isStartup) {
    if (isStartup) return true;
    if (getActiveRoute() === 'admin') return false;
    var dm = window.POUCHEN_DATA_MANAGER;
    if (dm && dm.getGitDiffSummary) {
      try {
        var diff = dm.getGitDiffSummary();
        if (diff && diff.files && diff.files.length > 0) return false;
      } catch (e) {}
    }
    if (hasUnsavedFormDraft()) return false;
    return true;
  }

  function clearNonDirtyCatalogCaches() {
    var keys = Object.keys(window.POUCHEN_AREAS || { MM: 1, TW: 1, VN: 1 });
    keys.forEach(function (areaCode) {
      try {
        var k = 'pouchen.catalog_data.' + areaCode.toLowerCase();
        var raw = localStorage.getItem(k);
        if (!raw) return;
        var parsed = JSON.parse(raw);
        if (!parsed || !parsed._localDirty) {
          localStorage.removeItem(k);
        }
      } catch (e) {}
    });
  }

  function forceHardReload(targetKey, options) {
    options = options || {};
    var bypassGuard = !!options.bypassGuard;
    var clearCatalogCache = options.clearCatalogCache !== false;

    if (!bypassGuard && targetKey) {
      try {
        var rawGuard = sessionStorage.getItem(RELOAD_GUARD_KEY);
        if (rawGuard) {
          var guard = JSON.parse(rawGuard);
          if (guard && guard.target === targetKey) {
            var age = Date.now() - (guard.at || 0);
            if (age < 15000 || (guard.count || 0) >= 2) {
              return false;
            }
          }
        }
      } catch (e) {}
    }

    try {
      var prev = null;
      try { prev = JSON.parse(sessionStorage.getItem(RELOAD_GUARD_KEY) || 'null'); } catch (e) {}
      var nextCount = (prev && prev.target === targetKey) ? ((prev.count || 0) + 1) : 1;
      sessionStorage.setItem(RELOAD_GUARD_KEY, JSON.stringify({
        target: targetKey || ('manual-' + Date.now()),
        at: Date.now(),
        count: nextCount
      }));
    } catch (e) {}

    if (clearCatalogCache) {
      clearNonDirtyCatalogCaches();
    }

    var tasks = [];
    if (window.caches && typeof window.caches.keys === 'function') {
      tasks.push(
        window.caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return window.caches.delete(k); }));
        }).catch(function () {})
      );
    }
    if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function') {
      tasks.push(
        navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.update().catch(function () {}); }));
        }).catch(function () {})
      );
    }
    try {
      var cleanPathUrl = window.location.origin + window.location.pathname;
      tasks.push(fetch(cleanPathUrl, { cache: 'reload' }).catch(function () {}));
      var indexUrl = new URL('index.html', window.location.href).href;
      if (indexUrl !== cleanPathUrl) {
        tasks.push(fetch(indexUrl, { cache: 'reload' }).catch(function () {}));
      }
    } catch (e) {}

    var timeoutPromise = new Promise(function (resolve) { setTimeout(resolve, 1200); });
    Promise.race([Promise.all(tasks), timeoutPromise]).then(function () {
      try {
        var nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('_r', Date.now().toString(36));
        window.location.replace(nextUrl.toString());
      } catch (e) {
        window.location.reload();
      }
    });
    return true;
  }

  function setReloadBtnPendingState(hasUpdate) {
    var btn = document.getElementById('forceReloadBtn');
    if (btn) btn.classList.toggle('has-update', !!hasUpdate);
  }

  function showUpdateBanner(releaseInfo) {
    pendingReleaseInfo = releaseInfo || pendingReleaseInfo;
    if (!pendingReleaseInfo) return;
    setReloadBtnPendingState(true);
    if (dismissedUpdateKey && dismissedUpdateKey === pendingReleaseInfo.key) return;

    var existing = document.getElementById('appUpdateBanner');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    var banner = document.createElement('div');
    banner.id = 'appUpdateBanner';
    banner.className = 'app-update-banner';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');

    var verText = pendingReleaseInfo.version ? String(pendingReleaseInfo.version).trim() : '';
    var descText = verText ? t('update.desc', { version: verText }) : t('update.descSimple');

    banner.innerHTML =
      '<div class="app-update-top">' +
      '  <div class="app-update-icon" aria-hidden="true">' +
      '    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>' +
      '      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>' +
      '    </svg>' +
      '  </div>' +
      '  <div>' +
      '    <h4 class="app-update-title">' + escapeHtml(t('update.title')) + '</h4>' +
      '    <p class="app-update-desc">' + escapeHtml(descText) + '</p>' +
      '  </div>' +
      '</div>' +
      '<div class="app-update-actions">' +
      '  <button type="button" class="btn btn-sm btn-ghost" id="btnUpdateLater">' + escapeHtml(t('update.later')) + '</button>' +
      '  <button type="button" class="btn btn-sm btn-primary" id="btnUpdateReloadNow">' + escapeHtml(t('update.reloadNow')) + '</button>' +
      '</div>';

    document.body.appendChild(banner);

    banner.querySelector('#btnUpdateLater').addEventListener('click', function () {
      dismissedUpdateKey = pendingReleaseInfo ? pendingReleaseInfo.key : null;
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    });

    banner.querySelector('#btnUpdateReloadNow').addEventListener('click', function () {
      var btn = this;
      btn.disabled = true;
      forceHardReload(pendingReleaseInfo ? pendingReleaseInfo.key : null, { bypassGuard: true, clearCatalogCache: true });
    });
  }

  function fetchReleaseJsonNoCache(path) {
    var ts = Date.now();
    return fetch(path + '?_ts=' + ts, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json().catch(function () { return null; });
      })
      .catch(function () { return null; });
  }

  function checkForAppUpdate(options) {
    options = options || {};
    var isStartup = !!options.isStartup;
    var force = !!options.force;
    var now = Date.now();

    if (!isStartup && !force && (now - lastUpdateCheckAt) < UPDATE_CHECK_THROTTLE_MS) {
      return Promise.resolve(false);
    }
    if (updateCheckInFlight) return updateCheckInFlight;

    lastUpdateCheckAt = now;
    updateCheckInFlight = Promise.all([
      fetchReleaseJsonNoCache('version.json'),
      fetchReleaseJsonNoCache('data/meta.json')
    ]).then(function (results) {
      updateCheckInFlight = null;
      var verData = results[0];
      var metaData = results[1];
      if (!verData && !metaData) return false;

      var clientBuild = getClientBuildId();
      var serverBuild = (verData && typeof verData.buildId === 'string') ? verData.buildId.trim() : '';
      var serverVersion = (metaData && metaData.version) || (verData && verData.version) || '';
      var serverUpdated = (metaData && metaData.updatedAt) || (verData && verData.updatedAt) || '';
      var serverMetaKey = (serverVersion || serverUpdated) ? (serverVersion + '|' + serverUpdated) : '';

      if (!initialServerMetaKey && serverMetaKey) {
        initialServerMetaKey = serverMetaKey;
      }

      var hasNewBuild = Boolean(serverBuild && serverBuild !== 'dev' && serverBuild !== clientBuild);
      var hasNewMeta = Boolean(!isStartup && initialServerMetaKey && serverMetaKey && serverMetaKey !== initialServerMetaKey);

      if (!hasNewBuild && !hasNewMeta) {
        return false;
      }

      var releaseKey = (serverBuild && serverBuild !== 'dev') ? serverBuild : serverMetaKey;
      var info = { key: releaseKey, version: serverVersion, buildId: serverBuild };

      if (canAutoReloadSafely(isStartup)) {
        if (forceHardReload(releaseKey, { clearCatalogCache: true })) {
          return true;
        }
      }

      showUpdateBanner(info);
      return true;
    }).catch(function () {
      updateCheckInFlight = null;
      return false;
    });

    return updateCheckInFlight;
  }

  function initLiveReleaseSync() {
    var reloadBtn = document.getElementById('forceReloadBtn');
    if (reloadBtn && !reloadBtn._boundForceReload) {
      reloadBtn._boundForceReload = true;
      reloadBtn.addEventListener('click', function () {
        var dm = window.POUCHEN_DATA_MANAGER;
        if (dm && dm.getGitDiffSummary) {
          try {
            var diff = dm.getGitDiffSummary();
            if (diff && diff.files && diff.files.length > 0) {
              if (!window.confirm(t('reload.confirmUnsaved'))) {
                return;
              }
            }
          } catch (e) {}
        }
        reloadBtn.classList.add('is-reloading');
        reloadBtn.disabled = true;
        showToast(t('reload.reloadingToast'), 2000);
        forceHardReload(null, { bypassGuard: true, clearCatalogCache: true });
      });
    }

    if (liveReleaseSyncInitialized) return;
    liveReleaseSyncInitialized = true;

    window.POUCHEN_FORCE_RELOAD = function () {
      return forceHardReload(null, { bypassGuard: true, clearCatalogCache: true });
    };
    window.POUCHEN_CHECK_UPDATE = function () {
      return checkForAppUpdate({ force: true });
    };

    checkForAppUpdate({ isStartup: true, force: true });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        checkForAppUpdate();
      }
    });
    window.addEventListener('focus', function () {
      checkForAppUpdate();
    });
    setInterval(function () {
      if (document.visibilityState === 'visible') {
        checkForAppUpdate();
      }
    }, UPDATE_POLL_INTERVAL_MS);

    window.addEventListener('pouchen:localechange', function () {
      if (pendingReleaseInfo && document.getElementById('appUpdateBanner')) {
        showUpdateBanner(pendingReleaseInfo);
      }
    });
  }

  function initStickyHeaderAndPwa() {
    // 1. Shrink header & freeze filter panel on scroll
    var header = document.getElementById('siteHeader');
    function onScroll() {
      var scrolled = (window.scrollY || window.pageYOffset || 0) > 36;
      if (header) header.classList.toggle('header-scrolled', scrolled);
      document.body.classList.toggle('is-scrolled', scrolled);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 2. Register minimal Service Worker for Desktop App installability (never HTTP-cache sw.js)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
        .then(function (reg) {
          if (reg && typeof reg.update === 'function') {
            reg.update().catch(function () {});
          }
        })
        .catch(function () {});
    }

    // 3. Desktop App Install Prompt
    var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    var isInstalled = false;
    var neverShow = false;
    try {
      isInstalled = localStorage.getItem('pouchen.pwa_installed') === 'true';
      neverShow = localStorage.getItem('pouchen.pwa_never_show') === 'true';
    } catch (e) {}

    if (isStandalone || isInstalled || neverShow) return;

    var deferredPrompt = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
    });
    window.addEventListener('appinstalled', function () {
      try { localStorage.setItem('pouchen.pwa_installed', 'true'); } catch (ex) {}
      var b = document.getElementById('pwaInstallBanner');
      if (b && b.parentNode) b.parentNode.removeChild(b);
    });

    function showInstallBanner() {
      if (document.getElementById('pwaInstallBanner')) return;
      var banner = document.createElement('div');
      banner.id = 'pwaInstallBanner';
      banner.className = 'pwa-install-banner';
      banner.setAttribute('role', 'dialog');
      banner.setAttribute('aria-label', t('pwa.title'));
      banner.innerHTML =
        '<div class="pwa-install-top">' +
        '  <img src="assets/LOGO.png" alt="Pouchen Logo" class="pwa-install-logo">' +
        '  <div>' +
        '    <h4 class="pwa-install-title">' + escapeHtml(t('pwa.title')) + '</h4>' +
        '    <p class="pwa-install-desc">' + escapeHtml(t('pwa.desc')) + '</p>' +
        '  </div>' +
        '</div>' +
        '<div class="pwa-install-hint" id="pwaManualHint" hidden>' + escapeHtml(t('pwa.manualHint')) + '</div>' +
        '<div class="pwa-install-footer">' +
        '  <label class="pwa-never-chk">' +
        '    <input type="checkbox" id="chkPwaNeverShow">' +
        '    <span>' + escapeHtml(t('pwa.neverShow')) + '</span>' +
        '  </label>' +
        '  <div class="pwa-install-btns">' +
        '    <button type="button" class="btn btn-sm btn-ghost" id="btnPwaCancel">' + escapeHtml(t('pwa.cancel')) + '</button>' +
        '    <button type="button" class="btn btn-sm btn-primary" id="btnPwaInstall">' + escapeHtml(t('pwa.install')) + '</button>' +
        '  </div>' +
        '</div>';

      document.body.appendChild(banner);

      function dismiss() {
        var chk = banner.querySelector('#chkPwaNeverShow');
        if (chk && chk.checked) {
          try { localStorage.setItem('pouchen.pwa_never_show', 'true'); } catch (ex) {}
        }
        if (banner.parentNode) banner.parentNode.removeChild(banner);
      }

      banner.querySelector('#btnPwaCancel').addEventListener('click', dismiss);
      banner.querySelector('#chkPwaNeverShow').addEventListener('change', function () {
        if (this.checked) {
          try { localStorage.setItem('pouchen.pwa_never_show', 'true'); } catch (ex) {}
        } else {
          try { localStorage.removeItem('pouchen.pwa_never_show'); } catch (ex) {}
        }
      });

      banner.querySelector('#btnPwaInstall').addEventListener('click', function () {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          deferredPrompt.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') {
              try { localStorage.setItem('pouchen.pwa_installed', 'true'); } catch (ex) {}
              dismiss();
            }
            deferredPrompt = null;
          });
        } else {
          var hint = banner.querySelector('#pwaManualHint');
          if (hint) hint.hidden = false;
        }
      });
    }

    setTimeout(showInstallBanner, 1200);
  }

  function renderAboutOrgTeams() {
    var rowEl = document.getElementById('aboutOrgTeamsRow');
    if (!rowEl) return;

    var dm = window.POUCHEN_DATA_MANAGER;
    var arrowSvg = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>';

    var areas = (dm && dm.getAvailableAreas)
      ? dm.getAvailableAreas()
      : [{ id: 'MM', name: 'Myanmar' }, { id: 'TW', name: 'Taiwan' }, { id: 'VN', name: 'Vietnam' }];

    var html = '';
    areas.forEach(function (a) {
      var code = String(a.id || '').toUpperCase();
      var lower = code.toLowerCase();
      html += '<a href="#/team?member=' + encodeURIComponent(lower + '/') + '" class="m-tag m-tag-link" title="Browse ' + escapeHtml(a.name || code) + ' (' + escapeHtml(code) + ') IT Team">' +
        '<span>' + escapeHtml(code) + ' Team (' + escapeHtml(lower) + '/)</span>' +
        arrowSvg +
      '</a>';
    });

    var teams = (dm && dm.getAllRegionTeams) ? dm.getAllRegionTeams() : [];
    teams.forEach(function (tm) {
      var areaBadge = (tm.areas && tm.areas.length > 0) ? tm.areas.join('/') : (tm.primaryArea || '');
      var targetArea = tm.primaryArea || 'MM';
      var href = '#/team?area=' + encodeURIComponent(targetArea) + '&plant=' + encodeURIComponent(tm.name);
      html += '<a href="' + href + '" class="m-tag m-tag-link" title="View ' + escapeHtml(tm.name) + ' (' + escapeHtml(areaBadge) + ' · ' + tm.count + ' member' + (tm.count === 1 ? '' : 's') + ')">' +
        (areaBadge ? '<span class="m-tag-area">' + escapeHtml(areaBadge) + '</span>' : '') +
        '<span>' + escapeHtml(tm.name) + '</span>' +
        arrowSvg +
      '</a>';
    });

    rowEl.innerHTML = html;

    if (dm && dm.fetchAllRegionMembers && !rowEl._crossFetched) {
      rowEl._crossFetched = true;
      dm.fetchAllRegionMembers();
    }
  }

  function renderAboutTaglines() {
    var listEl = document.getElementById('aboutTaglinesList');
    if (!listEl) return;
    var keys = ['gallery.tagline1', 'gallery.tagline2', 'gallery.tagline3'];
    var html = '';
    keys.forEach(function (k) {
      var raw = t(k);
      if (!raw || raw === k) return;
      var formatted = escapeHtml(raw).replace(/\[\[(.*?)\]\]/g, '<span class="tagline-accent">$1</span>');
      html += '<li class="about-tagline-item">' + formatted + '</li>';
    });
    listEl.innerHTML = html;
  }

  /* =========================================================
     About Page Interactive Architecture, Workflows & Live Code
     ========================================================= */
  var aboutBlueprintInitialized = false;
  var aboutWfAutoTimer = null;
  var aboutCodeTimer = null;

  function initAboutBlueprint() {
    var archDetailEl = document.getElementById('archNodeDetail');
    var wfTrackEl = document.getElementById('aboutWorkflowTrack');
    var codePreEl = document.getElementById('aboutCodeAnimPre');
    var codeToggleBtn = document.getElementById('btnCodeAnimToggle');
    if (!archDetailEl && !wfTrackEl && !codePreEl) return;

    var ARCH_NODES = {
      client: {
        badge: 'Frontend-Only SPA (No Auth / No DB)',
        title: 'Pure HTML5 + CSS3 Design Tokens + Modular Vanilla JS',
        desc: '100% client-side SPA with zero backend server, no database, no server-side auth, zero npm build step, and zero external CDN calls. Renders the 5-col grid, 3D flip IT cards, serial sorting, and inline SVGs directly in browser memory.'
      },
      router: {
        badge: 'Region & IP Auto-Router',
        title: 'WebRTC Local IPv4 Subnet Detection + Workspace Switcher',
        desc: 'Detects factory LAN subnets (172.23.x.x -> MM, 172.17.x.x -> TW, 172.22.x.x -> VN), caches session routing permission, and resolves cross-region team prefixes (mm/, tw/, vn/).'
      },
      data: {
        badge: 'Multi-Area JSON Repository',
        title: 'Isolated Area Catalogs + Shared Icon Manifest (data/*.json)',
        desc: 'Loads serial-sorted {mm,tw,vn}systems.json, categories.json, tags.json, and members.json alongside common meta.json and data/icons.json (assets/icons/*) with parallel cross-region lookup cache.'
      },
      devops: {
        badge: 'GitLab CI/CD Automation',
        title: 'Single-Branch Static Deployment via .gitlab-ci.yml -> Pages',
        desc: 'Commits pushed to main trigger GitLab Runner to publish static assets, JSON catalogs, locales, and runtime config.js directly onto internal GitLab Pages with zero backend servers.'
      },
      admin: {
        badge: 'Admin Hub & Sync Engine',
        title: 'GitLab PAT Auth (shortcutkey) + Pure JS XLSX + Git Diff',
        desc: 'Includes GitLab PAT push-verified access, serial-sorted CRUD catalogs, ICONS usage manager, Git Diff inspector, 5-sheet .xlsx sync, and GitLab API v4 multi-file commits.'
      }
    };

    var WORKFLOWS = {
      startup: [
        { step: '01', title: 'Probe LAN IPv4', sub: 'WebRTC / session cache identifies 172.23.x.x subnet' },
        { step: '02', title: 'Select Area JSON', sub: 'Routes MM / TW / VN dataset + common meta & icons.json' },
        { step: '03', title: 'Render 5-Col Grid', sub: 'Pins sort first, category/tag pills stay locked without flicker' },
        { step: '04', title: 'Deep-Link Ready', sub: 'Syncs #/gallery?cat=..., #/team?member=mm/..., & locale' }
      ],
      deploy: [
        { step: '01', title: 'Admin Workspace', sub: 'Press the admin shortcutkey & authenticate with GitLab PAT' },
        { step: '02', title: 'Excel / ICONS Stage', sub: 'Import/export 4-sheet .xlsx or upload base64 icons to manifest' },
        { step: '03', title: 'GitLab API Commit', sub: 'Batches JSON + data/icons.json + binary assets to branch main' },
        { step: '04', title: 'Pages Live Deploy', sub: '.gitlab-ci.yml copies static SPA & config.js to internal Pages' }
      ],
      support: [
        { step: '01', title: '3D IT Card Flip', sub: 'Click System IT button to flip card for Main/Backup IT + Ext' },
        { step: '02', title: 'Cross-Region Search', sub: 'Filter Team via mm/, tw/, vn/ prefix across all Pouchen regions' },
        { step: '03', title: 'Direct Contact', sub: 'One-click Ext, phone link, or mailto:mpc.erp@pouchen.com.mm' },
        { step: '04', title: 'Teams / Bookmarks', sub: 'Send webhook requests to Teams/Telegram or export PMA bookmarks' }
      ]
    };

    var CODE_SNIPPETS = {
      ip: [
        '// js/data/systems.js — WebRTC LAN IPv4 -> Multi-Area Router',
        'function detectAreaFromIPv4(ip) {',
        '  if (/^172\\.23\\./.test(ip)) return "MM"; // Pouchen Myanmar',
        '  if (/^172\\.17\\./.test(ip)) return "TW"; // Taiwan HQ',
        '  if (/^172\\.22\\./.test(ip)) return "VN"; // Vietnam Plants',
        '  return getStoredArea() || "MM";',
        '}'
      ].join('\n'),
      git: [
        '// js/admin.js — Zero-Backend GitLab API v4 Multi-File Commit',
        'commitBatchToGitLab({',
        '  branch: "main",',
        '  commit_message: "chore(icons): sync workspace assets + icons.json",',
        '  actions: stageIconActions(pending).concat(areaCatalogActions)',
        '}); // Triggers internal .gitlab-ci.yml static Pages publish'
      ].join('\n'),
      xlsx: [
        '// js/excel.js — Pure Vanilla JS OpenXML (.xlsx) Builder',
        'var workbook = buildZipArchive([',
        '  buildSheetXml("Systems",    ["SlugId", "Name", "Url", "Tag"]),',
        '  buildSheetXml("Categories", categories),',
        '  buildSheetXml("Tags",       tags),',
        '  buildSheetXml("Members",    members)',
        ']); // Zero npm libraries required in offline intranet'
      ].join('\n')
    };

    function highlightCodeSnippet(text) {
      var escaped = escapeHtml(text || '');
      return escaped
        .replace(/(\/\/[^\n]*)/g, '<span class="tok-cmt">$1</span>')
        .replace(/(&quot;[^&]*?&quot;)/g, '<span class="tok-str">$1</span>')
        .replace(/\b(function|return|var|if|new|true|false)\b/g, '<span class="tok-kw">$1</span>')
        .replace(/\b(detectAreaFromIPv4|getStoredArea|commitBatchToGitLab|stageIconActions|buildZipArchive|buildSheetXml|test|concat)\b/g, '<span class="tok-fn">$1</span>')
        .replace(/\b(172|23|17|22)\b/g, '<span class="tok-num">$1</span>');
    }

    function setArchNode(nodeKey) {
      var info = ARCH_NODES[nodeKey] || ARCH_NODES.router;
      var nodes = document.querySelectorAll('.arch-node[data-arch-node]');
      nodes.forEach(function (n) {
        var active = n.getAttribute('data-arch-node') === nodeKey;
        n.classList.toggle('active', active);
      });
      if (archDetailEl) {
        archDetailEl.innerHTML =
          '<span class="arch-detail-badge">' + escapeHtml(info.badge) + '</span>' +
          '<div class="arch-detail-copy">' +
            '<strong>' + escapeHtml(info.title) + '</strong>' +
            '<span>' + escapeHtml(info.desc) + '</span>' +
          '</div>';
      }
    }

    var activeWf = 'startup';
    var activeWfStep = 0;

    function renderWorkflowLane(wfKey, stepIdx) {
      var list = WORKFLOWS[wfKey] || WORKFLOWS.startup;
      activeWf = wfKey;
      activeWfStep = stepIdx % list.length;
      document.querySelectorAll('.wf-tab[data-wf]').forEach(function (tab) {
        tab.classList.toggle('active', tab.getAttribute('data-wf') === wfKey);
      });
      if (!wfTrackEl) return;
      var html = '';
      list.forEach(function (item, idx) {
        var cls = 'wf-step' + (idx === activeWfStep ? ' active' : '');
        html += '<button type="button" class="' + cls + '" data-wf-idx="' + idx + '">' +
          '<span class="wf-step-num">' + escapeHtml(item.step) + '</span>' +
          '<span class="wf-step-body">' +
            '<span class="wf-step-title">' + escapeHtml(item.title) + '</span>' +
            '<span class="wf-step-sub">' + escapeHtml(item.sub) + '</span>' +
          '</span>' +
        '</button>';
        if (idx < list.length - 1) {
          html += '<span class="wf-connector" aria-hidden="true"></span>';
        }
      });
      wfTrackEl.innerHTML = html;
      wfTrackEl.querySelectorAll('.wf-step[data-wf-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var clicked = parseInt(this.getAttribute('data-wf-idx'), 10) || 0;
          renderWorkflowLane(activeWf, clicked);
        });
      });
    }

    var codeKeys = ['ip', 'git', 'xlsx'];
    var activeCodeKey = 'ip';
    var codeCharPos = 0;
    var codePaused = false;
    var codeHoldTicks = 0;

    function syncCodeTabs(key) {
      activeCodeKey = key;
      document.querySelectorAll('.code-tab[data-code]').forEach(function (tab) {
        tab.classList.toggle('active', tab.getAttribute('data-code') === key);
      });
    }

    function renderCodeFrame() {
      if (!codePreEl) return;
      var full = CODE_SNIPPETS[activeCodeKey] || '';
      var slice = full.slice(0, codeCharPos);
      codePreEl.innerHTML = highlightCodeSnippet(slice) + '<span class="code-cursor" aria-hidden="true"></span>';
    }

    function tickCodeAnim() {
      if (codePaused) return;
      if (getActiveRoute() !== 'about') return;
      var full = CODE_SNIPPETS[activeCodeKey] || '';
      if (codeCharPos < full.length) {
        codeCharPos = Math.min(full.length, codeCharPos + 3);
        renderCodeFrame();
        return;
      }
      codeHoldTicks += 1;
      if (codeHoldTicks >= 42) {
        codeHoldTicks = 0;
        var nextIdx = (codeKeys.indexOf(activeCodeKey) + 1) % codeKeys.length;
        syncCodeTabs(codeKeys[nextIdx]);
        codeCharPos = 0;
        renderCodeFrame();
      }
    }

    setArchNode('router');
    renderWorkflowLane('startup', 0);
    syncCodeTabs('ip');
    codeCharPos = (CODE_SNIPPETS.ip || '').length;
    renderCodeFrame();

    if (!aboutBlueprintInitialized) {
      aboutBlueprintInitialized = true;

      document.querySelectorAll('.arch-node[data-arch-node]').forEach(function (node) {
        node.addEventListener('click', function () {
          setArchNode(this.getAttribute('data-arch-node'));
        });
        node.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setArchNode(this.getAttribute('data-arch-node'));
          }
        });
      });

      document.querySelectorAll('.wf-tab[data-wf]').forEach(function (tab) {
        tab.addEventListener('click', function () {
          renderWorkflowLane(this.getAttribute('data-wf'), 0);
        });
      });

      document.querySelectorAll('.code-tab[data-code]').forEach(function (tab) {
        tab.addEventListener('click', function () {
          syncCodeTabs(this.getAttribute('data-code'));
          codeCharPos = 0;
          codeHoldTicks = 0;
          codePaused = false;
          if (codeToggleBtn) codeToggleBtn.textContent = 'Pause';
          renderCodeFrame();
        });
      });

      if (codeToggleBtn) {
        codeToggleBtn.addEventListener('click', function () {
          codePaused = !codePaused;
          this.textContent = codePaused ? 'Play' : 'Pause';
          if (!codePaused && codeCharPos >= (CODE_SNIPPETS[activeCodeKey] || '').length) {
            codeCharPos = 0;
            codeHoldTicks = 0;
          }
        });
      }

      if (aboutWfAutoTimer) clearInterval(aboutWfAutoTimer);
      aboutWfAutoTimer = setInterval(function () {
        if (getActiveRoute() !== 'about') return;
        renderWorkflowLane(activeWf, activeWfStep + 1);
      }, 2200);

      if (aboutCodeTimer) clearInterval(aboutCodeTimer);
      aboutCodeTimer = setInterval(tickCodeAnim, 65);
    }
  }

  var quoteCycleTimer = null;
  var quoteShimmerTimer = null;
  var quotePoolIndex = 0;

  function buildTaglinePool() {
    var i18n = window.POUCHEN_I18N;
    var cur = getLocale();
    var orderMap = {
      'en': ['en', 'my', 'zh-TW', 'vi'],
      'my': ['my', 'en', 'zh-TW', 'vi'],
      'zh-TW': ['zh-TW', 'en', 'my', 'vi'],
      'vi': ['vi', 'en', 'my', 'zh-TW']
    };
    var orderedLocales = orderMap[cur] || ['en', 'my', 'zh-TW', 'vi'];
    var keys = ['gallery.tagline1', 'gallery.tagline2', 'gallery.tagline3'];
    var fallback = {
      'gallery.tagline1': 'Just bookmark this [[one link]] — we’ll remember [[all your system URLs]] for you.',
      'gallery.tagline2': 'Remember [[one link]]. Access [[every system]].',
      'gallery.tagline3': '[[One portal link]] to bookmark — [[every factory & IT system URL]] ready when you need it.'
    };
    var pool = [];
    orderedLocales.forEach(function (loc) {
      var dict = (i18n && i18n.getDict) ? i18n.getDict(loc) : {};
      keys.forEach(function (k) {
        var txt = dict[k];
        if (txt) {
          pool.push({ lang: loc, text: txt });
        } else if (loc === 'en') {
          pool.push({ lang: 'en', text: fallback[k] });
        }
      });
    });
    if (pool.length === 0) {
      keys.forEach(function (k) { pool.push({ lang: 'en', text: fallback[k] }); });
    }
    return pool;
  }

  function tokenizeTagline(rawText, lang) {
    var tokens = [];
    var parts = rawText.split(/(\[\[.*?\]\])/g);
    parts.forEach(function (part) {
      if (!part) return;
      var isAccent = part.indexOf('[[') === 0 && part.slice(-2) === ']]';
      var clean = isAccent ? part.slice(2, -2) : part;
      if (lang === 'zh-TW' && clean.indexOf(' ') === -1) {
        // Split Chinese phrases into 2-char chunks for smooth staggered reveal
        for (var c = 0; c < clean.length; c += 2) {
          tokens.push({ text: clean.slice(c, c + 2), accent: isAccent });
        }
      } else {
        clean.trim().split(/\s+/).forEach(function (w) {
          if (w) tokens.push({ text: w, accent: isAccent });
        });
      }
    });
    return tokens;
  }

  function startQuoteTypingAnimation() {
    var el = document.getElementById('systemQuoteText');
    var banner = document.getElementById('systemQuoteBanner');
    if (!el || !banner) return;

    if (quoteCycleTimer) { clearTimeout(quoteCycleTimer); quoteCycleTimer = null; }
    if (quoteShimmerTimer) { clearTimeout(quoteShimmerTimer); quoteShimmerTimer = null; }

    var pool = buildTaglinePool();
    quotePoolIndex = 0;

    function showNext() {
      if (quotePoolIndex === 0 || pool.length < 9) {
        var latestPool = buildTaglinePool();
        if (latestPool.length > pool.length) pool = latestPool;
      }
      if (!pool.length) return;
      var item = pool[quotePoolIndex % pool.length];
      quotePoolIndex = (quotePoolIndex + 1) % pool.length;

      banner.classList.remove('shimmer-active');
      banner.setAttribute('data-quote-lang', item.lang);
      el.setAttribute('data-quote-lang', item.lang);
      el.setAttribute('lang', item.lang);

      var tokens = tokenizeTagline(item.text, item.lang);
      var html = '';
      tokens.forEach(function (tok, idx) {
        var cls = 'tagline-word' + (tok.accent ? ' tagline-accent' : '');
        html += '<span class="' + cls + '" style="animation-delay:' + (idx * 40) + 'ms">' + escapeHtml(tok.text) + '</span>';
      });
      el.innerHTML = html;

      var revealDuration = tokens.length * 40 + 420;
      quoteShimmerTimer = setTimeout(function () {
        banner.classList.add('shimmer-active');
      }, revealDuration);

      // 3 seconds after line finishes revealing, show next line in the loop pool
      quoteCycleTimer = setTimeout(showNext, revealDuration + 3000);
    }

    showNext();
  }

  // Initialize i18n first, then init app
  if (window.POUCHEN_I18N && window.POUCHEN_I18N.init) {
    window.POUCHEN_I18N.init().then(init);
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
