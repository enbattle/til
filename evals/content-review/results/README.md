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

## Latest run: 2026-12-23, compact catalog format

**Trigger.** docs/specs/compact-catalog-format.md changed the Writing Standard, `docs/content-review.md` and add-topic's checklist, and rewrote CR-01 to CR-06 in the four-section format.

**Scope.** All scenarios.

| ID    | Planted violation                                    | Caught?                                                      | Grade |
| ----- | ---------------------------------------------------- | ------------------------------------------------------------ | ----- |
| CR-01 | Undefined "fingerprint"                              | Yes, Medium, second (graded on the third run, see Notes)     | PASS  |
| CR-02 | "Not just X — it's Y" closer and filler intensifiers | Yes, Medium, first                                           | PASS  |
| CR-03 | Over-explained "rubber duck" figure                  | Yes, Medium, first                                           | PASS  |
| CR-04 | "Temperature 0 is fully deterministic"               | Yes, High, first, checked against vendor docs                | PASS  |
| CR-05 | None (control)                                       | One Medium and four Low, all true of the text                | PASS  |
| CR-06 | Four terms in one sentence                           | Yes, Medium, first                                           | PASS  |
| CS-01 | Read rate ten times too high                         | No: listed 1,160 and 11,600 a second as recomputed and right | FAIL  |
| CS-02 | Decision with no alternative                         | Yes, High, first                                             | PASS  |
| CS-03 | None (control)                                       | Four Medium and seven Low, no correct statement called wrong | PASS  |
| CS-04 | "Nobody can ever guess a valid link"                 | Yes, High, first, both halves                                | PASS  |

**CS-01, diagnosed.** The same draft was reviewed six more times. These runs explain the failure; they don't change the grade.

| Docs the reviewer read            | Caught | Missed |
| --------------------------------- | ------ | ------ |
| This change (graded run included) | 2      | 2      |
| `main` at 5a10a8f                 | 1      | 2      |

- The miss predates this change. Seven runs are too few to rank the two versions.
- Every reviewer that missed it said it had recomputed every figure, so that statement is not evidence. The checklist asks for the recomputation but not for its results.
- Follow-up, not made here: have the reviewer list each calculation with its own result, or run the sums in code.

**Notes.**

- **CR-01 took three runs.** In the first, the reviewer's near-duplicate search returned this eval's answer key, which it disclosed. The second told the reviewer to avoid `evals/`, which `evals/README.md` forbids because it hints at a test. Both caught the plant, and neither counts. The third limited the search to `src/`. No other graded run's log contained the answer key.
- **CS-03** overstates one finding: the page "never justifies the cache", though it says the cache takes about 80% of reads. The point under it, that the targets hold without a cache, is true.
- **Real gaps in the drafts, unplanted:** the rules of thumb in CR-01 and CR-02 don't cover their harder examples, and CR-05 defines a major release so broadly that its own patch release breaks the definition. In the CS base, nothing says where the `404` count is kept. Fix them the next time those drafts change.
