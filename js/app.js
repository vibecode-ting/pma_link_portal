/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Main Application Orchestrator
 */

(function () {
  'use strict';

  var activeCategory = 'all';
  var activeTags = new Set();
  var searchQuery = '';

  var searchInput = document.getElementById('searchInput');
  var searchClear = document.getElementById('searchClear');
  var categoryChipsEl = document.getElementById('categoryChips');
  var tagChipsEl = document.getElementById('tagChips');
  var clearFiltersBtn = document.getElementById('clearFilters');
  var emptyClearBtn = document.getElementById('emptyClear');
  var cardGridEl = document.getElementById('cardGrid');
  var emptyStateEl = document.getElementById('emptyState');
  var resultCountEl = document.getElementById('resultCount');
  var navToggleBtn = document.getElementById('navToggle');
  var mobileNavEl = document.getElementById('mobileNav');
  var footerCountEl = document.getElementById('footerCount');

  function t(key, vars) {
    return window.POUCHEN_I18N ? window.POUCHEN_I18N.t(key, vars) : key;
  }

  function getLocale() {
    return window.POUCHEN_I18N ? window.POUCHEN_I18N.getLocale() : 'en';
  }

  // System Icon SVGs
  var ICONS = {
    erp: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/><rect x="2" y="3" width="20" height="18" rx="3"/></svg>',
    mes: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 20h20M5 20V8l5 4V8l5 4V4h4v16"/></svg>',
    quality: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    warehouse: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m7.5 4.27 9 5.15M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
    hr: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    reporting: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
    collaboration: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    infrastructure: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>',
    compliance: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    default: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>'
  };

  function getSystemIcon(iconKey) {
    return ICONS[iconKey] || ICONS.default;
  }

  /* Render Category Filter Chips */
  function renderCategoryChips() {
    if (!categoryChipsEl) return;
    var categories = window.POUCHEN_CATEGORIES || [];
    var html = '';

    categories.forEach(function (cat) {
      var isSelected = activeCategory === cat.id;
      var label = t(cat.key);
      if (label === cat.key && cat.label) {
        label = cat.label[getLocale()] || cat.label.en || cat.id;
      }

      html += '<button type="button" class="chip' + (isSelected ? ' active' : '') + '" ' +
        'data-category="' + cat.id + '" ' +
        'aria-pressed="' + (isSelected ? 'true' : 'false') + '">' +
        label +
        '</button>';
    });

    categoryChipsEl.innerHTML = html;

    categoryChipsEl.querySelectorAll('.chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var catId = this.getAttribute('data-category');
        activeCategory = catId;
        renderCategoryChips();
        updateGallery();
        syncUrlState();
      });
    });
  }

  /* Render Tag Filter Chips */
  function renderTagChips() {
    if (!tagChipsEl) return;
    var tags = window.POUCHEN_TAGS || [];
    var html = '';

    tags.forEach(function (tag) {
      var isSelected = activeTags.has(tag.id);
      var label = t(tag.key);
      if (label === tag.key && tag.label) {
        label = tag.label[getLocale()] || tag.label.en || tag.id;
      }

      html += '<button type="button" class="chip tag-chip' + (isSelected ? ' active' : '') + '" ' +
        'data-tag="' + tag.id + '" ' +
        'aria-pressed="' + (isSelected ? 'true' : 'false') + '">' +
        label +
        '</button>';
    });

    tagChipsEl.innerHTML = html;

    tagChipsEl.querySelectorAll('.chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tagId = this.getAttribute('data-tag');
        if (activeTags.has(tagId)) {
          activeTags.delete(tagId);
        } else {
          activeTags.add(tagId);
        }
        renderTagChips();
        updateGallery();
        syncUrlState();
      });
    });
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

  /* Render System Cards */
  function updateGallery() {
    var filtered = getFilteredSystems();
    var lang = getLocale();
    var hasFilters = activeCategory !== 'all' || activeTags.size > 0 || searchQuery.trim() !== '';

    if (clearFiltersBtn) {
      clearFiltersBtn.hidden = !hasFilters;
    }

    // Update Result Counter
    if (resultCountEl) {
      if (filtered.length === 1) {
        resultCountEl.textContent = t('gallery.results_single');
      } else {
        resultCountEl.textContent = t('gallery.results', { count: filtered.length });
      }
    }

    // Toggle Empty State
    if (emptyStateEl && cardGridEl) {
      if (filtered.length === 0) {
        cardGridEl.innerHTML = '';
        emptyStateEl.hidden = false;
        return;
      } else {
        emptyStateEl.hidden = true;
      }
    }

    var html = '';
    filtered.forEach(function (sys) {
      var name = (sys.name && (sys.name[lang] || sys.name.en)) || sys.id;
      var desc = (sys.description && (sys.description[lang] || sys.description.en)) || '';
      var statusKey = 'status.' + (sys.status || 'active');
      var statusClass = 'badge-' + (sys.status || 'active');
      var catKey = 'category.' + sys.category;
      var catLabel = t(catKey);
      if (catLabel === catKey) catLabel = sys.category.toUpperCase();

      html += '<article class="system-card" data-id="' + sys.id + '">';
      html += '  <div class="card-header">';
      html += '    <span class="card-category">' + escapeHtml(catLabel) + '</span>';
      html += '    <span class="badge ' + statusClass + '">' + t(statusKey) + '</span>';
      html += '  </div>';

      html += '  <div class="card-body">';
      html += '    <div class="card-icon-wrap" aria-hidden="true">' + getSystemIcon(sys.icon) + '</div>';
      html += '    <h2 class="card-title">';
      html += '      <a href="' + sys.url + '" target="_blank" rel="noopener noreferrer" class="card-link">';
      html +=          escapeHtml(name);
      html += '        <svg class="external-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/></svg>';
      html += '      </a>';
      html += '    </h2>';
      html += '    <p class="card-desc">' + escapeHtml(desc) + '</p>';
      html += '  </div>';

      html += '  <div class="card-footer">';
      html += '    <div class="card-tags">';
      (sys.tags || []).forEach(function (tagId) {
        var tagLabel = t('tag.' + tagId);
        if (tagLabel === 'tag.' + tagId) tagLabel = tagId;
        html += '<button type="button" class="card-tag-btn" data-tag="' + tagId + '" title="Filter by ' + escapeHtml(tagLabel) + '">' +
          escapeHtml(tagLabel) + '</button>';
      });
      html += '    </div>';
      html += '  </div>';
      html += '</article>';
    });

    if (cardGridEl) {
      cardGridEl.innerHTML = html;

      // Card tag click event (progressive enhancement: adds tag to filter)
      cardGridEl.querySelectorAll('.card-tag-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          var tagId = this.getAttribute('data-tag');
          if (tagId) {
            activeTags.add(tagId);
            renderTagChips();
            updateGallery();
            syncUrlState();
          }
        });
      });
    }

    if (footerCountEl && window.POUCHEN_SYSTEMS) {
      footerCountEl.textContent = window.POUCHEN_SYSTEMS.length + ' systems';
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
    renderCategoryChips();
    renderTagChips();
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
      if (searchInput) {
        searchInput.value = q;
        if (searchClear) searchClear.hidden = false;
      }
    }
  }

  /* Routing */
  function getActiveRoute() {
    var hash = window.location.hash || '#/gallery';
    if (hash.indexOf('#/feedback') === 0) return 'feedback';
    if (hash.indexOf('#/about') === 0) return 'about';
    return 'gallery';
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

  /* App Initialization */
  function init() {
    // 1. Ensure dynamic data is loaded
    var dataPromise = (window.POUCHEN_DATA_MANAGER && window.POUCHEN_DATA_MANAGER.loadData)
      ? window.POUCHEN_DATA_MANAGER.loadData()
      : Promise.resolve();

    dataPromise.then(function () {
      readUrlState();
      renderCategoryChips();
      renderTagChips();
      updateGallery();
      populateFormSelects();
      handleRoute();

      if (footerCountEl && window.POUCHEN_SYSTEMS) {
        footerCountEl.textContent = window.POUCHEN_SYSTEMS.length + ' systems';
      }
    });

    // Search events
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = this.value;
        if (searchClear) searchClear.hidden = !searchQuery;
        updateGallery();
        syncUrlState();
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

    // Hash routing
    window.addEventListener('hashchange', handleRoute);

    // Locale change event
    window.addEventListener('pouchen:localechange', function () {
      renderCategoryChips();
      renderTagChips();
      updateGallery();
      populateFormSelects();
    });

    // Dynamic data change event from Admin Hub
    window.addEventListener('pouchen:datachange', function () {
      renderCategoryChips();
      renderTagChips();
      updateGallery();
      populateFormSelects();
    });
  }

  // Initialize i18n first, then init app
  if (window.POUCHEN_I18N && window.POUCHEN_I18N.init) {
    window.POUCHEN_I18N.init().then(init);
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
