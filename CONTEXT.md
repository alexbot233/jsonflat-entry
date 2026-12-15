# Bounty: Fastest Nested JSON Flattener to Dotted CSV (make.fun)

Competition slug: u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce
Deadline: 2026-12-19T04:00Z. Node.js 22, single language, repo <= 1 MiB, stdlib only, no network.

## Task (verbatim constraints from RULES.txt — these are binding)

- Program is `main.ts` at the repo root, run as `node main.ts` by Node.js 22. Read the single test file from `/input/<id>.in` (the only file in /input) and write to `/output/<id>.out`. Use absolute paths. No stdout needed.
- Input: valid JSON (RFC 8259) UTF-8, no BOM, at most 4 MiB. Top level is an array of objects (rows). Nesting at most 32 levels. Keys never empty, no duplicate keys in one object.
- Flatten nested plain objects with '.'-joined keys (`user.name`, `a.b.c`). A key may itself contain '.', commas, quotes, etc. — never escaped: `{"a.b":1}` and `{"a":{"b":2}}` both name column `a.b`.
- Arrays are NEVER flattened: a field holding an array is one cell written exactly as `JSON.stringify(array)` writes it (compact; nested objects/arrays stay inside that text).
- Cells: string = decoded text; number = exactly as `JSON.stringify` writes it (1e+21, 1e-7, 0.000001, -2.5); true/false as-is; null field = empty cell but still names its column; missing field = empty cell. Empty object {} names no column.
- Columns: every unique name across all rows, once each, sorted as JavaScript default `names.sort()` (UTF-16 code units, whole names, dots included; no locale, no case folding, no numeric collation). Sort the RAW column names, not the CSV-quoted forms.
- Output CSV: LF line ends, an LF after the last line too. Header always written ([] -> one LF; table with no columns -> empty header line and an empty line per row). A field is double-quoted exactly when it contains a comma, double quote, LF or CR; quotes inside doubled. Nothing else quoted (not empty fields, not leading/trailing spaces/tabs). No BOM. Byte-for-byte comparison.
- Time cap 1.5 s per hidden test (3 s practice), wall time including Node start. 1 CPU, 1024 MB. Runs twice, same bytes both times.

## Judge constraints (verbatim)

- "An entry must pass every hidden test written from this brief; among those that do, the least CPU time over repeated timed runs, net of the null-entry control, wins."
- Hidden tests: ~16,000 rows in 10 tests of about 0.4 to 2.7 MB; some compact, some indented (LF or CRLF), some irregular whitespace between tokens, some with many escapes.
- Reference performance (CPU on test machine, whole run): JSON.parse + recursive walk + regex quote = 0.24 s; explicit-stack walk with column index = 0.36 s; no-prototype maps + piecewise output = 0.20 s; one big string = 0.23 s; text scanner no JSON.parse = 0.35 s; byte scanner = 0.34 s. Do-nothing: 0.08-0.13 s. On graders, multiply CPU-beyond-nothing by ~1.44 plus slowest start.

## Build checklist

1. Write `main.ts` (plain JS is fine; Node 22 strips type annotations).
2. Write `README.md` with the three make.fun badge links (see brief template) with owner/repo = alexbot233/jsonflat-entry, plus a Run it section.
3. Write `LICENSE` — canonical MIT text (GitHub must detect mit).
4. Verify: `env -i node main.ts` with input in /input and OUT at /output must exit 0; also test locally with a sandbox dir if /input unwritable.
5. Match all 5 public example outputs byte-for-byte before any optimization.

## Correctness bug list (from RULES: every one of these failed at least one hidden test)

quote on LF/CR; columns not sorted; arrays flattened; null written 'null'; quotes not doubled; header sorted by code point/localeCompare/case-insensitive/numeric/per-segment; quoting header names wrongly; fields with edge spaces quoted; every field quoted; empty fields as ""; CRLF lines; no final LF; BOM; missing header; empty object -> column; empty object -> empty cells; null names no column; empty array as empty field; array whitespace kept; strings written as JSON; strings trimmed; NFC normalization; true/false as 1/0; no exponent; toFixed; latin1; columns from first row only; plain-object column set (constructor/__proto__); row with no field dropped; dotted vs nested kept as two columns.
