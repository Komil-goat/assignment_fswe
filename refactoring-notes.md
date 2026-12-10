# CS360 Assignment 6 — Refactoring Notes

## 1. Baseline Static-Analysis and Verification Evidence

Before any source code modifications were made, the unmodified starter repository was committed on `main` (`5054092`), a dedicated branch (`refactor/code-improvement`) was created, and baseline outputs were recorded in [`evidence/`](evidence/):

- **Lint output ([`evidence/before-lint.txt`](evidence/before-lint.txt))**: ESLint 10.15.0 reported **9 warnings** (0 errors):
  - `src/format.js:9:68` — `no-magic-numbers`: `No magic number: 3600000`
  - `src/report.js:28:8` — `max-lines-per-function`: `Function 'buildMaintenanceReport' has too many lines (81). Maximum allowed is 40`
  - `src/report.js:28:8` — `max-statements`: `Function 'buildMaintenanceReport' has too many statements (44). Maximum allowed is 18`
  - `src/report.js:28:8` — `complexity`: `Function 'buildMaintenanceReport' has a complexity of 17. Maximum allowed is 6`
  - `src/report.js:68:23` — `no-magic-numbers`: `No magic number: 72`
  - `src/report.js:70:51` — `no-magic-numbers`: `No magic number: 24`
  - `src/report.js:79:36` — `no-magic-numbers`: `No magic number: 3`
  - `src/week.js:13:40` — `no-magic-numbers`: `No magic number: 3600000`
  - `src/week.js:13:51` — `no-magic-numbers`: `No magic number: 24`
- **Test output ([`evidence/before-test.txt`](evidence/before-test.txt))**: `npm test` passed 4/4 starter tests (`test/report.test.js`).
- **CLI output ([`evidence/before-cli.txt`](evidence/before-cli.txt))**: `npm start` produced the 16-line `MAINTENANCE REPORT` for `data/requests.json` at `2026-11-24T12:00:00Z`.

---

## 2. Smell Diagnosis, Refactors, and Benefits

| Refactor ID | Code Smell | Exact Starter Source Lines | Change Applied | Maintainability Benefit |
| :--- | :--- | :--- | :--- | :--- |
| **RF-01** | Duplicated date parsing, validation, and hour conversion logic | `src/format.js` L1–10 (`hoursSince`), `src/week.js` L6–13 (`isOverdueFor`), `src/report.js` L43 & L61 | Unified date parsing, `NaN` validation, and `MILLISECONDS_PER_HOUR` conversion in `hoursSince`; added `isOverdueAge(ageHours, status)` in `src/week.js` and reused it in `src/report.js`. | Single source of truth for elapsed-hour math; eliminates double parsing per request and ensures consistent invalid-date behavior. |
| **RF-02** | Long, multi-responsibility, high-complexity function (`buildMaintenanceReport`) | `src/report.js` L28–118 (`buildMaintenanceReport`, 81 lines, 44 statements, complexity 17) | Split `buildMaintenanceReport` into focused helpers for counting (`countRequests`), priority (`determinePriority`, `assignRequestPriorities`), sorting (`compareEntries`, `sortRequestsByPriority`), and formatting (`formatSummaryLines`, `formatRequestLine`, `formatMaintenanceReport`). | Each stage is small, independently testable, easy to read top-to-bottom, and well under ESLint complexity (`<= 6`), statement (`<= 18`), and line (`<= 40`) limits. |
| **RF-03** | Hard-coded policy thresholds, ranks, and display labels scattered across files | `src/report.js` L4–10 (`statusRank`), L12–26 (`statusLabel`), L68 (`72`), L70 (`24`), L79 (`3`, `2`, `1`); `src/week.js` L2 (`"done"`), L13 (`24`) | Extracted `OVERDUE_AGE_HOURS`, `HIGH_PRIORITY_AGE_HOURS`, `MEDIUM_PRIORITY_AGE_HOURS`, `STATUS`, `IMPACT`, `PRIORITY_LABELS`, `STATUS_LABELS`, `STATUS_RANK`, and `PRIORITY_RANK` into [`src/policy.js`](src/policy.js). | Policy updates (e.g., SLA hour thresholds, new statuses, or priority ranks) happen in one declarative module rather than across multiple functions and files. |
| **RF-04** | Unclear abbreviations and ad-hoc priority branching | `src/report.js` L12 (`st`), L33 (`d`), L34 (`n`), L65–79 (`x` + nested `if/else` + ternary rank); `src/week.js` L6–7 (`a`, `b`) | Renamed `d` to `prioritizedRequests`, `n` to `totalRequests`, `x` to `priority`, `st` to `status`, and `a`/`b` to `createdDate`/`referenceDate`; extracted named predicates `isHighPriorityRequest` and `isMediumPriorityRequest` with early returns in `determinePriority`. | Self-documenting domain terminology and declarative priority predicates make business rules immediately clear and prevent shadowing/mutation bugs. |

### Detailed Breakdown

#### RF-01: Duplicated Date Logic
- **Starter smell**: Both `hoursSince` (`src/format.js` L1–10) and `isOverdueFor` (`src/week.js` L6–13) parsed `createdAt` and `nowText` with `new Date(...)`, checked `Number.isNaN(...getTime())`, subtracted timestamps, and divided by the magic number `3600000`. Furthermore, `src/report.js` called `hoursSince` on L43 and then re-parsed the same timestamps again via `isOverdueFor` on L61.
- **Refactor**: Extracted `MILLISECONDS_PER_HOUR = 3600000` in `src/format.js`, updated `src/week.js` to import `hoursSince`, introduced `isOverdueAge(ageHours, status)` while preserving `isOverdueFor(createdAt, nowText, status)` as a thin wrapper, and updated `src/report.js` to call `isOverdueAge(age, item.status)`.
- **Benefit**: Eliminates duplicated date arithmetic and magic numbers while keeping all invalid-date and non-negative clamping semantics intact.

#### RF-02: Long Function Decomposition
- **Starter smell**: `buildMaintenanceReport` (`src/report.js` L28–118) combined input validation, age calculation, status counting, overdue counting, priority assignment, multi-key sorting, summary formatting, and line formatting into one 81-line function (44 statements, cyclomatic complexity 17).
- **Refactor**: Decomposed `buildMaintenanceReport` into four explicit pipeline phases:
  1. **Counting**: `createInitialStatusCounts()` and `countRequests(requests, nowText)`
  2. **Priority**: `determinePriority(request, ageHours)`, `toPrioritizedEntry(request, nowText)`, and `assignRequestPriorities(requests, nowText)`
  3. **Sorting**: `compareEntries(left, right)` and `sortRequestsByPriority(entries)` (returning a new sorted array without mutating input)
  4. **Formatting**: `formatSummaryLines(counts)`, `formatRequestLine(requestEntry)`, and `formatMaintenanceReport(counts, sortedEntries)`
- **Benefit**: Reduces cyclomatic complexity and function length below ESLint thresholds and isolates each concern for targeted unit testing.

#### RF-03: Policy Extraction (`src/policy.js`)
- **Starter smell**: Domain thresholds (`72`, `24`), status/impact strings (`"done"`, `"high"`, `"medium"`, `"in-progress"`, etc.), display strings (`"In progress"`, `"HIGH"`, etc.), and ranking numbers (`1..5`, `3/2/1`) were embedded inline across `src/report.js` and `src/week.js`.
- **Refactor**: Created [`src/policy.js`](src/policy.js) exporting all domain constants, thresholds, labels, and ranks, and updated `src/report.js` and `src/week.js` to reference them via lookup tables (`STATUS_LABELS`, `PRIORITY_RANK`, `STATUS_RANK`) instead of branching `if`-chains or ternary expressions.
- **Benefit**: Eliminates all remaining magic-number warnings (`72`, `24`, `3`), replaces the 5-branch `statusLabel` `if`-chain with a table lookup, and centralizes business rules.

#### RF-04: Domain Naming and Named Priority Predicates
- **Starter smell**: Single-letter variables (`d` at `src/report.js:33`, `n` at `src/report.js:34`, `x` at `src/report.js:65`, `st` at `src/report.js:12`, and `a`/`b` at `src/week.js:6–7`) obscured domain intent, and priority classification mixed `let x` reassignment with inline boolean thresholds (`src/report.js:65–74`).
- **Refactor**: Replaced `d`, `n`, `x`, and `st` with `prioritizedRequests`, `totalRequests`, `priority`, and `status`, and introduced exported predicates `isHighPriorityRequest(request, ageHours)` and `isMediumPriorityRequest(request, ageHours)` consumed via guard clauses in `determinePriority`.
- **Benefit**: Makes priority policy directly readable as domain rules (`isHighPriorityRequest` before `isMediumPriorityRequest`) with zero mutable temporary variables.

---

## 3. Commit-by-Commit Refactoring Log

All refactors were committed sequentially on `refactor/code-improvement` with `npm test` passing after each commit (recorded in [`evidence/git-commits.txt`](evidence/git-commits.txt)):

1. `c16adb8` — `refactor(RF-01): unify duplicated date calculation in shared hoursSince helper`
2. `464d199` — `refactor(RF-02): split buildMaintenanceReport into counting, priority, sorting, and formatting steps`
3. `1ba939a` — `refactor(RF-03): extract thresholds, ranks, and labels into src/policy.js`
4. `1c828c2` — `refactor(RF-04): replace unclear names and introduce named priority predicates`
5. `b2e0a50` — `test: add unit tests for shared helpers, predicates, sorting, and edge cases`

---

## 4. Before vs. After Verification Results

| Check | Before (`main` / `5054092`) | After (`refactor/code-improvement`) | Evidence |
| :--- | :--- | :--- | :--- |
| `npm run lint` / `eslint` | 9 warnings, 0 errors | **0 warnings, 0 errors** (`--max-warnings 0` passes) | [`evidence/before-lint.txt`](evidence/before-lint.txt), [`evidence/after-lint.txt`](evidence/after-lint.txt) |
| `npm test` | 4/4 passed (`test/report.test.js`) | **9/9 passed** (4 starter + 5 unit test suites in `test/refactor.test.js`) | [`evidence/before-test.txt`](evidence/before-test.txt), [`evidence/after-test.txt`](evidence/after-test.txt) |
| `npm start` | 16-line `MAINTENANCE REPORT` | **Byte-for-byte identical** (0 diff bytes; matching SHA-256) | [`evidence/before-cli.txt`](evidence/before-cli.txt), [`evidence/after-cli.txt`](evidence/after-cli.txt), [`evidence/cli-comparison.txt`](evidence/cli-comparison.txt) |
| Starter tests/config | Unmodified | `test/report.test.js`, `data/requests.json`, `eslint.config.js`, `package.json` unchanged | [`evidence/verification-summary.txt`](evidence/verification-summary.txt) |

---

## 5. Repository & Pull Request Evidence

- **GitHub Pull Request**: `https://github.com/Komil-goat/assignment_fswe/pull/1` (`refactor/code-improvement` merged into `main`)
- **Pull Request Screenshot**: [`evidence/github-pr.jpg`](evidence/github-pr.jpg)
- **Commit History Screenshot**: [`evidence/github-commits.jpg`](evidence/github-commits.jpg)
