/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Main Application Orchestrator
 */

(function () {
  'use strict';

  var activeCategory = 'all';
  var activeTags = new Set();
  var searchQuery = '';
  var currentCols = 4; // Default: 4 cards per row
  var currentViewMode = 'grid'; // 'grid' or 'list'
  var currentTeamClickMode = 'open'; // 'open' (default direct launch) or 'gallery' (filter in gallery)
  try {
    var savedMode = localStorage.getItem('pouchen.team_click_mode');
    if (savedMode) currentTeamClickMode = savedMode;
  } catch (e) {}

  var searchInput = document.getElementById('searchInput');
  var searchClear = document.getElementById('searchClear');
  var categorySelectEl = document.getElementById('categorySelect');
  var tagChipsEl = document.getElementById('tagChips');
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

  /**
   * Render System Icon (Hero size: centered, ~50% width & 30% height of card)
   */
  function renderSystemIcon(iconPath) {
    if (!iconPath) iconPath = 'default';
    var isImage = iconPath.indexOf('/') !== -1 ||
      iconPath.indexOf('.') !== -1 ||
      iconPath.indexOf('http') === 0;

    if (isImage) {
      return '<img src="' + escapeHtml(iconPath) + '" class="system-icon-png" alt="logo" loading="lazy" onerror="this.style.display=\'none\'; this.nextElementSibling.style.display=\'flex\';">' +
        '<span style="display:none;" class="system-icon-svg-fallback">' + (ICONS.default) + '</span>';
    }

    return ICONS[iconPath] || ICONS.default;
  }

  /* Render Compact Category Dropdown with Real Actual System Counts */
  function renderCategoryDropdown() {
    if (!categorySelectEl) return;
    var categories = window.POUCHEN_CATEGORIES || [];
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var totalCount = allSystems.length;
    var lang = getLocale();
    var html = '';

    categories.forEach(function (cat) {
      var isSelected = activeCategory === cat.id;
      var label = t(cat.key);
      if (label === cat.key && cat.label) {
        label = cat.label[lang] || cat.label.en || cat.id;
      }

      var count = 0;
      if (cat.id === 'all') {
        count = totalCount;
        label = '📂 ' + label + ' (' + count + ')';
      } else {
        count = allSystems.filter(function (s) { return s.category === cat.id; }).length;
        label = label + ' (' + count + ')';
      }

      html += '<option value="' + cat.id + '" ' + (isSelected ? 'selected' : '') + '>' +
        escapeHtml(label) +
        '</option>';
    });

    categorySelectEl.innerHTML = html;
  }

  /* Render Compact Tag Tab Filter with Real System Counts */
  function renderTagTabs() {
    if (!tagChipsEl) return;
    var tags = window.POUCHEN_TAGS || [];
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var lang = getLocale();
    var isAllActive = activeTags.size === 0;
    var html = '';

    // First tab: [ All ] (matching reference screenshot)
    html += '<button type="button" class="tag-tab' + (isAllActive ? ' active' : '') + '" data-tag="all" aria-pressed="' + (isAllActive ? 'true' : 'false') + '">';
    html += '  <span class="tag-icon">🔗</span> All';
    html += '</button>';

    // Tag tabs
    tags.forEach(function (tag) {
      var isSelected = activeTags.has(tag.id);
      var label = t(tag.key);
      if (label === tag.key && tag.label) {
        label = tag.label[lang] || tag.label.en || tag.id;
      }

      var count = allSystems.filter(function (s) {
        return (s.tags || []).indexOf(tag.id) !== -1;
      }).length;

      // Don't render empty tags
      if (count === 0 && !isSelected) return;

      html += '<button type="button" class="tag-tab' + (isSelected ? ' active' : '') + '" data-tag="' + tag.id + '" aria-pressed="' + (isSelected ? 'true' : 'false') + '">';
      html += '  <span class="tag-icon">🏷️</span> ' + escapeHtml(label.toUpperCase());
      html += '</button>';
    });

    tagChipsEl.innerHTML = html;

    tagChipsEl.querySelectorAll('.tag-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tagId = this.getAttribute('data-tag');
        if (tagId === 'all') {
          activeTags.clear();
          activeCategory = 'all';
          if (categorySelectEl) categorySelectEl.value = 'all';
        } else {
          if (activeTags.has(tagId)) {
            activeTags.delete(tagId);
          } else {
            activeTags.add(tagId);
          }
        }
        renderTagTabs();
        updateGallery();
        syncUrlState();
      });
    });
  }

  /* Density & View Mode Setup *//* Density & View Mode Setup */
  function applyDensity(density) {
    var d = (density || 'l').toLowerCase();
    if (d === '3' || d === 'l') d = 'l';
    else if (d === '5' || d === 's') d = 's';
    else d = 'm';

    try {
      localStorage.setItem('pouchen.density', d);
    } catch (e) {}

    if (cardGridEl) {
      cardGridEl.classList.remove('density-s', 'density-m', 'density-l', 'cols-3', 'cols-4', 'cols-5');
      cardGridEl.classList.add('density-' + d);
      if (d === 's') cardGridEl.classList.add('cols-5');
      else if (d === 'm') cardGridEl.classList.add('cols-4');
      else cardGridEl.classList.add('cols-4');
    }

    var btns = document.querySelectorAll('.density-btn');
    btns.forEach(function (btn) {
      var btnD = btn.getAttribute('data-density') || (btn.getAttribute('data-cols') === '5' ? 's' : btn.getAttribute('data-cols') === '3' ? 'l' : 'm');
      btn.classList.toggle('active', btnD === d);
    });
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

  /* Filter Catalog */
  function getFilteredSystems() {
    var list = window.POUCHEN_SYSTEMS || [];
    var lang = getLocale();
    var q = searchQuery.trim().toLowerCase();

    return list.filter(function (sys) {
      // Category match
      if (activeCategory !== 'all' && sys.category !== activeCategory) {
        return false;
      }

      // Tags match (card must match ALL active tags)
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

      // Search match
      if (q) {
        var nameEn = (sys.name && sys.name.en) ? sys.name.en.toLowerCase() : '';
        var nameLoc = (sys.name && sys.name[lang]) ? sys.name[lang].toLowerCase() : '';
        var descEn = (sys.description && sys.description.en) ? sys.description.en.toLowerCase() : '';
        var descLoc = (sys.description && sys.description[lang]) ? sys.description[lang].toLowerCase() : '';
        var tagsStr = (sys.tags || []).join(' ').toLowerCase();
        var idStr = (sys.id || '').toLowerCase();

        var matches = nameEn.indexOf(q) !== -1 ||
          nameLoc.indexOf(q) !== -1 ||
          descEn.indexOf(q) !== -1 ||
          descLoc.indexOf(q) !== -1 ||
          tagsStr.indexOf(q) !== -1 ||
          idStr.indexOf(q) !== -1;

        if (!matches) return false;
      }

      return true;
    });
  }

  /* Render Gallery (Grid and Table Views) */
  function updateGallery() {
    var filtered = getFilteredSystems();
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var lang = getLocale();
    var hasFilters = activeCategory !== 'all' || activeTags.size > 0 || searchQuery.trim() !== '';

    if (clearFiltersBtn) {
      clearFiltersBtn.hidden = !hasFilters;
    }

    // Update Result Counter with accurate actual counts
    if (resultCountEl) {
      if (hasFilters) {
        resultCountEl.textContent = filtered.length + ' / ' + allSystems.length + ' systems';
      } else {
        resultCountEl.textContent = allSystems.length + ' systems total';
      }
    }

    // Toggle Empty State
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

    // Ensure display states match current view mode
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
      var gridHtml = '';
      var teamList = window.POUCHEN_TEAM || [];

      filtered.forEach(function (sys) {
        var name = (sys.name && (sys.name[lang] || sys.name.en)) || sys.id;
        var desc = (sys.description && (sys.description[lang] || sys.description.en)) || '';
        var catKey = 'category.' + sys.category;
        var catLabel = t(catKey);
        if (catLabel === catKey) catLabel = (sys.category || 'OTHER').toUpperCase();
        var statusKey = 'status.' + (sys.status || 'active');
        var statusClass = 'badge-' + (sys.status || 'active');

        var handler = teamList.find(function (m) { return m.id === sys.handledBy; });

        // Truncate display URL (clean e.g. pmapcmshmesdcs.pouche...)
        var displayUrl = (sys.url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
        if (displayUrl.length > 34) displayUrl = displayUrl.slice(0, 32) + '…';

        // Tag pills for top-right corner of card (e.g. [B150] [PRD])
        var tagsHtml = '';
        (sys.tags || []).forEach(function (tagId) {
          var tagLabel = t('tag.' + tagId);
          if (tagLabel === 'tag.' + tagId) tagLabel = tagId;
          // Capitalize tag label for badge
          tagLabel = tagLabel.toUpperCase();
          tagsHtml += '<button type="button" class="card-tag-pill" data-tag="' + tagId + '" title="Filter: ' + escapeHtml(tagLabel) + '">' + escapeHtml(tagLabel) + '</button>';
        });

        // System Card Container (role=button, clickable to launch URL)
        gridHtml += '<article class="system-card" data-id="' + sys.id + '" data-url="' + escapeHtml(sys.url) + '" role="button" tabindex="0" title="' + escapeHtml(name) + '">';

        // Top-right corner tag badges
        gridHtml += '  <div class="card-top-tags">' + tagsHtml + '</div>';

        // Centered Hero Logo Box
        gridHtml += '  <div class="card-hero-icon" aria-hidden="true">' + renderSystemIcon(sys.icon) + '</div>';

        // Centered Content Info
        gridHtml += '  <div class="card-info">';
        gridHtml += '    <h2 class="card-title" title="' + escapeHtml(name) + '">' + escapeHtml(name) + '</h2>';
        gridHtml += '    <p class="card-desc" title="' + escapeHtml(desc) + '">' + escapeHtml(desc) + '</p>';
        gridHtml += '    <div class="card-url-row">';
        gridHtml += '      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/></svg>';
        gridHtml += '      <span class="card-url-text" title="' + escapeHtml(sys.url) + '">' + escapeHtml(displayUrl) + '</span>';
        gridHtml += '    </div>';

        // Assigned Support Member (Click navigates to IT Team page without opening URL)
        if (handler) {
          var handlerName = handler.nickname || handler.name.split(' ')[0];
          var handlerExt = handler.extension ? handler.extension.replace('Ext. ', '') : '';
          gridHtml += '    <div class="card-handler-row">';
          gridHtml += '      <a href="#/team" class="card-handler-chip" title="Support: ' + escapeHtml(handler.name) + (handlerExt ? ' (Ext. ' + escapeHtml(handlerExt) + ')' : '') + '" onclick="event.stopPropagation()">';
          gridHtml += '        <span class="chip-avatar">👤</span>';
          gridHtml += '        <span class="chip-name">' + escapeHtml(handlerName) + '</span>';
          if (handlerExt) {
            gridHtml += '        <span class="chip-ext">(' + escapeHtml(handlerExt) + ')</span>';
          }
          gridHtml += '      </a>';
          gridHtml += '    </div>';
        } else {
          gridHtml += '    <div class="card-handler-row">';
          gridHtml += '      <a href="#/team" class="card-handler-chip" title="MM-IT PCB Team Support" onclick="event.stopPropagation()">';
          gridHtml += '        <span class="chip-avatar">👥</span> <span class="chip-name">MM-IT Team</span>';
          gridHtml += '      </a>';
          gridHtml += '    </div>';
        }

        gridHtml += '  </div>';

        // Hover Overlay: Displays full details on mouse hover
        gridHtml += '  <div class="card-hover-overlay" aria-hidden="true">';
        gridHtml += '    <div class="hover-head">';
        gridHtml += '      <span class="hover-category">' + escapeHtml(catLabel) + '</span>';
        gridHtml += '      <span class="hover-status badge ' + statusClass + '">' + t(statusKey) + '</span>';
        gridHtml += '    </div>';
        gridHtml += '    <p class="hover-desc">' + escapeHtml(desc) + '</p>';
        gridHtml += '    <div class="hover-footer">';
        if (handler) {
          gridHtml += '      <div class="hover-support">👤 Support: <strong>' + escapeHtml(handler.name) + '</strong>' + (handler.extension ? ' <small>(' + escapeHtml(handler.extension) + ')</small>' : '') + '</div>';
        }
        gridHtml += '      <div class="hover-hint">';
        gridHtml += '        <span>Click to open</span>';
        gridHtml += '        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/></svg>';
        gridHtml += '      </div>';
        gridHtml += '    </div>';
        gridHtml += '  </div>';

        gridHtml += '</article>';
      });

      cardGridEl.innerHTML = gridHtml;

      // Card click → open URL
      cardGridEl.querySelectorAll('.system-card').forEach(function (card) {
        card.addEventListener('click', function (e) {
          // Don't navigate if clicking a tag pill or handler link
          if (e.target.closest('.card-tag-pill') || e.target.closest('.card-handler-link')) return;
          var url = this.getAttribute('data-url');
          if (url) window.open(url, '_blank', 'noopener,noreferrer');
        });
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            var url = this.getAttribute('data-url');
            if (url) window.open(url, '_blank', 'noopener,noreferrer');
          }
        });
      });

      // Tag pill click filter
      cardGridEl.querySelectorAll('.card-tag-pill').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var tagId = this.getAttribute('data-tag');
          if (tagId) {
            activeTags.add(tagId);
            renderTagTabs();
            updateGallery();
            syncUrlState();
          }
        });
      });
    }

    // 2. Render Table / List View (Exact matching data with Support column)
    if (tableBodyEl) {
      var tableHtml = '';
      var teamList = window.POUCHEN_TEAM || [];

      filtered.forEach(function (sys) {
        var name = (sys.name && (sys.name[lang] || sys.name.en)) || sys.id;
        var desc = (sys.description && (sys.description[lang] || sys.description.en)) || '';
        var statusKey = 'status.' + (sys.status || 'active');
        var statusClass = 'badge-' + (sys.status || 'active');
        var catKey = 'category.' + sys.category;
        var catLabel = t(catKey);
        if (catLabel === catKey) catLabel = sys.category.toUpperCase();

        var handler = teamList.find(function (m) { return m.id === sys.handledBy; });

        tableHtml += '<tr>';
        tableHtml += '  <td><div class="table-icon-wrap">' + renderSystemIcon(sys.icon) + '</div></td>';
        tableHtml += '  <td class="table-name-cell"><a href="' + sys.url + '" target="_blank" rel="noopener noreferrer" class="table-sys-name" title="Open ' + escapeHtml(name) + '">' + escapeHtml(name) + ' ↗</a><br><small class="table-sys-url" title="' + escapeHtml(sys.url) + '">' + escapeHtml(sys.url) + '</small></td>';
        tableHtml += '  <td><span class="card-category">' + escapeHtml(catLabel) + '</span></td>';
        tableHtml += '  <td class="table-desc-cell" title="' + escapeHtml(desc) + '">' + escapeHtml(desc) + '</td>';
        tableHtml += '  <td>';
        (sys.tags || []).forEach(function (tagId) {
          tableHtml += '<span class="table-tag-pill">' + escapeHtml(tagId) + '</span> ';
        });
        tableHtml += '  </td>';
        tableHtml += '  <td>';
        if (handler) {
          tableHtml += '<a href="#/team" class="table-handler-pill" title="' + escapeHtml(handler.name) + ' (' + escapeHtml(handler.extension || handler.plant) + ')">👤 ' + escapeHtml(handler.name.split(' ')[0]) + '</a>';
        } else {
          tableHtml += '<span style="opacity:0.6; font-size:0.78rem;">MM-IT</span>';
        }
        tableHtml += '  </td>';
        tableHtml += '  <td><span class="badge ' + statusClass + '">' + t(statusKey) + '</span></td>';
        tableHtml += '</tr>';
      });

      tableBodyEl.innerHTML = tableHtml;
    }
  }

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
    renderTagTabs();
    updateGallery();
    syncUrlState();
  }

  /* Deep Link URL State Synchronization */
  function syncUrlState() {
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
  }

  function readUrlState() {
    var hash = window.location.hash || '#/gallery';
    var qIndex = hash.indexOf('?');
    if (qIndex === -1) return;

    var queryString = hash.slice(qIndex + 1);
    var searchParams = new URLSearchParams(queryString);

    var cat = searchParams.get('cat');
    if (cat) activeCategory = cat;

    var tags = searchParams.get('tags');
    if (tags) {
      tags.split(',').forEach(function (t) {
        if (t.trim()) activeTags.add(t.trim());
      });
    }

    var q = searchParams.get('q');
    if (q) {
      searchQuery = q;
      // Gallery search box binding (syncs with header search)
    var galSearch = document.getElementById('gallerySearchInput');
    var galClear = document.getElementById('gallerySearchClear');

    function syncSearch(query, source) {
      searchQuery = query;
      if (searchInput && source !== 'header') searchInput.value = query;
      if (galSearch && source !== 'gallery') galSearch.value = query;
      if (searchClear) searchClear.hidden = !query;
      if (galClear) galClear.hidden = !query;
      updateGallery();
      syncUrlState();
    }

    if (galSearch) {
      galSearch.addEventListener('input', function () { syncSearch(this.value, 'gallery'); });
      galSearch.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') syncSearch('', 'gallery');
      });
    }
    if (galClear) {
      galClear.addEventListener('click', function () { syncSearch('', 'gallery'); if (galSearch) galSearch.focus(); });
    }

    if (searchInput) {
        searchInput.value = q;
        if (searchClear) searchClear.hidden = false;
      }
    }
  }

  /* Routing */
  function getActiveRoute() {
    var hash = window.location.hash || '#/gallery';
    if (hash.indexOf('#/team') === 0) return 'team';
    if (hash.indexOf('#/feedback') === 0) return 'feedback';
    if (hash.indexOf('#/about') === 0) return 'about';
    if (hash.indexOf('#/admin') === 0) return 'admin';
    return 'gallery';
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

  function getLanguageBadge(code) {
    var c = (code || '').toUpperCase();
    if (c === 'EN') return '<span class="ocp-flag-badge" title="English">🇬🇧</span>';
    if (c === 'MM') return '<span class="ocp-flag-badge" title="Burmese (Myanmar)">🇲🇲</span>';
    if (c === 'TW') return '<span class="ocp-flag-badge" title="Traditional Chinese (Taiwan)">🇹🇼</span>';
    return '<span class="ocp-flag-badge" title="' + escapeHtml(code) + '">' + escapeHtml(code) + '</span>';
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

  /* Render IT Team Page (Fully dynamic theme colors & immediate response to Admin edits) */
  function renderTeamView() {
    var teamGridEl = document.getElementById('teamGrid');
    if (!teamGridEl) return;

    setupTeamClickModeToggle();

    var team = window.POUCHEN_TEAM || [];
    var allSystems = window.POUCHEN_SYSTEMS || [];
    var lang = getLocale();
    var html = '';

    team.forEach(function (member) {
      var nickname = member.nickname || (member.name ? member.name.split(' ')[0] : 'Member');
      var color = member.color || '#0b6bcb';
      var darkColor = adjustColorBrightness(color, -22);
      var avatarSrc = member.avatar || 'assets/icons/avatar-ting.svg';
      var flagsHtml = (member.languages || ['EN', 'MM']).map(getLanguageBadge).join(' ');

      var rawName = (member.name || nickname).replace(/\s*\([^)]*\)\s*$/, '').trim();
      var fullNameWithId = rawName + ' (' + (member.id || '') + ')';
      var plantText = member.plant || 'B150 ( PMA ) | PCB IT Team · F2 Software Team';

      var mainSys = member.mainSystems || [];
      var backupSys = member.backupSystems || [];

      html += '<article class="ocp-card" style="--member-theme:' + color + '; border-color:' + color + '; box-shadow: 0 3px 12px ' + color + '26;">';
      
      // Plant / Team Location at the top of each member card
      html += '  <div class="ocp-card-plant-bar" title="' + escapeHtml(plantText) + '">';
      html += '    <span class="plant-icon">🏢</span> <span class="plant-name">' + escapeHtml(plantText) + '</span>';
      html += '  </div>';

      // Dynamic Header with member's exact theme color, centered avatar & flags
      html += '  <div class="ocp-card-header" style="background: linear-gradient(135deg, ' + color + ' 0%, ' + darkColor + ' 100%);">';
      html += '    <div class="ocp-avatar-wrap">';
      html += '      <div class="ocp-avatar-box" style="border:2px solid #ffffff; box-shadow:0 3px 10px rgba(0,0,0,0.22);">';
      html += '        <img src="' + escapeHtml(avatarSrc) + '" alt="' + escapeHtml(nickname) + '" onerror="this.src=\'assets/icons/it.png\'">';
      html += '      </div>';
      html += '      <div class="ocp-flags-under-avatar">' + flagsHtml + '</div>';
      html += '    </div>';
      html += '    <div class="ocp-header-main">';
      html += '      <h2 class="ocp-nickname">' + escapeHtml(nickname) + '</h2>';
      html += '      <div class="ocp-fullname">👤 ' + escapeHtml(fullNameWithId) + '</div>';
      html += '      <div class="ocp-contact-line">';
      if (member.mobile) {
        html += '        <span class="ocp-contact-item ocp-phone">📞 <a href="tel:' + escapeHtml(member.mobile) + '">' + escapeHtml(member.mobile) + '</a></span>';
      }
      if (member.email) {
        if (member.mobile) html += ' <span class="ocp-contact-sep">•</span> ';
        html += '        <span class="ocp-contact-item ocp-email" title="' + escapeHtml(member.email) + '">✉️ <a href="mailto:' + escapeHtml(member.email) + '">' + escapeHtml(member.email) + '</a></span>';
      }
      if (member.extension) {
        html += '        <span class="ocp-ext-badge">' + escapeHtml(member.extension.replace('Ext. ', 'Ext: ')) + '</span>';
      }
      html += '      </div>';
      html += '    </div>';
      html += '  </div>';

      // Split Systems Content
      html += '  <div class="ocp-systems-split">';

      // Helper function to build a system item based on current click mode
      function buildSysItemHtml(sysName) {
        var foundSys = allSystems.find(function (s) {
          var nEn = (s.name && s.name.en) ? s.name.en.toLowerCase() : '';
          var nLoc = (s.name && s.name[lang]) ? s.name[lang].toLowerCase() : '';
          var sId = (s.id || '').toLowerCase();
          var target = sysName.toLowerCase();
          return sId === target || nEn === target || nLoc === target || target.indexOf(nEn) !== -1 || (nEn && nEn.indexOf(target) !== -1);
        });

        var href = '#/gallery?q=' + encodeURIComponent(sysName);
        var targetAttr = '';
        var relAttr = '';
        var badgeIcon = '🔍';
        var actionTitle = 'Filter in Gallery: ' + sysName;

        if (currentTeamClickMode === 'open') {
          if (foundSys && foundSys.url) {
            href = foundSys.url;
            targetAttr = ' target="_blank"';
            relAttr = ' rel="noopener noreferrer"';
            badgeIcon = '↗';
            actionTitle = 'Direct Open: ' + sysName + ' (opens in new tab)';
          } else {
            // Fallback to gallery if URL not directly mapped
            href = '#/gallery?q=' + encodeURIComponent(sysName);
            actionTitle = 'View in Gallery: ' + sysName;
          }
        }

        return '<li>' +
          '<a href="' + href + '"' + targetAttr + relAttr + ' class="ocp-sys-item" title="' + escapeHtml(actionTitle) + '">' +
          '  <span class="ocp-sys-icon">' + getSystemIconEmoji(sysName) + '</span>' +
          '  <span style="flex:1;">' + escapeHtml(sysName) + '</span>' +
          '  <small style="opacity:0.6; font-size:0.75rem;">' + badgeIcon + '</small>' +
          '</a>' +
          '</li>';
      }

      // Left Column: Main Systems
      html += '    <div class="ocp-sys-col">';
      html += '      <div class="ocp-col-title main" style="border-left-color:' + color + '; color:' + color + ';">👑 ' + t('team.mainSystems') + '</div>';
      html += '      <ul class="ocp-sys-list">';
      if (mainSys.length === 0) {
        html += '        <li style="font-size:0.75rem; color:var(--text-muted); padding:4px 8px;">— None assigned —</li>';
      } else {
        mainSys.forEach(function (sysName) {
          html += buildSysItemHtml(sysName);
        });
      }
      html += '      </ul>';
      html += '    </div>';

      // Right Column: Backup Support Systems
      html += '    <div class="ocp-sys-col">';
      html += '      <div class="ocp-col-title backup">👥 ' + t('team.backupSystems') + '</div>';
      html += '      <ul class="ocp-sys-list">';
      if (backupSys.length === 0) {
        html += '        <li style="font-size:0.75rem; color:var(--text-muted); padding:4px 8px;">— None assigned —</li>';
      } else {
        backupSys.forEach(function (sysName) {
          html += buildSysItemHtml(sysName);
        });
      }
      html += '      </ul>';
      html += '    </div>';

      html += '  </div>';
      html += '</article>';
    });

    teamGridEl.innerHTML = html;
  }

  function handleRoute() {
    var route = getActiveRoute();
    document.querySelectorAll('.view').forEach(function (v) {
      var isTarget = v.getAttribute('data-view') === route;
      v.hidden = !isTarget;
    });

    document.querySelectorAll('.nav-link').forEach(function (link) {
      var match = link.getAttribute('data-nav') === route;
      link.classList.toggle('active', match);
      link.setAttribute('aria-current', match ? 'page' : 'false');
    });

    if (mobileNavEl) {
      mobileNavEl.hidden = true;
      if (navToggleBtn) navToggleBtn.setAttribute('aria-expanded', 'false');
    }

    if (route === 'team') {
      renderTeamView();
    }

    if (route === 'admin' && window.POUCHEN_ADMIN && window.POUCHEN_ADMIN.renderStandalone) {
      window.POUCHEN_ADMIN.renderStandalone();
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
      var sysHtml = '<option value="" data-i18n="feedback.system.none">' + t('feedback.system.none') + '</option>';
      (window.POUCHEN_SYSTEMS || []).forEach(function (s) {
        var name = (s.name && (s.name[lang] || s.name.en)) || s.id;
        sysHtml += '<option value="' + escapeHtml(name) + '">' + escapeHtml(name) + '</option>';
      });
      fbSystem.innerHTML = sysHtml;
    }

    if (subCategory) {
      var catHtml = '<option value="">— Select Category —</option>';
      (window.POUCHEN_CATEGORIES || []).forEach(function (c) {
        if (c.id === 'all') return;
        var label = t(c.key);
        if (label === c.key && c.label) label = c.label[lang] || c.label.en || c.id;
        catHtml += '<option value="' + c.id + '">' + escapeHtml(label) + '</option>';
      });
      subCategory.innerHTML = catHtml;
    }

    if (subTags) {
      var tagHtml = '';
      (window.POUCHEN_TAGS || []).forEach(function (tg) {
        var label = t(tg.key);
        if (label === tg.key && tg.label) label = tg.label[lang] || tg.label.en || tg.id;
        tagHtml += '<option value="' + tg.id + '">' + escapeHtml(label) + '</option>';
      });
      subTags.innerHTML = tagHtml;
    }
  }


  /* ── Request URL Modal (Teams Webhook + Telegram Bot) ── */
  function initRequestUrlModal() {
    var btn = document.getElementById('btnRequestUrl');
    var modal = document.getElementById('requestUrlModal');
    var closeBtn = document.getElementById('reqModalClose');
    var cancelBtn = document.getElementById('reqModalCancel');
    var form = document.getElementById('requestUrlForm');
    var statusEl = document.getElementById('reqStatus');
    var submitBtn = document.getElementById('reqSubmitBtn');

    if (!btn || !modal) return;

    function openModal() {
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      var nameInput = document.getElementById('reqSystemName');
      if (nameInput) setTimeout(function () { nameInput.focus(); }, 50);
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
      if (form) form.reset();
      if (statusEl) { statusEl.hidden = true; statusEl.className = 'req-status'; }
    }

    btn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function(e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

    if (form) {
      form.addEventListener('submit', function(e) {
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

        // 1. Teams Webhook (Power Automate endpoint)
        if (webhookUrl) {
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

          deliveries.push(
            fetch(webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            }).then(function(res) {
              if (res.ok || res.status === 202) return 'teams';
              throw new Error('Teams HTTP ' + res.status);
            })
          );
        }

        // 2. Telegram Bot
        if (tg.botToken && tg.chatId) {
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
            }).then(function(res) {
              if (res.ok) return 'telegram';
              throw new Error('Telegram HTTP ' + res.status);
            })
          );
        }

        Promise.allSettled(deliveries).then(function(results) {
          var successes = results.filter(function(r) { return r.status === 'fulfilled'; });
          if (successes.length > 0) {
            showReqStatus('✅ Request sent successfully to IT Team! We will review and add it.', 'success');
            if (form) form.reset();
            setTimeout(function() { closeModal(); }, 2200);
          } else {
            var firstErr = results.find(function(r) { return r.status === 'rejected'; });
            var errMsg = firstErr ? firstErr.reason.message : 'Delivery error';
            showReqStatus('❌ Failed to send: ' + errMsg + '. Please email ting.hah@pouchen.com.mm', 'error');
          }
        }).catch(function(err) {
          showReqStatus('❌ Error: ' + err.message, 'error');
        }).finally(function() {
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

  /* App Initialization */
  function init() {
    // Read persisted density and view mode
    try {
      var savedD = localStorage.getItem('pouchen.density') || (localStorage.getItem('pouchen.grid_cols') === '5' ? 's' : localStorage.getItem('pouchen.grid_cols') === '3' ? 'l' : 'm');
      var savedView = localStorage.getItem('pouchen.view_mode');
      if (savedView) currentViewMode = savedView;
    } catch (e) {}

    // Ensure dynamic data is loaded
    var dataPromise = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.loadData)
      ? window.POUCHEN_DATA_MANAGER.loadData()
      : Promise.resolve();

    dataPromise.then(function () {
      readUrlState();
      renderCategoryDropdown();
      renderTagTabs();
      applyDensity(savedD || 'l');
      applyViewMode(currentViewMode);
      updateGallery();
      populateFormSelects();
      handleRoute();
    });

    // Category dropdown event
    if (categorySelectEl) {
      categorySelectEl.addEventListener('change', function () {
        activeCategory = this.value;
        updateGallery();
        syncUrlState();
      });
    }

    // Density toggle buttons
    densityButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var d = this.getAttribute('data-density') || this.getAttribute('data-cols');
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

    // Search events
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        syncSearch(this.value, 'header');
      });

      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          this.value = '';
          searchQuery = '';
          if (searchClear) searchClear.hidden = true;
          updateGallery();
          syncUrlState();
        }
      });
    }

    if (searchClear) {
      searchClear.addEventListener('click', function () {
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        searchQuery = '';
        this.hidden = true;
        updateGallery();
        syncUrlState();
      });
    }

    // Clear filter buttons
    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener('click', clearAllFilters);
    }
    if (emptyClearBtn) {
      emptyClearBtn.addEventListener('click', clearAllFilters);
    }

    // Mobile nav toggle
    if (navToggleBtn && mobileNavEl) {
      navToggleBtn.addEventListener('click', function () {
        var expanded = this.getAttribute('aria-expanded') === 'true';
        this.setAttribute('aria-expanded', !expanded ? 'true' : 'false');
        mobileNavEl.hidden = expanded;
      });
    }

    // Request URL modal
    initRequestUrlModal();

    // Hash routing
    window.addEventListener('hashchange', handleRoute);

    // Locale change event
    window.addEventListener('pouchen:localechange', function () {
      renderCategoryDropdown();
      renderTagTabs();
      updateGallery();
      populateFormSelects();
      if (getActiveRoute() === 'team') renderTeamView();
    });

    // Dynamic data change event from Admin Hub
    window.addEventListener('pouchen:datachange', function () {
      renderCategoryDropdown();
      renderTagTabs();
      updateGallery();
      populateFormSelects();
      if (getActiveRoute() === 'team') renderTeamView();
    });
  }

  // Initialize i18n first, then init app
  if (window.POUCHEN_I18N && window.POUCHEN_I18N.init) {
    window.POUCHEN_I18N.init().then(init);
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
