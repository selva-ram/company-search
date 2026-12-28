'use strict';

const fs = require('fs');
const path = require('path');
const CS = require('./search.js');

const csvText = fs.readFileSync(path.join(__dirname, 'companies.csv'), 'utf8');
const rows = CS.parseCSV(csvText);
const index = CS.buildIndex(rows);

// Helper: verify expected CIN set (and optional exact order / checks)
const tests = [
  {
    name: '1. Exact CIN',
    query: 'U63241UP2023PTC100000',
    expectedCins: ['U63241UP2023PTC100000'],
    check(r) { return r.results[0].tier === CS.RANK.CIN && r.results[0].matchType === 'cin-exact'; },
  },
  {
    name: '2. Case/space-insensitive CIN',
    query: 'u63241 up 2023 ptc 100000',
    expectedCins: ['U63241UP2023PTC100000'],
  },
  {
    name: '3. Partial CIN',
    query: '100137',
    expectedCins: ['U26441RJ1988PLC100137'],
    check(r) { return r.results[0].tier === CS.RANK.CIN && r.results[0].matchType === 'cin-partial'; },
  },
  {
    name: '4. 1-digit CIN typo',
    query: 'U63241UP2023PTC100001',
    expectedCins: ['U63241UP2023PTC100000'],
    check(r) { return r.results[0].tier === CS.RANK.CLOSE && r.results[0].matchType === 'cin-fuzzy'; },
  },
  {
    name: '5. Old-name-only match (Everline Foods Pvt Ltd)',
    query: 'Everline Foods Pvt Ltd',
    expectedCins: ['U91543WB1991PTC100411'],
    check(r) { return r.results[0].tier === CS.RANK.EXACT_OLD && r.results[0].matchField === 'old_name'; },
  },
  {
    name: '6. Old name equals current name + Limited variant (5 results)',
    query: 'Jaldhara Healthcare Private Limited',
    expectedCins: [
      'U44194RJ1995PTC142881',
      'U68183UP1994PTC132058',
      'U93293UP1990PTC158225',
      'U18346GJ2013PTC126030',
      'U71702UP2017PLC170144',
    ],
    checkOrder: true,
    check(r) {
      return r.results[0].tier === CS.RANK.EXACT_NAME &&
             r.results[2].tier === CS.RANK.EXACT_NAME &&
             r.results[3].tier === CS.RANK.EXACT_OLD &&
             r.results[4].tier === CS.RANK.EXACT_OLD;
    },
  },
  {
    name: '7. Pvt Ltd normalization + old-name collision',
    query: 'Rangoliya Chemicals Pvt Ltd',
    expectedCins: [
      'U69098MH2014PTC121372',
      'U31132MH1999PTC167404',
      'U28050GJ2000PTC178227',
      'U99924WB1995PTC116988',
    ],
    checkOrder: true,
  },
  {
    name: '8. Optional India / (India) — matching India ranks higher',
    query: 'Orchidale Steels India Private Limited',
    expectedCins: [
      'U54312TN2010PTC179460', // (India), Active, 2010
      'U15686MH2006PTC150827', // India, Active, 2006
      'U49057GJ2016PTC151238', // no India, Active
      'U75793GJ2012PTC153156', // no India, Amalgamated
    ],
    checkOrder: true,
  },
  {
    name: '9. Same-state duplicates + India variant (Indrayani Chemicals, Rajasthan)',
    query: 'Indrayani Chemicals',
    filters: { state: 'Rajasthan' },
    expectedCins: [
      'U28295RJ2014PTC169596',
      'U56674RJ1991PTC160417',
      'U92391RJ2004PTC176994',
      'U26723RJ1993PLC130688',
    ],
    checkOrder: true,
  },
  {
    name: '10. Same name, same state, same status (Falconry Healthcare, Karnataka)',
    query: 'Falconry Healthcare',
    filters: { state: 'Karnataka' },
    expectedCins: ['U53131KA2023PTC103014', 'U86183KA1989PTC120002'],
  },
  {
    name: '11. Reversed word order (logistics manthan)',
    query: 'logistics manthan',
    expectedCins: [
      'U16488TG1997PTC100685',
      'U41667KA1994PTC104110',
      'U36240MH2012PTC125756',
      'U10105KL2018PLC137675',
      'U10578RJ2006PTC147813',
      'U98736TG2000PTC157129',
      'U42931RJ2008PTC175761',
    ],
    check(r) {
      return r.results.every(function (x) { return x.tier === CS.RANK.WORDS_NAME; });
    },
  },
  {
    name: '12. Cross-field false-positive trap (Parvatiya Logistics)',
    query: 'Parvatiya Logistics',
    expectedCins: ['U33639UP1993PTC111097'],
    // U33639UP1993PTC111097 has old_name "Parvatiya Logistics Pvt Ltd".
    // Ignoring "Pvt Ltd", this is an exact old-name match (RANK.EXACT_OLD = 4).
    check(r) {
      return r.results[0].tier === CS.RANK.EXACT_OLD &&
             r.results[0].matchType === 'old-core';
    },
  },
  {
    name: '13. Spelling typo (Vasundhara Chemicals)',
    query: 'Vasundhara Chemicals',
    expectedCins: [
      'U49984TG2022PTC109316',
      'U48857TN2005PTC112741',
      'U24354DL2019PTC133291',
      'U83597KA1990PTC155485',
      'U84360KL2007PTC165897',
    ],
    check(r) {
      return r.hasFuzzyMatches && r.results.every(function (x) { return x.tier === CS.RANK.CLOSE; });
    },
  },
  {
    name: '14. Brand + Status filter + old_name ranked lower (Nilgirica, Active)',
    query: 'Nilgirica',
    filters: { status: 'Active' },
    expectedCins: [
      'U57420DL2017PLC108768',
      'U89543RJ2020PTC122468',
      'U57268TN2013PTC125482',
      'U21877DL1996PLC154115',
      'U47416MH2018PLC172884',
      'U87565DL2019PTC164938',
    ],
    check(r) {
      const last = r.results[r.results.length - 1];
      return last.record.company_number === 'U87565DL2019PTC164938' && last.tier === CS.RANK.WORDS_OLD;
    },
  },
  {
    name: '15. Zero results with filter recovery (Chandika Textiles, Gujarat)',
    query: 'Chandika Textiles',
    filters: { state: 'Gujarat' },
    expectedCins: [],
    check(r) { return Boolean(r.recovery) && r.recovery.withoutState === 5; },
  },
  {
    name: '16. Prefix matching (half-typed "Vasund")',
    query: 'Vasund',
    expectedCins: rows
      .filter(function (row) {
        return /\bvasund/i.test(row.name) || /\bvasund/i.test(row.old_name);
      })
      .map(function (row) { return row.company_number; }),
    check(r) {
      const firstOldIdx = r.results.findIndex(function (x) { return x.tier === CS.RANK.WORDS_OLD; });
      const lastNameIdx = r.results.map(function (x) { return x.tier; }).lastIndexOf(CS.RANK.WORDS_NAME);
      return r.results.length === 37 &&
             !r.hasFuzzyMatches &&
             lastNameIdx < firstOldIdx;
    },
  },
  {
    name: '17. Joined words ("bluepeakinfra")',
    query: 'bluepeakinfra',
    expectedCins: [
      'U26441RJ1988PLC100137',
      'U20298TN2003PTC150690',
      'U86225WB2009PTC173706',
    ],
    check(r) {
      return r.results.every(function (x) { return x.tier === CS.RANK.EXACT_NAME; });
    },
  },
  {
    name: '18. Split word ("lotus field")',
    query: 'lotus field',
    expectedCins: rows
      .filter(function (row) {
        return /\blotusfield\b/i.test(row.name) || /\blotusfield\b/i.test(row.old_name);
      })
      .map(function (row) { return row.company_number; }),
    check(r) {
      const firstOldIdx = r.results.findIndex(function (x) { return x.tier === CS.RANK.WORDS_OLD; });
      const lastNameIdx = r.results.map(function (x) { return x.tier; }).lastIndexOf(CS.RANK.WORDS_NAME);
      return r.results.length === 27 && lastNameIdx < firstOldIdx;
    },
  },
  {
    name: '19. Short 1-2 letter input returns keep-typing state',
    query: 'va',
    expectedCins: [],
    check(r) {
      const one = CS.searchCompanies(index, 'v');
      return r.isTooShortQuery && one.isTooShortQuery && one.results.length === 0;
    },
  },
  {
    name: '20. Edge inputs: empty, punctuation-only, very long, XSS',
    query: '',
    runCustom() {
      const empty = CS.searchCompanies(index, '   ');
      const punct = CS.searchCompanies(index, '!!! --- ()');
      const longQ = CS.searchCompanies(index, 'a'.repeat(500));
      const xss = CS.searchCompanies(index, '<script>alert(1)</script>');
      const ok = empty.isEmptyQuery && empty.results.length === 600 &&
                 punct.isInvalidQuery && punct.results.length === 0 &&
                 longQ.truncated && longQ.originalLength === 500 && longQ.results.length === 0 &&
                 xss.results.length === 0;
      return { ok, detail: { empty: empty.results.length, punct: punct.isInvalidQuery, longTrunc: longQ.truncated, xss: xss.results.length } };
    },
  },
];

let passed = 0;
let failed = 0;

for (const t of tests) {
  if (t.runCustom) {
    const res = t.runCustom();
    if (res.ok) {
      passed++;
      console.log(`PASS  ${t.name}`);
    } else {
      failed++;
      console.log(`FAIL  ${t.name}`, res.detail);
    }
    continue;
  }

  const r = CS.searchCompanies(index, t.query, t.filters);
  const actualCins = r.results.map(function (x) { return x.record.company_number; });

  const sameSet = actualCins.length === t.expectedCins.length &&
    t.expectedCins.every(function (c) { return actualCins.indexOf(c) !== -1; });
  const sameOrder = !t.checkOrder || (
    actualCins.length === t.expectedCins.length &&
    t.expectedCins.every(function (c, i) { return actualCins[i] === c; })
  );
  const extraOk = !t.check || t.check(r);

  if (sameSet && sameOrder && extraOk) {
    passed++;
    console.log(`PASS  ${t.name} (${actualCins.length} results)`);
  } else {
    failed++;
    console.log(`FAIL  ${t.name}`);
    console.log('  Expected:', t.expectedCins);
    console.log('  Actual:  ', actualCins);
    if (!extraOk) {
      console.log('  Rank/field details:', r.results.map(function (x) {
        return `${x.record.company_number} tier=${x.tier} sub=${x.subRank} type=${x.matchType}`;
      }));
    }
  }
}

console.log(`\nSummary: ${passed} passed, ${failed} failed (out of ${tests.length})`);
if (failed > 0) process.exit(1);
