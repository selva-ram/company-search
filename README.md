# Company Search

A plain HTML, CSS, and JavaScript search page over `companies.csv` (600 fictional Indian companies). Zero build step, zero dependencies, runs entirely in the browser.

## Run Locally

Because browsers block `fetch('companies.csv')` over `file://`, serve the folder over HTTP:

```sh
npx serve .
# or
python -m http.server 8000
```

Then open the printed `http://localhost:...` URL in your browser.

## Run Tests

```sh
node test_search.js
```

## Deploy

Upload the folder as-is to any static host (GitHub Pages, Netlify, Cloudflare Pages).

## Files

- `index.html` — Search form, State/Status filters, result container, empty/error states.
- `styles.css` — Mobile-first responsive styles (compact search header at 375px), semantic status badges, readable card grid.
- `search.js` — Pure CSV parser, normalization, separate-field matching (`name` vs `old_name`), CIN exact/partial/typo matching, joined/split word matching, prefix matching, Damerau-Levenshtein typo tolerance, 6-level ranking, and filter recovery.
- `app.js` — DOM wiring, debounced search, safe `textContent` rendering, click-to-copy CIN, keyboard shortcuts (`/` to focus, `Esc` to clear), pagination (50 per page).
- `test_search.js` — Node test suite checking expected CINs from `companies.csv`.
- `companies.csv` — Source dataset (unchanged).

## Normalization & Matching Rules

- **CIN:** uppercase, letters and digits only.
- **Names:** lowercase, `(India)` treated as `India`, punctuation stripped, `Pvt` → `Private`, `Ltd` → `Limited`.
- **Optional words:** `Private`, `Limited`, and `India` / `(India)` are optional when matching, but names that match whether the user typed `India` (or `Private`/`Limited`) rank higher as a tie-breaker.
- **Separate fields:** `name` and `old_name` are scored separately so words cannot falsely match across both fields.
- **Half-typed & spacing:** Words of length `≥ 3` match prefixes (e.g. `"Vasund"`). Joined/split spellings match via space-free comparison (e.g. `"bluepeakinfra"`, `"lotus field"`).
- **1–2 letter input:** Returns a *"Keep typing to search"* prompt instead of a no-match error.

## Ranking (6 Levels)

1. **`6` — Company number (`CIN`):** exact CIN, then partial CIN (4+ chars with a digit).
2. **`5` — Exact current name:** normalized `name` matches (`Private`/`Limited`, `India`/`(India)`, and spacing optional).
3. **`4` — Exact old name:** same rules on `old_name` (badged **Matched old name**).
4. **`3` — Words / prefixes in current name:** all query words, prefixes, or joined/split match inside `name`.
5. **`2` — Words / prefixes in old name:** same rules inside `old_name`.
6. **`1` — Close spelling:** near-exact CIN (`≤ 2` edits) or word typos via Damerau-Levenshtein (`≤ 1` edit for length 4–5, `≤ 2` edits for length 6+).

**Tie-breakers:** exact match preference within level → matching `India` preference → matching legal suffix (`Private`/`Limited`) → fewer spelling edits → `Active` status first (unless filtered) → alphabetical name → newer incorporation date → CIN.

## Known Tradeoffs

- Client-side linear scan with edit distance takes only a few milliseconds for 600 rows, but past ~50,000 rows you'd want a backend or inverted/trigram index.
- Only `pvt`/`ltd` and `(india)` are normalized; real-world registries would also need `&`/`and`, `Co.`, `LLP`, `OPC`, etc.
- Name-change chains across multiple rows aren't linked into a timeline; each row is matched independently.
