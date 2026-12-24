# Spec: arithmetic check, and build before tests in `verify`

## Context

Reviewers miss wrong sums. In eval CS-01, a read rate ten times too high was caught in 3 of 7 runs, and in 1 of 3 after the checklist told reviewers to run every sum in code. A script catches it every time.

Separately, `npm run verify` ran the tests before the build, so `scripts/check-bundle.test.mjs` could read an old `dist/` and fail locally on correct work. Both changes edit the `verify` string, which is locked as a whole, so they share this spec.

**Revised 2026-12-24, on the user's direction.** The first version read numbers literally and let a time unit be "just a label". Two fix rounds patched that, and the third review still found wrong sums passing (`14,000 a second × 2 minutes = 28,000`). The cause was twofold: the check didn't treat units as units, and the pages left them out. So now:

- the check converts every quantity to base units, does the sum, and compares it with the result in base units;
- every number in a published sum names its unit, so neither the check nor a reader has to guess. This is a rule for the whole site.

## Design

### 1. How the check reads a sum

`scripts/check-sums.mjs` (`npm run check:sums`) exports `sumProblems(root = ROOT, exceptions = EXCEPTIONS)`, which returns problem strings, and `EXCEPTIONS`, an array of `{ file, text, reason }`. Each problem starts `<file>:<line>:` (the line the sum starts on), or `<file>:` for an exception. It reads `src/content/**/*.md` and `src/system-design/case-studies/*.md`.

- **Where:** paragraphs (list items included), headings, table cells, and code blocks with no language or `text`. A code line continues the one before when it starts with `= ≈ × ÷ + − x ·`, or the one before ends with one of those operators.
- **What:** an `=` or `≈` with an operator between numbers on its left. In a chain, each step is checked, and one step's result starts the next.
- **Operators:** `× ÷ * / + − - –`, and `x`, `X` or `·` between numbers, with parentheses and normal precedence.
- **Words** that aren't units are read past: `50 posts × 10 KB`.

**A quantity** is a number with its scale and its unit. Each unit has a kind and a size in that kind's base unit:

| Kind  | Base   | Units                                                                                                                      |
| ----- | ------ | -------------------------------------------------------------------------------------------------------------------------- |
| Time  | second | ns, µs or us, ms, seconds, minutes, hours, days, weeks, months (30 days), years (365 days), with their usual abbreviations |
| Data  | byte   | bits and bytes, with K to E and Ki to Ei prefixes (`KB`, `kB`, `Kbit`, `Kb`, `KiB`). A bit is an eighth of a byte          |
| Money | dollar | `$`                                                                                                                        |

- **Scales:** thousand to trillion, `K`, `k`, `M` straight after a number, and `%`. `B` is a byte.
- **A rate** divides by its unit: `/s`, `/day`, `a second`, `per hour`, `each day`. Words may come first (`20,000 requests a second`). `Mbps` and `MBps` are per second. `per million` divides by a million (`$3 per million tokens`). A rate over anything else (`a page`, `/user`) is a word.
- **Units multiply, divide and cancel with the numbers.** `2 GB a day × 30 days` is data; `6 GB ÷ 1 minute` is data per time.
- **A written conversion is worth 1**, because its units say so: `60 seconds a minute`, `24 hours/day`, `8 bits a byte`. It needs no rule of its own.

- **A compound unit** is its last part: `720 core-seconds` is 720 seconds, since the word before the hyphen is a count. `GB-months` are both units, multiplied. In `60 one-minute counts` the minute only describes the counts.
- **A bare 86,400 or 3,600** (no unit) fails as a missing unit even when both sides are plain numbers: `500,000,000 ÷ 86,400 ≈ 6,000`.
- **1,440, 3,600 and 86,400 with time units on both sides** must be worth 1: `3,600 seconds a day` fails with the units message. Followed by a noun (`3,600 photos`), or as a result, they are ordinary counts.
- **A bare conversion** that makes the amount wrong, such as the 60 of `10 minutes × 60 = 600 seconds`, gets the units message, not the wrong-amount one.

- **Other ways to write a quantity** (added after the Stage 4 review of this design):
  - data and time units spelled out, singular or plural: `kilobyte` to `exabyte`, `kilobit` to `exabit`, `kibibyte` to `exbibyte`, `nanosecond`, `microsecond`, `millisecond`;
  - `2 percent`, `2 per cent` and `2 %` are `2%`;
  - `20% of 120,000 a second` multiplies, also with `the`, `its`, `their`, `our`, `all`, `those`, `these`, `about`, `around`, `roughly` or `nearly` before the number;
  - `1 minute 30 seconds`, or with `and` between, is one quantity, 90 seconds, when the second unit is the smaller and neither is a rate;
  - `3x 5 GB` multiplies, as `3 x 5 GB` does;
  - a rate over a number (`$3 per 1 million tokens`, `$0.003 per 1,000 tokens`, `per 1K tokens`, `every 10 seconds`), after a spaced slash (`$3 / million tokens`), over two units (`$0.02 per GB per month`, `per GB-month`), or over a compound unit (`$2 a GPU-hour`).
- **Every step's result is the number straight after its sign.** `(3 + 4) ÷ 3 = 7 ÷ 3 ≈ 2.33` fails at its first step, since that comes to 2.33, not 7: write `7 ÷ 3 ≈ 2.33`. So an average ten times too low fails even when the peak follows from it: `50,000,000 a day ÷ 86,400 seconds a day ≈ 58 a second on average, × 10 = 580 a second`.

**A conversion must also go the right way.** `8 bits a byte` is worth 1, so multiplying and dividing by it give the same amount, and the amount alone can't tell a right `÷` from a wrong `×`. So the units are cancelled as written too: `Mbit ÷ (bits a byte)` leaves bytes and matches `MB`; `Mbit × (bits a byte)` doesn't. A sum with written conversions fails when turning one or more of them round would bring its units closer to the result's, or leaving them out would make its units match. Time and data prefixes are counted apart, so the `m` of `ms` can't cancel the `M` of `MB`. The message says the conversion goes the wrong way. Each part of a `+` or `−` is cancelled on its own. A conversion within 7% of 1 counts, so that `12 months a year`, `52 weeks a year` and `28` or `31 days a month` do. A unit the page converts without writing the step (`14,000 a second × 2 minutes = 1,680,000`) is still fine, also beside a written one: `1 week × 24 hours a day ÷ 5 minutes = 2,016`. A step that converts and is then converted back isn't needed, so it fails: `20 TB × 1,000 GB a TB ÷ 40 servers = 0.5 TB`.

**A sum is right when** the left comes to the same kind of quantity as the result, and to the same amount within the rounding allowance. It fails, saying which, when:

- the amount is wrong;
- the kinds differ, such as a plain number equated to `463 a second`. The message names both kinds;
- `+` or `−` joins different kinds;
- it can't be read.

**Rounding:** 1%, or half of the result's last written digit (trailing zeros of a whole number not counted), but never more than 10%. A percentage under 10% has no such cap. One from 90% to 100% gets only the half digit, with its zeros counted.

**Exceptions** are for lines that aren't arithmetic (clock times, a series with `…`). `text` is an exact stretch of the page that holds the whole sum. An entry fails once its text is gone or its sum passes. A sum that only lacks units is rewritten, never excepted.

### 2. The rule, and the pages

- `docs/writing-standard.md` gains one rule: **every number in a sum names its unit**, so the units work out to the result's. A conversion is written with its units (`86,400 seconds a day`). A count of things needs no unit, but naming the thing helps.
- About 230 sums in the topics and case studies gain the units they leave out. No figure and no conclusion changes. Pages stay within their word budgets.
- The eval drafts in `evals/content-review/scenarios.md` follow the rule too, keeping each planted fault.

### 3. `verify`

- `check:sums` runs after `check:raw-html`.
- `build` moves to just before `test:run`. `size` and `check:bundle` stay last.

### 4. Docs

`docs/verification.md` (what the check proves, exceptions, why the build comes first), `docs/case-studies.md` and `docs/content.md` (a pointer to the rule), `README.md` (the order), and the CS-01 note in `evals/content-review/results/README.md`.

## Acceptance criteria

1. A correct sum passes in each place, number form, operator and unit listed above, including a chain, parentheses and precedence.
2. `10,000,000 reads a day ÷ 86,400 seconds a day ≈ 1,160 a second` fails, naming the file, the line, about 115.7 and 1,160. With `≈ 116 a second` it passes.
3. A result wrong by ×1.2, ×2, ×10, ×0.1, ×1,000 or ×0.001 fails, in prose and in a code block. So does a wrong middle step of a chain.
4. A result in the wrong unit fails for each kind: a slip between any two time units, data units, bits and bytes, or a rate and a total.
5. These pass: `10 minutes × 60 seconds a minute = 600 seconds`; `2 days × 24 hours/day × 60 minutes/hour = 2,880 minutes`; `6,000 Mbit ÷ 8 bits a byte = 750 MB`; `6,000 Mbit ÷ 100 Mbit/s = 60 s`; `14,000 a second × 2 minutes = 1,680,000`; `2 hours + 60 minutes = 3 hours`; `4 million tokens × $3 per million = $12`.
6. These fail: `2 days × 24 hours/day × 60 minutes/hour = 2,880 hours`; `14,000 a second × 2 minutes = 28,000`; `50,000,000 ÷ 60 minutes ≈ 833,000 a second`; `1,000 updates ÷ 50 a second = 20 ms`; `2 hours + 60 minutes = 62 minutes`; `6,000 Mbit ÷ 100 Mbit/s = 60 minutes`.
7. A sum that leaves a unit out fails with a message about units, not a wrong amount: `40 million ÷ 86,400 ≈ 463 a second`, `50 + 10 = 60 ms`, `8 TB × 30 days = 240 TB`, `10 minutes × 60 = 600 seconds`, `5 GB + 3 minutes = 8 GB`.
8. Rounding: `≈ 16,700` for 16,667 and `≈ 2%` for 1.65% pass. `≈ 1,000` for 1,157, and `99.9% × 99.9% × 99.9% = 99.0%`, fail.
9. A sum in a `js`, `sql`, `http` or `json` block, and an `=` with no arithmetic, are ignored.
10. An unreadable sum fails with its own message. With a matching exception it passes. A stale or unneeded exception fails by name.
11. The real repository passes. Run as a script, it exits 0 and prints how many sums it checked; on a planted error, a copy of the repository exits 1.
12. Each of the "other ways to write a quantity" passes when right and fails when the amount or the unit is wrong.
13. A sum whose written conversion is multiplied where it should divide, or the reverse, fails, for time, data, prefixes (`1,000 ms a second`) and several conversions in one sum: `6,000 Mbit × 8 bits a byte = 750 MB`, `1,000,000,000 a day × 86,400 s a day ≈ 12,000 a second`, `10 min ÷ 60 s a minute = 600 s`, `2 days ÷ 24 hours a day ÷ 60 minutes an hour = 2,880 minutes`. So does one that isn't needed: `5 GB × 8 bits a byte = 5 GB`. The right way round passes, with bits, bytes, ms and unwritten conversions mixed: `50 MB × 1,000 ms a second ÷ 1 GB/s = 50 ms`.
14. `verify` contains `check:sums`, and `build` comes before `test:run`. With an old `dist/`, `verify` passes.

**Who proves what:** the Stage 2 test-writer covers 1–13 in `scripts/check-sums.test.mjs`. Its earlier tests of 14, in `check-bundle.test.mjs`, stay. I write the script, the page edits and the docs, and prove the copies in 11 and 14.

**Compared with the first version's tests:** every wrong sum they reject must still be rejected. Correct sums they accept only as labels or with a bare conversion number (`50 + 10 = 60 ms`, `10 minutes × 60 = 600 seconds`) are now rejected on purpose, and their cases move to criterion 7.

## Guard limits

The inputs are free prose, so they can't be listed in full. Left to reviewers: a figure stated without its sum, or before it (`960 (24 × 20)`); a wrong input to a correct sum; any other wrong conversion (`100 seconds a minute`), since it could be a real rate; a step with no operator (`365 h ≈ 15 days`); numbers or operators written as words; a sum split across table cells; a mix-up between two counts of things (`5 users × 3 = 15 servers`); a slash straight after a word (`100 requests/5 servers`), which is how paths and names look; a number in an aside (`5 GB (2 GB compressed) × 3`); a unit or scale outside the table (`2bn`, `5G`, `gb`), which reads as a word; a first factor joined by a word (`100,000 rows of 2 KB × 3 copies` is read as `2 KB × 3`); `daily` and `hourly`; a unit left out on both sides (`24 × 60 = 1,440`); errors within the rounding allowance.

## Scope

- **In:** the files named above, and the sums in published pages.
- **Out:** the app, review checklists, any figure or conclusion on a page.
- **UI surface:** none beyond page text. I check two changed pages at 375px, since longer code lines scroll.
- **Non-negotiables:** #4, prose meets the Writing Standard, applies to every edited line, so the reviewer reads them all.

## Verification

- The stage gates in `/feature`, then `npm run verify`.
- Corrupt the result of every real sum, in amount and in unit, and list any that pass.
- The evals `evals/README.md` names for a Writing Standard change.
- One branch, `arithmetic-check`. The docs audit follows as its own commit. I ask before committing or pushing.

## As built

- The first version compared unit names and was replaced by the unit conversion described here, after its third review found wrong units it accepted.
- The "other ways to write a quantity" were added after the review of this design. Their tests were written alongside the script, so they were proven against the version before: 47 fail there.
- `inbound-links.mjs` exports `withoutFrontmatter`, which the check reuses.

## Review decisions

- **Fixed at the user's go-ahead, past the round cap:** a conversion multiplied where it should divide, found by the last review. The review of that fix found that ms and MB could cancel each other; that was fixed, with tests, at the user's go-ahead and without another review.
- **Known limitation:** a conversion that names the wrong prefixes (`5 GB × 1,000 KB a MB = 5,000 MB`) passes, since every step of 1,000 looks alike, and so does a wrong one past the sixth in a sum.
- **Known limitation:** a conversion turned round beside one the sum doesn't write passes when its units cancel neither way: `1 week ÷ 24 hours a day ÷ 5 minutes = 2,016`. Its amount is right, no page has one, and the Writing Standard asks for the missing step (`7 days a week`), which lets the check see it.
- **Known limitation:** any wrong conversion other than of 1,440, 3,600 and 86,400 (`100 seconds a minute`) passes. It could be a real rate, as `30 minutes a day` is.
- **Known limitation:** a unit left out on both sides passes when the amounts agree (`24 × 60 = 1,440`), since the numbers could be counts. The Writing Standard asks for the unit, and a reviewer looks for it.
- **Known limitation:** `100 requests/5 servers` isn't read, a number in an aside can be dropped, and `2bn`, `5G` and `gb` are words. House style writes none of them. Reading a slash after a word would misread paths and names such as `HTTP/2`.
- **Rejected:** accepting a restated step (`(3 + 4) ÷ 3 = 7 ÷ 3 ≈ 2.33`). It was built, and the next review showed that it let a wrong average through when the peak followed from it. No page needs it.
- **Rejected:** accepting `x ÷ y ≈ 1 in 37 million`. The quotient is 37 million, so the page writes that.
