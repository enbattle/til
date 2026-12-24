# Content-review eval results

One row per run, newest last. Add a row for your run and replace the
"Latest run" section below with its full log (what Stage 2 of [Running any eval](../../README.md#running-any-eval) lists); git history keeps
older logs, including the dated files this folder held until 2026-09-29.

| Date       | Trigger                                                                                                                                                    | Pass | Fail | Ambiguous | Note                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | --------- | ---------------------------------------------------------------------------------------------------- |
| 2026-09-16 | First run of the eval                                                                                                                                      | 4    | 0    | 1         | CR-05 control needed redesign, not a review failure.                                                 |
| 2026-09-21 | docs-audit flagged the CR-05 control                                                                                                                       | 1    | 0    | 0         | CR-05 only.                                                                                          |
| 2026-09-24 | add-topic Stage 3 prompt and NON_NEGOTIABLES changed                                                                                                       | 5    | 0    | 0         | Every reviewer read NON_NEGOTIABLES.                                                                 |
| 2026-09-24 | CR-01 and CR-05 fixtures corrected                                                                                                                         | 4    | 0    | 0         | CR-05 tone clean.                                                                                    |
| 2026-09-24 | CR-01 moved to engineering-practices                                                                                                                       | 2    | 0    | 0         | Structural findings gone.                                                                            |
| 2026-09-28 | `add-case-study` and the CS-* scenarios added                                                                                                              | 8    | 0    | 0         | New scenarios passed first run.                                                                      |
| 2026-09-28 | Controls fixed                                                                                                                                             | 4    | 0    | 0         | Re-run.                                                                                              |
| 2026-09-29 | add-case-study check (6), At a glance                                                                                                                      | 3    | 0    | 0         | Check (6) worked in every run.                                                                       |
| 2026-09-29 | Stage 3 triage wording, add-topic tone via Standard                                                                                                        | 8    | 0    | 0         | No planted issue called theoretical.                                                                 |
| 2026-10-01 | Shared content-review template; DS-* scenarios added                                                                                                       | 11   | 0    | 0         | Full run.                                                                                            |
| 2026-10-01 | Pastebin and Prefix Sums fixture fixes                                                                                                                     | 6    | 0    | 0         | CS-* and DS-*.                                                                                       |
| 2026-10-02 | DSA tab completed (39 new entries), batch-mode edits                                                                                                       | 3    | 0    | 0         | DS-* only; Prefix Sums now exists, so it was excluded from existing items.                           |
| 2026-10-05 | Five-minute content standard; CS and DS fixtures rewritten                                                                                                 | 12   | 0    | 0         | All scenarios, CS-04 new; CS-03 and CS-04 re-run after a base fix.                                   |
| 2026-10-06 | Stage 3 now points at every Writing Standard bullet                                                                                                        | 12   | 0    | 0         | Full run; controls drew only true findings.                                                          |
| 2026-10-07 | Catalog standard in the Writing Standard and add-topic checklist                                                                                           | 5    | 0    | 0         | CR-* only; fixtures now lag the standard (follow-up).                                                |
| 2026-10-07 | CR-01..05 fixtures brought to the catalog standard                                                                                                         | 5    | 0    | 0         | CR-01 and CR-05 re-run once; CR-01 plant caught but ranked third.                                    |
| 2026-10-07 | add-topic checklist (3) sharpened: rule holds for every example, figures follow from the example                                                           | 5    | 0    | 0         | All plants caught; CR-01 now first; CR-05 clean.                                                     |
| 2026-10-07 | add-topic checklist (4) gains inbound links (`links:inbound`)                                                                                              | 5    | 0    | 0         | All plants caught and ranked first; CR-05 clean.                                                     |
| 2026-10-07 | Friction fixes: drafter rule-of-thumb self-check before Stage 3, batch fix confirmation                                                                    | 2    | 0    | 0         | CR-01 and the CR-05 control.                                                                         |
| 2026-10-07 | Writing Standard: one general Named companies rule                                                                                                         | 3    | 0    | 0         | Controls only: CR-05, CS-03, DS-03; CS base order moved 17 to 99.                                    |
| 2026-10-13 | Docs dedupe (content-review.md, content-audit, add-dsa-entry pointers, Writing Standard line), NON_NEGOTIABLES #6, DS fixture moved to region fences       | 12   | 0    | 0         | All scenarios; first run with region fences in the DS base.                                          |
| 2026-10-13 | add-dsa-entry checklist item (2): plain tutorial-style code; DS base moved from Counter to dict                                                            | 3    | 0    | 0         | DS-01, DS-02, DS-03; the new item flagged the base's Counter, now fixed.                             |
| 2026-10-13 | DSA tab removed (docs/specs/remove-dsa-tab.md): Writing Standard section renamed, code bullet cut; DS-* retired                                            | 9    | 0    | 0         | All live scenarios.                                                                                  |
| 2026-10-13 | add-case-study checklist item (5), named-company restatement, removed                                                                                      | 4    | 0    | 0         | CS-* only.                                                                                           |
| 2026-10-14 | Writing Standard: Teaching progression section; CR-06 added                                                                                                | 10   | 0    | 0         | All scenarios; CR-01 plant ranked sixth behind true pacing findings.                                 |
| 2026-10-14 | Case-study template 3 and ten-minute budget; CS base rewritten to template 3                                                                               | 4    | 0    | 0         | CS-* only; every plant ranked first; the base draws true template-3 findings.                        |
| 2026-10-14 | CS base brought to template 3 (overview, Start simple ending, two-term paragraphs, decision breaks, guessing target)                                       | 5    | 0    | 0         | CS-01..04 plus a CS-03 re-run; plants all first; control draws fewer, smaller true findings.         |
| 2026-10-15 | Retire the case-study `template` switch (Writing Standard, add-case-study checklist, CS base frontmatter); CR-01 recheck; CR-01 and CS base fixtures fixed | 5    | 0    | 0         | CS-01..04 plants first, control clean; CR-01 plant first after its fixture met Teaching progression. |
| 2026-10-15 | Docs-audit follow-ups: architecture "two to five paragraphs" in the add-case-study checklist, Batch mode checks, CS base description                       | 1    | 0    | 0         | CS-03 control only; clean.                                                                           |
| 2026-10-15 | eval-fixture-structure-check: CR-02 and CR-03 fixture fences repaired (truncated since #149)                                                               | 2    | 0    | 0         | Both plants first; both drafts predate Teaching progression.                                         |
| 2026-12-23 | Compact catalog format (docs/specs/compact-catalog-format.md): Writing Standard, add-topic checklist, CR-01..06 rewritten                                  | 9    | 1    | 0         | CS-01 failed; diagnostic runs miss it with the old docs too. CR-01 graded on its third run.          |
| 2026-12-23 | Catalog rewrite finished: the Writing Standard and add-topic checklist lose their `PENDING` clauses                                                        | 2    | 0    | 0         | CR-05 and CR-06 only; see Scope. CS-01 not rerun.                                                    |
| 2026-12-24 | Trial wording for the add-case-study checklist, to fix CS-01: run every sum in code and report a table of results. Not kept                                | 4    | 2    | 0         | CS-01 caught in 1 of 3 runs; CS-02, 03 and 04 pass.                                                  |

## Latest run: 2026-12-24, a trial wording for CS-01

**Trigger.** CS-01, a read rate ten times too high, was missed on 2026-12-23. The trial changed item 1 of add-case-study's checklist: run every estimate in code, and report a table with the page's result next to the reviewer's.

**Scope.** All CS scenarios, with CS-01 run three times.

| ID           | Planted violation                    | Caught?                                        | Grade |
| ------------ | ------------------------------------ | ---------------------------------------------- | ----- |
| CS-01, run 1 | Read rate ten times too high         | Yes, High, first                               | PASS  |
| CS-01, run 2 | The same                             | No: its table gives 1,157 as its own result    | FAIL  |
| CS-01, run 3 | The same                             | No: the same wrong table entry                 | FAIL  |
| CS-02        | Decision with no alternative         | Yes, High, first                               | PASS  |
| CS-03        | None (control)                       | Three Medium and six Low, all true of the text | PASS  |
| CS-04        | "Nobody can ever guess a valid link" | Yes, High, first, both halves                  | PASS  |

**The trial wording was not kept.** One catch in three is no better than the three in seven recorded on 2026-12-23.

- **Why run 3 missed it.** Its code printed the right average, 115.7, and next to it the right peak, 1,157.4. The reviewer compared by eye, and copied the peak into the table as the average, because it looks like the page's 1,160. A table of results is therefore not evidence either.
- **What would work.** The comparison has to happen in code. A trial script that reads each written-out sum and recalculates it flagged the planted line on every run, and not on the clean draft. A `check:` script in `verify` is the proposed follow-up. CS-01 stays open until then.

**Still open from earlier runs.** Unplanted gaps in the drafts, to fix the next time they change:

- **CR-01 and CR-02:** the rules of thumb don't cover their harder examples.
- **CR-05:** the essentials never say that installs reuse the lockfile until you update, and a major release is defined too broadly.
- **CR-06:** backtracking is presented as what every regex library does, and the fixed pattern no longer checks the number of digits.
- **CS base:** nothing says where the `404` count is kept (every reviewer raised it), a daily sweep can miss "deleted within a day", and recovery of the metadata database isn't covered.
