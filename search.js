(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CompanySearch = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MAX_QUERY_LENGTH = 120;
  const LEGAL_WORDS = new Set(['private', 'limited']);
  const OPTIONAL_WORDS = new Set(['private', 'limited', 'india']);
  const STATUS_ORDER = {
    'Active': 0,
    'Amalgamated': 1,
    'Under Liquidation': 2,
    'Strike Off': 3,
  };
  const MONTHS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  // Simplified 6-level ranking (higher number ranks first)
  const RANK = {
    CIN: 6,        // exact or partial company number
    EXACT_NAME: 5, // normalized current name (India and Pvt/Ltd optional)
    EXACT_OLD: 4,  // normalized old name (India and Pvt/Ltd optional)
    WORDS_NAME: 3, // all query words or prefixes appear in current name
    WORDS_OLD: 2,  // all query words or prefixes appear in old name
    CLOSE: 1,      // close spelling (word typos or CIN typo <= 2 edits)
  };

  // RFC-4180 CSV parser (handles BOM, CRLF/LF, quotes, escaped double quotes)
  function parseCSV(text) {
    if (!text) return [];
    const input = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (inQuotes) {
        if (ch === '"') {
          if (input[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && input[i + 1] === '\n') i++;
        row.push(field);
        if (row.some(function (cell) { return cell.length > 0; })) {
          rows.push(row);
        }
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      if (row.some(function (cell) { return cell.length > 0; })) {
        rows.push(row);
      }
    }

    if (rows.length === 0) return [];
    const headers = rows[0].map(function (h) { return h.trim(); });
    return rows.slice(1).map(function (cells) {
      const obj = {};
      for (let i = 0; i < headers.length; i++) {
        obj[headers[i]] = (cells[i] || '').trim();
      }
      return obj;
    });
  }

  // Normalize CIN: uppercase, keep only letters and digits
  function normalizeCin(text) {
    return String(text || '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
  }

  // Normalize name text: lowercase, "(india)" -> "india", strip punctuation, expand "pvt"/"ltd"
  function normalizeText(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/\(\s*india\s*\)/g, ' india ')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\bpvt\b/g, 'private')
      .replace(/\bltd\b/g, 'limited')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function splitTokens(normText) {
    return normText ? normText.split(' ') : [];
  }

  // Optimal string alignment distance (counts adjacent swaps as 1 edit)
  function editDistance(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;

    const dp = new Array(m + 1);
    for (let i = 0; i <= m; i++) {
      dp[i] = new Array(n + 1);
      dp[i][0] = i;
    }
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let best = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          best = Math.min(best, dp[i - 2][j - 2] + 1);
        }
        dp[i][j] = best;
      }
    }
    return dp[m][n];
  }

  function maxTypoDistance(len) {
    if (len <= 3) return 0;
    if (len <= 5) return 1;
    return 2;
  }

  function formatINRCompact(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return '—';
    if (num >= 1e7) {
      const cr = num / 1e7;
      return '₹' + (cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2).replace(/0$/, '')) + ' Cr';
    }
    if (num >= 1e5) {
      const l = num / 1e5;
      return '₹' + (l % 1 === 0 ? l.toFixed(0) : l.toFixed(2).replace(/\.?0+$/, '')) + ' L';
    }
    return '₹' + num.toLocaleString('en-IN');
  }

  function formatINRExact(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return '—';
    return '₹' + num.toLocaleString('en-IN');
  }

  function formatDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
    const parts = iso.split('-');
    const year = parts[0];
    const month = MONTHS[Number(parts[1]) - 1] || parts[1];
    const day = Number(parts[2]);
    return day + ' ' + month + ' ' + year;
  }

  function precomputeField(raw) {
    const norm = normalizeText(raw);
    const tokens = splitTokens(norm);
    const coreTokens = tokens.filter(function (t) { return !OPTIONAL_WORDS.has(t); });
    return {
      norm: norm,
      tokens: tokens,
      coreTokens: coreTokens,
      coreKey: coreTokens.join(' '),    // excludes Private, Limited, and India
      coreCompact: coreTokens.join(''), // same, without spaces (for joined/split words)
      hasIndia: tokens.indexOf('india') !== -1,
      hasPrivate: tokens.indexOf('private') !== -1,
      hasLimited: tokens.indexOf('limited') !== -1,
    };
  }

  function buildIndex(rows) {
    const statesSet = new Set();
    const statusesSet = new Set();
    const nameCounts = Object.create(null);

    const records = rows.map(function (row) {
      const nameInfo = precomputeField(row.name);
      const oldInfo = precomputeField(row.old_name);

      if (row.state) statesSet.add(row.state);
      if (row.status) statusesSet.add(row.status);
      if (nameInfo.norm) {
        nameCounts[nameInfo.norm] = (nameCounts[nameInfo.norm] || 0) + 1;
      }

      return {
        company_number: row.company_number,
        name: row.name,
        old_name: row.old_name || '',
        state: row.state,
        incorporated: row.incorporated,
        status: row.status,
        paid_up_capital_inr: Number(row.paid_up_capital_inr) || 0,
        _cin: normalizeCin(row.company_number),
        _name: nameInfo,
        _old: oldInfo,
      };
    });

    records.forEach(function (rec) {
      rec._sameNameCount = nameCounts[rec._name.norm] || 1;
    });

    const states = Array.from(statesSet).sort(function (a, b) {
      return a.localeCompare(b);
    });
    const statuses = Array.from(statusesSet).sort(function (a, b) {
      const oa = STATUS_ORDER[a] !== undefined ? STATUS_ORDER[a] : 99;
      const ob = STATUS_ORDER[b] !== undefined ? STATUS_ORDER[b] : 99;
      return oa - ob || a.localeCompare(b);
    });

    return {
      records: records,
      states: states,
      statuses: statuses,
    };
  }

  function looksLikeFullCin(cinQuery) {
    return /^[UL]\d{4,6}[A-Z0-9]{10,16}$/.test(cinQuery) &&
      cinQuery.length >= 18 &&
      cinQuery.length <= 23;
  }

  function looksLikePartialCin(cinQuery) {
    return /^[A-Z0-9]{4,21}$/.test(cinQuery) && /\d/.test(cinQuery);
  }

  // Matches every query token against words in ONE field (name or old_name).
  // Returns { kind: 'exact' | 'prefix' | 'fuzzy', totalDist } or null.
  function matchTokensInField(queryTokens, fieldTokens) {
    if (queryTokens.length === 0 || fieldTokens.length === 0) return null;

    let allExact = true;
    let allExactOrPrefix = true;
    let totalDist = 0;

    for (let i = 0; i < queryTokens.length; i++) {
      const q = queryTokens[i];

      if (fieldTokens.indexOf(q) !== -1) {
        continue;
      }
      allExact = false;

      const isPrefix = q.length >= 3 && fieldTokens.some(function (t) {
        return t.indexOf(q) === 0;
      });
      if (isPrefix) {
        continue;
      }
      allExactOrPrefix = false;

      const limit = maxTypoDistance(q.length);
      let bestDist = Infinity;
      for (let j = 0; j < fieldTokens.length; j++) {
        const t = fieldTokens[j];
        if (Math.abs(t.length - q.length) > limit) continue;
        const d = editDistance(q, t);
        if (d < bestDist) bestDist = d;
        if (bestDist === 1) break;
      }

      if (bestDist <= limit) {
        totalDist += bestDist;
      } else {
        return null;
      }
    }

    if (allExact) return { kind: 'exact', totalDist: 0 };
    if (allExactOrPrefix) return { kind: 'prefix', totalDist: 0 };
    return { kind: 'fuzzy', totalDist: totalDist };
  }

  function scoreRecord(rec, q) {
    // Level 6: Company number (exact or partial)
    if (q.cin && rec._cin === q.cin) {
      return {
        tier: RANK.CIN,
        subRank: 2,
        matchType: 'cin-exact',
        matchField: 'cin',
        matchLabel: 'Exact CIN',
        isFuzzy: false,
        fuzzyDist: 0,
      };
    }
    if (q.isPartialCin && rec._cin.indexOf(q.cin) !== -1) {
      return {
        tier: RANK.CIN,
        subRank: 1,
        matchType: 'cin-partial',
        matchField: 'cin',
        matchLabel: 'Partial CIN',
        isFuzzy: false,
        fuzzyDist: 0,
      };
    }

    // Level 5: Exact current name (normalized; Pvt/Ltd, India/(India), spaces optional)
    if (
      q.coreKey &&
      (rec._name.coreKey === q.coreKey ||
        (q.coreCompact.length >= 4 && rec._name.coreCompact === q.coreCompact))
    ) {
      return {
        tier: RANK.EXACT_NAME,
        subRank: rec._name.norm === q.norm ? 2 : 1,
        matchType: rec._name.norm === q.norm ? 'name-exact' : 'name-core',
        matchField: 'name',
        matchLabel: 'Current name',
        isFuzzy: false,
        fuzzyDist: 0,
      };
    }

    // Level 4: Exact old name (normalized; Pvt/Ltd, India/(India), spaces optional)
    if (
      q.coreKey &&
      rec._old.coreKey &&
      (rec._old.coreKey === q.coreKey ||
        (q.coreCompact.length >= 4 && rec._old.coreCompact === q.coreCompact))
    ) {
      return {
        tier: RANK.EXACT_OLD,
        subRank: rec._old.norm === q.norm ? 2 : 1,
        matchType: rec._old.norm === q.norm ? 'old-exact' : 'old-core',
        matchField: 'old_name',
        matchLabel: 'Matched old name',
        isFuzzy: false,
        fuzzyDist: 0,
      };
    }

    // Level 1 (CIN typo): check full CIN-shaped queries before word matching
    if (q.isFullCin) {
      const cinDist = editDistance(q.cin, rec._cin);
      if (cinDist <= 2) {
        return {
          tier: RANK.CLOSE,
          subRank: 3,
          matchType: 'cin-fuzzy',
          matchField: 'cin',
          matchLabel: 'Close CIN match',
          isFuzzy: true,
          fuzzyDist: cinDist,
        };
      }
      return null;
    }

    // Score name and old_name separately so words cannot falsely match across fields
    const tokensToCheck = q.coreTokens.length > 0
      ? q.coreTokens
      : q.tokens.filter(function (t) { return !LEGAL_WORDS.has(t); });
    const finalTokens = tokensToCheck.length > 0 ? tokensToCheck : q.tokens;

    const nameMatch = matchTokensInField(finalTokens, rec._name.tokens);
    const oldMatch = rec._old.norm
      ? matchTokensInField(finalTokens, rec._old.tokens)
      : null;

    const nameCompactMatch = q.coreCompact.length >= 5 &&
      rec._name.coreCompact.indexOf(q.coreCompact) !== -1;
    const oldCompactMatch = rec._old.coreCompact && q.coreCompact.length >= 5 &&
      rec._old.coreCompact.indexOf(q.coreCompact) !== -1;

    // Level 3: All query words or prefixes in current name (or joined/split match)
    if (nameMatch && (nameMatch.kind === 'exact' || nameMatch.kind === 'prefix')) {
      return {
        tier: RANK.WORDS_NAME,
        subRank: nameMatch.kind === 'exact' ? 2 : 1,
        matchType: nameMatch.kind === 'exact' ? 'name-tokens' : 'name-prefix',
        matchField: 'name',
        matchLabel: 'Current name',
        isFuzzy: false,
        fuzzyDist: 0,
      };
    }
    if (nameCompactMatch) {
      return {
        tier: RANK.WORDS_NAME,
        subRank: 1,
        matchType: 'name-compact',
        matchField: 'name',
        matchLabel: 'Current name',
        isFuzzy: false,
        fuzzyDist: 0,
      };
    }

    // Level 2: All query words or prefixes in old name (or joined/split match)
    if (oldMatch && (oldMatch.kind === 'exact' || oldMatch.kind === 'prefix')) {
      return {
        tier: RANK.WORDS_OLD,
        subRank: oldMatch.kind === 'exact' ? 2 : 1,
        matchType: oldMatch.kind === 'exact' ? 'old-tokens' : 'old-prefix',
        matchField: 'old_name',
        matchLabel: 'Matched old name',
        isFuzzy: false,
        fuzzyDist: 0,
      };
    }
    if (oldCompactMatch) {
      return {
        tier: RANK.WORDS_OLD,
        subRank: 1,
        matchType: 'old-compact',
        matchField: 'old_name',
        matchLabel: 'Matched old name',
        isFuzzy: false,
        fuzzyDist: 0,
      };
    }

    // Level 1: Close spelling (current name beats old name)
    if (nameMatch && nameMatch.kind === 'fuzzy') {
      return {
        tier: RANK.CLOSE,
        subRank: 2,
        matchType: 'name-fuzzy',
        matchField: 'name',
        matchLabel: 'Close match',
        isFuzzy: true,
        fuzzyDist: nameMatch.totalDist,
      };
    }
    if (oldMatch && oldMatch.kind === 'fuzzy') {
      return {
        tier: RANK.CLOSE,
        subRank: 1,
        matchType: 'old-fuzzy',
        matchField: 'old_name',
        matchLabel: 'Close old-name match',
        isFuzzy: true,
        fuzzyDist: oldMatch.totalDist,
      };
    }

    return null;
  }

  function compareResults(a, b, q, hasStatusFilter) {
    if (b.tier !== a.tier) return b.tier - a.tier;
    if (b.subRank !== a.subRank) return b.subRank - a.subRank;

    // Prefer names that match whether the user typed "india"
    const aSrc = a.matchField === 'old_name' ? a.record._old : a.record._name;
    const bSrc = b.matchField === 'old_name' ? b.record._old : b.record._name;
    if (a.tier >= RANK.WORDS_OLD && a.tier <= RANK.EXACT_NAME) {
      const aIndiaMatch = aSrc.hasIndia === q.hasIndia;
      const bIndiaMatch = bSrc.hasIndia === q.hasIndia;
      if (aIndiaMatch !== bIndiaMatch) return bIndiaMatch ? 1 : -1;
    }

    // Prefer matching legal suffix if user typed Private / Limited
    if (q.hasPrivate || q.hasLimited) {
      const aLegal = aSrc.hasPrivate === q.hasPrivate && aSrc.hasLimited === q.hasLimited;
      const bLegal = bSrc.hasPrivate === q.hasPrivate && bSrc.hasLimited === q.hasLimited;
      if (aLegal !== bLegal) return bLegal ? 1 : -1;
    }

    // Fewer spelling edits first
    if (a.fuzzyDist !== b.fuzzyDist) return a.fuzzyDist - b.fuzzyDist;

    // Active companies first unless user already filtered by status
    if (!hasStatusFilter) {
      const oa = STATUS_ORDER[a.record.status] !== undefined ? STATUS_ORDER[a.record.status] : 99;
      const ob = STATUS_ORDER[b.record.status] !== undefined ? STATUS_ORDER[b.record.status] : 99;
      if (oa !== ob) return oa - ob;
    }

    const nameCmp = a.record.name.localeCompare(b.record.name);
    if (nameCmp !== 0) return nameCmp;

    if (a.record.incorporated !== b.record.incorporated) {
      return b.record.incorporated.localeCompare(a.record.incorporated);
    }

    return a.record.company_number.localeCompare(b.record.company_number);
  }

  function searchCompanies(index, rawQuery, filters) {
    const opts = filters || {};
    const stateFilter = opts.state || '';
    const statusFilter = opts.status || '';
    const rawStr = String(rawQuery || '');
    const originalLength = rawStr.length;
    const truncated = originalLength > MAX_QUERY_LENGTH;
    const safeQuery = truncated ? rawStr.slice(0, MAX_QUERY_LENGTH) : rawStr;
    const trimmed = safeQuery.trim();

    const matchesFilters = function (rec) {
      if (stateFilter && rec.state !== stateFilter) return false;
      if (statusFilter && rec.status !== statusFilter) return false;
      return true;
    };

    if (!trimmed) {
      const qEmpty = { hasIndia: false, hasPrivate: false, hasLimited: false };
      const browsed = index.records
        .filter(matchesFilters)
        .map(function (rec) {
          return {
            record: rec,
            tier: 0,
            subRank: 0,
            matchType: 'browse',
            matchField: '',
            matchLabel: '',
            isFuzzy: false,
            fuzzyDist: 0,
          };
        })
        .sort(function (a, b) {
          return compareResults(a, b, qEmpty, Boolean(statusFilter));
        });

      return {
        results: browsed,
        query: '',
        truncated: truncated,
        originalLength: originalLength,
        isEmptyQuery: true,
        isInvalidQuery: false,
        isTooShortQuery: false,
        hasFuzzyMatches: false,
        recovery: null,
      };
    }

    const cin = normalizeCin(trimmed);
    const norm = normalizeText(trimmed);
    const tokens = splitTokens(norm);
    const coreTokens = tokens.filter(function (t) { return !OPTIONAL_WORDS.has(t); });

    if (!norm && !cin) {
      return {
        results: [],
        query: trimmed,
        truncated: truncated,
        originalLength: originalLength,
        isEmptyQuery: false,
        isInvalidQuery: true,
        isTooShortQuery: false,
        hasFuzzyMatches: false,
        recovery: null,
      };
    }

    // 1-2 letter non-CIN queries are too short to search usefully
    const hasWord3Plus = tokens.some(function (t) { return t.length >= 3; });
    const isShortNonCin = !hasWord3Plus && !looksLikePartialCin(cin) && !looksLikeFullCin(cin);
    if (isShortNonCin) {
      return {
        results: [],
        query: trimmed,
        truncated: truncated,
        originalLength: originalLength,
        isEmptyQuery: false,
        isInvalidQuery: false,
        isTooShortQuery: true,
        hasFuzzyMatches: false,
        recovery: null,
      };
    }

    const q = {
      cin: cin,
      norm: norm,
      tokens: tokens,
      coreTokens: coreTokens,
      coreKey: coreTokens.join(' '),
      coreCompact: coreTokens.join(''),
      hasIndia: tokens.indexOf('india') !== -1,
      hasPrivate: tokens.indexOf('private') !== -1,
      hasLimited: tokens.indexOf('limited') !== -1,
      isPartialCin: looksLikePartialCin(cin),
      isFullCin: looksLikeFullCin(cin),
    };

    const allMatches = [];
    for (let i = 0; i < index.records.length; i++) {
      const rec = index.records[i];
      const score = scoreRecord(rec, q);
      if (score) {
        allMatches.push({
          record: rec,
          tier: score.tier,
          subRank: score.subRank,
          matchType: score.matchType,
          matchField: score.matchField,
          matchLabel: score.matchLabel,
          isFuzzy: score.isFuzzy,
          fuzzyDist: score.fuzzyDist,
        });
      }
    }

    const filtered = allMatches
      .filter(function (m) { return matchesFilters(m.record); })
      .sort(function (a, b) {
        return compareResults(a, b, q, Boolean(statusFilter));
      });

    let recovery = null;
    if (filtered.length === 0 && allMatches.length > 0) {
      recovery = {
        totalUnfiltered: allMatches.length,
        withoutState: stateFilter
          ? allMatches.filter(function (m) {
              return !statusFilter || m.record.status === statusFilter;
            }).length
          : 0,
        withoutStatus: statusFilter
          ? allMatches.filter(function (m) {
              return !stateFilter || m.record.state === stateFilter;
            }).length
          : 0,
      };
    }

    return {
      results: filtered,
      query: trimmed,
      truncated: truncated,
      originalLength: originalLength,
      isEmptyQuery: false,
      isInvalidQuery: false,
      isTooShortQuery: false,
      hasFuzzyMatches: filtered.some(function (m) { return m.isFuzzy; }),
      recovery: recovery,
    };
  }

  return {
    RANK: RANK,
    MAX_QUERY_LENGTH: MAX_QUERY_LENGTH,
    parseCSV: parseCSV,
    normalizeCin: normalizeCin,
    normalizeText: normalizeText,
    editDistance: editDistance,
    formatINRCompact: formatINRCompact,
    formatINRExact: formatINRExact,
    formatDate: formatDate,
    buildIndex: buildIndex,
    searchCompanies: searchCompanies,
  };
});
