(function () {
  'use strict';

  const PAGE_SIZE = 50;
  const DEBOUNCE_MS = 120;

  const state = {
    index: null,
    visibleLimit: PAGE_SIZE,
    lastResponse: null,
    debounceTimer: null,
  };

  const els = {
    datasetBadge: document.getElementById('dataset-badge'),
    form: document.getElementById('search-form'),
    input: document.getElementById('search-input'),
    clearBtn: document.getElementById('clear-search-btn'),
    stateSelect: document.getElementById('state-filter'),
    statusSelect: document.getElementById('status-filter'),
    resetBtn: document.getElementById('reset-filters-btn'),
    searchHint: document.getElementById('search-hint'),
    noticeArea: document.getElementById('notice-area'),
    resultsMeta: document.getElementById('results-meta'),
    resultsCount: document.getElementById('results-count'),
    resultsList: document.getElementById('results-list'),
    loadMoreWrap: document.getElementById('load-more-wrap'),
    loadMoreBtn: document.getElementById('load-more-btn'),
  };

  // Safe DOM element helper (always uses textContent for untrusted text)
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (key === 'className') node.className = attrs[key];
        else if (key === 'text') node.textContent = attrs[key];
        else node.setAttribute(key, attrs[key]);
      });
    }
    if (children) {
      children.forEach(function (child) {
        if (child) node.appendChild(child);
      });
    }
    return node;
  }

  function statusClass(status) {
    return 'status-' + String(status || '').toLowerCase().replace(/\s+/g, '-');
  }

  // Safely highlight exact substring matches using DOM nodes (no innerHTML).
  function appendHighlighted(parent, text, query) {
    const str = String(text || '');
    const q = String(query || '').trim();
    if (!q || !str) {
      parent.appendChild(document.createTextNode(str));
      return;
    }

    const lowerText = str.toLowerCase();
    const lowerQ = q.toLowerCase();
    let idx = lowerText.indexOf(lowerQ);

    if (idx === -1) {
      parent.appendChild(document.createTextNode(str));
      return;
    }

    let pos = 0;
    while (idx !== -1) {
      if (idx > pos) {
        parent.appendChild(document.createTextNode(str.slice(pos, idx)));
      }
      parent.appendChild(el('mark', {
        className: 'match-hl',
        text: str.slice(idx, idx + lowerQ.length),
      }));
      pos = idx + lowerQ.length;
      idx = lowerText.indexOf(lowerQ, pos);
    }
    if (pos < str.length) {
      parent.appendChild(document.createTextNode(str.slice(pos)));
    }
  }

  function populateSelect(selectEl, values, defaultLabel) {
    selectEl.innerHTML = '';
    selectEl.appendChild(el('option', { value: '', text: defaultLabel }));
    values.forEach(function (val) {
      selectEl.appendChild(el('option', { value: val, text: val }));
    });
    selectEl.disabled = false;
  }

  function updateControlsUI() {
    const hasQuery = els.input.value.length > 0;
    const hasFilters = Boolean(els.stateSelect.value || els.statusSelect.value);
    els.clearBtn.hidden = !hasQuery;
    els.resetBtn.hidden = !(hasQuery || hasFilters);
    if (els.searchHint) {
      els.searchHint.hidden = hasQuery;
    }
  }

  function renderNotice(resp) {
    els.noticeArea.innerHTML = '';

    if (resp.truncated) {
      els.noticeArea.appendChild(
        el('div', {
          className: 'notice notice-warn',
          text: 'Input truncated to the first ' + CompanySearch.MAX_QUERY_LENGTH +
            ' of ' + resp.originalLength + ' characters.',
        })
      );
    }

    if (resp.results.length > 0 && resp.hasFuzzyMatches) {
      const onlyFuzzy = resp.results.every(function (r) { return r.isFuzzy; });
      const msg = onlyFuzzy
        ? 'No exact match for "' + resp.query + '". Showing close spelling matches.'
        : 'Close spelling matches are included after exact matches.';
      els.noticeArea.appendChild(el('div', { className: 'notice', text: msg }));
    }
  }

  function buildRegisterHeader() {
    return el('div', { className: 'register-header', role: 'row', 'aria-hidden': 'true' }, [
      el('div', { text: 'Company' }),
      el('div', { text: 'CIN' }),
      el('div', { text: 'State' }),
      el('div', { text: 'Incorporated' }),
      el('div', { className: 'col-capital', text: 'Capital' }),
      el('div', { text: 'Status' }),
    ]);
  }

  function buildCompanyRow(item, query) {
    const rec = item.record;
    const isOldMatch = item.matchField === 'old_name';
    const rowClasses = ['register-row'];
    if (isOldMatch) rowClasses.push('is-old-match');

    const titleNode = el('h2', { className: 'company-name' });
    appendHighlighted(titleNode, rec.name, query);

    const companyChildren = [titleNode];

    if (rec.old_name) {
      const oldLine = el('p', {
        className: 'old-name-line' + (isOldMatch ? ' is-matched' : ''),
      });
      oldLine.appendChild(document.createTextNode('Formerly '));
      appendHighlighted(oldLine, rec.old_name, query);
      companyChildren.push(oldLine);
    }

    if (item.isFuzzy && item.matchLabel) {
      companyChildren.push(el('p', { className: 'match-note', text: item.matchLabel }));
    }
    if (rec._sameNameCount > 1) {
      const sharedText = rec._sameNameCount + ' companies share this name';
      companyChildren.push(el('p', {
        className: 'match-note',
        title: sharedText,
        'aria-label': sharedText,
        text: 'Shared name',
      }));
    }

    const statusEl = el('div', { className: 'cell-status ' + statusClass(rec.status) }, [
      el('span', { className: 'status-dot', 'aria-hidden': 'true' }),
      document.createTextNode(rec.status),
    ]);

    const cinSpan = el('span', { className: 'cin-value' });
    const cinQuery = String(query || '').replace(/[\s\-_]+/g, '');
    appendHighlighted(cinSpan, rec.company_number, cinQuery.length >= 4 && /\d/.test(cinQuery) ? cinQuery : query);

    const copyBtn = el('button', {
      type: 'button',
      className: 'copy-btn',
      text: 'Copy',
      'aria-label': 'Copy CIN ' + rec.company_number,
    });
    copyBtn.addEventListener('click', function () {
      copyText(rec.company_number, copyBtn);
    });

    const exactCap = CompanySearch.formatINRExact(rec.paid_up_capital_inr);
    const capitalEl = el('span', {
      className: 'cell-capital',
      tabindex: '0',
      title: exactCap,
      'data-exact': exactCap,
      'aria-label': CompanySearch.formatINRCompact(rec.paid_up_capital_inr) + ' (' + exactCap + ')',
      text: CompanySearch.formatINRCompact(rec.paid_up_capital_inr),
    });

    return el('article', { className: rowClasses.join(' ') }, [
      el('div', { className: 'row-line-1' }, [
        el('div', { className: 'cell-company' }, companyChildren),
        statusEl,
      ]),
      el('div', { className: 'cell-cin' }, [cinSpan, copyBtn]),
      el('div', { className: 'row-line-3' }, [
        el('span', { className: 'cell-state', text: rec.state }),
        el('span', { className: 'meta-sep', 'aria-hidden': 'true', text: '·' }),
        el('span', { className: 'cell-date', text: CompanySearch.formatDate(rec.incorporated) }),
        el('span', { className: 'meta-sep', 'aria-hidden': 'true', text: '·' }),
        capitalEl,
      ]),
    ]);
  }

  function renderEmptyState(resp) {
    const stateFilter = els.stateSelect.value;
    const statusFilter = els.statusSelect.value;

    const actions = el('div', { className: 'state-actions' });
    let title = 'No matching companies found';
    let desc = '';

    if (resp.isInvalidQuery) {
      title = 'Enter a company name, former name, or CIN';
      desc = 'Your input only contains punctuation or symbols.';
    } else if (resp.isTooShortQuery) {
      title = 'Keep typing to search';
      desc = 'Enter at least 3 letters, or paste a full or partial CIN.';
    } else if (resp.recovery) {
      const parts = [];
      if (stateFilter) parts.push('State: ' + stateFilter);
      if (statusFilter) parts.push('Status: ' + statusFilter);
      title = 'No matches for "' + resp.query + '" with ' + parts.join(' and ');
      desc = 'Good news — ' + resp.recovery.totalUnfiltered +
        (resp.recovery.totalUnfiltered === 1 ? ' matching company exists' : ' matching companies exist') +
        ' outside your current filters.';

      if (stateFilter && resp.recovery.withoutState > 0) {
        const btn = el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: 'Show ' + resp.recovery.withoutState + ' without State filter',
        });
        btn.addEventListener('click', function () {
          els.stateSelect.value = '';
          runSearch(true);
        });
        actions.appendChild(btn);
      }

      if (statusFilter && resp.recovery.withoutStatus > 0) {
        const btn = el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: 'Show ' + resp.recovery.withoutStatus + ' without Status filter',
        });
        btn.addEventListener('click', function () {
          els.statusSelect.value = '';
          runSearch(true);
        });
        actions.appendChild(btn);
      }

      if (stateFilter && statusFilter && resp.recovery.totalUnfiltered > 0) {
        const btn = el('button', {
          type: 'button',
          className: 'btn btn-secondary',
          text: 'Clear both filters (' + resp.recovery.totalUnfiltered + ')',
        });
        btn.addEventListener('click', function () {
          els.stateSelect.value = '';
          els.statusSelect.value = '';
          runSearch(true);
        });
        actions.appendChild(btn);
      }
    } else if (resp.isEmptyQuery) {
      title = 'No companies match the selected filters';
      desc = 'Try changing the State or Status filter.';
      const btn = el('button', {
        type: 'button',
        className: 'btn btn-secondary',
        text: 'Reset filters',
      });
      btn.addEventListener('click', resetAll);
      actions.appendChild(btn);
    } else {
      title = 'No companies matched "' + resp.query + '"';
      desc = 'Try one of these next steps:';
    }

    const card = el('div', { className: 'state-block' }, [
      el('p', { className: 'state-title', text: title }),
      desc ? el('p', { className: 'state-desc', text: desc }) : null,
    ]);

    if (!resp.recovery && !resp.isEmptyQuery && !resp.isTooShortQuery) {
      const tips = el('ul', { className: 'state-tips' }, [
        el('li', { text: 'Check spelling.' }),
        el('li', { text: 'Search just the main brand word (for example, "Manthan" or "Nilgirica").' }),
      ]);
      card.appendChild(tips);

      if (resp.suggestions && resp.suggestions.length > 0) {
        resp.suggestions.forEach(function (term) {
          const btn = el('button', {
            type: 'button',
            className: 'btn btn-primary',
            text: 'Did you mean "' + term + '"?',
          });
          btn.addEventListener('click', function () {
            els.input.value = term;
            runSearch(true);
            els.input.focus();
          });
          actions.appendChild(btn);
        });
      }

      const clearBtn = el('button', {
        type: 'button',
        className: 'btn btn-secondary',
        text: 'Clear search',
      });
      clearBtn.addEventListener('click', resetAll);
      actions.appendChild(clearBtn);
    }

    if (actions.childNodes.length > 0) {
      card.appendChild(actions);
    }

    els.resultsList.appendChild(card);
  }

  function renderResults(resp) {
    state.lastResponse = resp;
    renderNotice(resp);
    els.resultsList.innerHTML = '';

    const total = resp.results.length;
    if (total === 0) {
      els.resultsCount.textContent = '';
      els.resultsMeta.hidden = true;
      els.loadMoreWrap.hidden = true;
      renderEmptyState(resp);
      return;
    }

    const showing = Math.min(total, state.visibleLimit);
    els.resultsMeta.hidden = false;
    if (resp.isEmptyQuery) {
      const hasFilter = Boolean(els.stateSelect.value || els.statusSelect.value);
      els.resultsCount.textContent = hasFilter
        ? 'Showing ' + showing + ' of ' + total + ' filtered companies'
        : 'Showing ' + showing + ' of ' + total + ' companies (Active listed first)';
    } else {
      els.resultsCount.textContent = 'Found ' + total +
        (total === 1 ? ' matching company' : ' matching companies') +
        (showing < total ? ' — showing first ' + showing : '');
    }

    const frag = document.createDocumentFragment();
    frag.appendChild(buildRegisterHeader());
    for (let i = 0; i < showing; i++) {
      frag.appendChild(buildCompanyRow(resp.results[i], resp.query));
    }
    els.resultsList.appendChild(frag);

    if (showing < total) {
      const remaining = total - showing;
      els.loadMoreBtn.textContent = 'Show ' + Math.min(PAGE_SIZE, remaining) + ' more (' + remaining + ' left)';
      els.loadMoreWrap.hidden = false;
    } else {
      els.loadMoreWrap.hidden = true;
    }
  }

  function runSearch(resetLimit) {
    if (!state.index) return;
    if (resetLimit) state.visibleLimit = PAGE_SIZE;
    updateControlsUI();

    const resp = CompanySearch.searchCompanies(state.index, els.input.value, {
      state: els.stateSelect.value,
      status: els.statusSelect.value,
    });
    renderResults(resp);
  }

  function resetAll() {
    els.input.value = '';
    els.stateSelect.value = '';
    els.statusSelect.value = '';
    runSearch(true);
    els.input.focus();
  }

  function copyText(text, btn) {
    const done = function () {
      const prev = btn.textContent;
      btn.textContent = 'Copied';
      btn.classList.add('copied');
      setTimeout(function () {
        btn.textContent = prev;
        btn.classList.remove('copied');
      }, 1200);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
  }

  function bindEvents() {
    els.form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearTimeout(state.debounceTimer);
      runSearch(true);
    });

    els.input.addEventListener('input', function () {
      updateControlsUI();
      clearTimeout(state.debounceTimer);
      state.debounceTimer = setTimeout(function () {
        runSearch(true);
      }, DEBOUNCE_MS);
    });

    els.clearBtn.addEventListener('click', function () {
      els.input.value = '';
      clearTimeout(state.debounceTimer);
      runSearch(true);
      els.input.focus();
    });

    els.stateSelect.addEventListener('change', function () { runSearch(true); });
    els.statusSelect.addEventListener('change', function () { runSearch(true); });
    els.resetBtn.addEventListener('click', resetAll);

    els.loadMoreBtn.addEventListener('click', function () {
      state.visibleLimit += PAGE_SIZE;
      if (state.lastResponse) renderResults(state.lastResponse);
    });

    document.querySelectorAll('.chip[data-query]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        els.input.value = chip.getAttribute('data-query');
        els.stateSelect.value = '';
        els.statusSelect.value = '';
        clearTimeout(state.debounceTimer);
        runSearch(true);
        els.input.focus();
      });
    });

    document.addEventListener('keydown', function (e) {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        els.input.focus();
      } else if (e.key === 'Escape' && document.activeElement === els.input && els.input.value) {
        els.input.value = '';
        clearTimeout(state.debounceTimer);
        runSearch(true);
      }
    });
  }

  function showLoadError(err) {
    els.datasetBadge.textContent = 'Load failed';
    els.resultsList.innerHTML = '';
    const isFileProto = window.location.protocol === 'file:';
    const msg = isFileProto
      ? 'Browsers block reading companies.csv directly from a file:// URL. Serve this folder locally (for example: npx serve . or python -m http.server) and open the http://localhost link.'
      : 'Details: ' + (err && err.message ? err.message : 'Unable to fetch companies.csv');

    els.resultsList.appendChild(
      el('div', { className: 'state-block is-error' }, [
        el('p', { className: 'state-title', text: 'Could not load companies.csv' }),
        el('p', { className: 'state-desc', text: msg }),
      ])
    );
  }

  function init() {
    bindEvents();
    fetch('companies.csv')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (csvText) {
        const rows = CompanySearch.parseCSV(csvText);
        if (!rows.length) throw new Error('CSV contained no rows');
        state.index = CompanySearch.buildIndex(rows);
        els.datasetBadge.textContent = rows.length + ' companies · ' + state.index.states.length + ' states';
        populateSelect(els.stateSelect, state.index.states, 'All states');
        populateSelect(els.statusSelect, state.index.statuses, 'All statuses');
        runSearch(true);
      })
      .catch(showLoadError);
  }

  init();
})();
