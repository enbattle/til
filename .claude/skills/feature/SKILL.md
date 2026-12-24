---
name: feature
description: Run this repo's full spec-to-ship pipeline for a new feature or change — spec, TDD tests, implementation, independent adversarial review (code + UI), and docs — with role separation enforced only where independence actually prevents a specific bias, not for every named step. Use when the user asks to add, build, or ship a feature (or a batch of related ones) in this repo.
---

# Feature pipeline

The runbook: follow it stage by stage for the change the user asked for (their
request is this skill's argument). Why each stage is shaped this way is in
[docs/SDLC.md](../../../docs/SDLC.md).

**Non-negotiable rules, enforced at every stage below, not just described:**

1. The agent that writes tests never implements, and the agent that reviews
   never writes code. Each is a **separate, fresh** `Agent` call — never a
   `fork` ([why](../../../docs/SDLC.md#why-a-fresh-agent-never-a-fork)). You
   implement, triage and fix, and never edit a locked file.
2. After the test-writing stage and after implementing, run the gate checks
   (`git status`, the test-lock check) yourself. A subagent's self-report, or
   your own memory of what you changed, is not a gate.
3. Never commit or push without the user's explicit go-ahead — this pipeline
   ends at "ready to commit," not at "committed."

Only the test-writer, the reviewer, Stage 6's process-edit reader and an eval's
own agents run as agents. Everything else is yours: spec, implementation, docs, finding triage
and fixes. A fresh agent re-reads what you already know, so add no other
without a specific bias it would prevent. Tell every agent to run tests and
checks in the foreground: one that backgrounds a run and waits on it can stall
without ever reporting.

**Splitting the review.** When a change has more content files than one agent can
read in full, one owner reviewer takes the full diff plus its share of the
content; each extra reviewer gets the spec, docs/NON_NEGOTIABLES.md and only
its own content files. Stage 4a's rounds and cap count for the whole stage.
Don't split small work just to finish sooner. If the content to edit won't fit
in your own context, split the work across sessions through the spec.

## Stage 0 — Scope the request

Small and unambiguous (a copy tweak, a one-line fix, a config change)? Say so
and do it directly. **A bug of unknown size is triaged first:** reproduce it
and find the cause, read-only. A cause confined to one place, fixed without
changing behavior anything else relies on, is a direct fix with a regression
test that fails before the fix; one that spans modules, changes a convention
or needs a behavior decision comes back here. Name the current stage in your
replies ("Stage 2: writing tests").

## Stage 1 — Spec

Use `EnterPlanMode`, explore the relevant code yourself, and use
`AskUserQuestion` for any genuine judgment call. The plan must include:

- **Acceptance criteria as concrete, testable behaviors** ("typing a query
  that matches a topic's summary but not its title still returns that
  topic", not "search should work better"). They become Stage 2's tests.
- A check over content uses the shared `markdownParser()`
  (`src/lib/markdown.mjs`) or inspects the rendered output, not a regex
  or a second parser. One that has to work out what text
  means gets its general method in the spec before any list of cases: turn
  every wording into one form, then test that form (a sum: convert to base
  units, calculate, compare), not a rule per wording.
- A guard (a check script, the test lock, a structural test): where the
  inputs that can change its outcome can be listed in full, the spec pins all
  of them (an allowlist), not a list of known-bad names. Where they can't (HTML sinks), the
  spec says so and lists the vectors the guard must reject. A guard over source
  code matches parsed syntax, or a plain name the sink can't be reached
  without short of building the name at run time (as `check:raw-html` does,
  `\u` and `\x` escapes decoded, leaving `'inner' + 'HTML'` to review), never a regex over how the code is
  spelled. Its vectors cover each route code can take to the sink, not only
  spellings. A change that replaces, removes
  or narrows a guard lists, in the plan the user approves, each reject case
  it drops (from the base's test files) and each class the old guard rejected
  by construction (a parser sees through escapes and comments; a top-level
  script always runs), each kept as a criterion or dropped; a drop is recorded
  under `## Review decisions` as "Dropped at spec" so Stage 4 doesn't re-raise
  it. A vector a NON_NEGOTIABLES line names is never dropped. Stage 2 proves
  every case not dropped is still covered. Stage 4 tries every other way past
  the guard.
- A change to a script that is already locked (`docs/verification.md` lists
  them, e.g. `scripts/lib.mjs`) or a new `verify` step (the whole string is
  locked) is assigned to the Stage 2 test-writer, which writes its planted
  cases first. A change that widens the lock shows its new
  parts as `added` at Stage 3's gate; the spec can pre-approve exactly those,
  and the orchestrator then confirms with the previous script that nothing
  already locked changed, and re-takes the snapshot.
- Scope in and out; files/modules touched; which stage or role proves each
  acceptance criterion; the evals `evals/README.md`'s table names for any file
  it edits; whether there's a user-facing UI surface (decides Stage 4's
  browser check).
- A UI change: criteria cover content shorter than the screen, 375px and the
  widest layout, and every item of DESIGN.md's accessibility checklist it
  touches. A component that opens, closes or moves focus also names its
  WAI-ARIA Authoring Practices pattern, looked up rather than recalled, and
  makes each way that pattern starts and ends a state a criterion.
- A check against [docs/NON_NEGOTIABLES.md](../../../docs/NON_NEGOTIABLES.md):
  if the request needs to break a line there, say so and let the user amend
  that file or change the request. Don't plan around it quietly.

`ExitPlanMode` for approval. **Once approved**, save the spec as
`docs/specs/<slug>.md` (kebab-case), and run `npx prettier --write` on it
after every edit (here, `## As built`, `## Review decisions`), since each
`verify` runs `format:check` over it. The Stage 2 and
Stage 4 agents get this file, never your exploration or reasoning.

## Stage 2 — Tests first (red)

Spawn a **fresh** `general-purpose` agent (never `fork`). Give it the spec's
full content, the paths of 2–3 test files to match (e.g.
`src/lib/content.test.ts`, `src/components/MarkdownRenderer.test.tsx`), and
this instruction, close to verbatim:

> Write tests covering every acceptance criterion in the spec above. Only
> create or edit test files (any `*.test.*` or `*.spec.*` JS or TS file, such as
> `*.test.ts`, `*.test.tsx` or `*.test.mjs`: what `check:test-lock` locks; a
> guard script's planted-violation cases go in its own `scripts/<guard>.test.mjs`,
> split further if large; allowlist vector tables stay in
> `scripts/checks.test.mjs`, NON_NEGOTIABLES #6), a
> new `test*` script in `package.json` and its `npm run` step in `verify` if
> the tests need one, any `verify` step the spec assigns, any locked script the
> spec assigns to you, and test fixture
> content under `src/content/` or `src/system-design/` only if the spec
> requires new seed content to test against. Do not write or modify
> any implementation file. Run the suite yourself when done and confirm the
> new tests fail — report exactly which tests are red and why (missing
> implementation, not a typo in the test). A file that can't import a module
> nothing implements yet is red as a whole and hides each test's own reason,
> so a test that doesn't need that module goes in a file that doesn't import it.
> When you remove, merge or narrow a test (fewer cases, a looser assertion
> or a smaller fixture; a guard's reject case included), or the spec narrows
> what a guard checks, for each behaviour no longer asserted name a code
> change that breaks it and show a remaining test that passes on the
> unchanged code and fails on the change (a mutation in a copy outside the
> working tree). Where that code doesn't exist yet, list the mutation
> instead. None is needed for a behaviour the product no longer has (a
> replaced guard's cases don't count: its replacement must still reject
> them) or one the spec lists as "Dropped at spec"; say so. Your report lists
> each removed, merged or narrowed test with its mutation and the test that
> failed.

**Gate** (you run it):

```bash
git status --porcelain -uall    # every changed path is a test file, a fixture, package.json's test* scripts and verify steps, or a script the spec assigned
npm run test:run                # the new or edited tests for the new behavior must actually fail
# then every other verify step, as "Before every snapshot" below says; no later stage may fix a locked file
```

If an implementation file changed, or a new test passes immediately or is red
for a reason other than missing implementation, re-run
this stage with a corrected instruction. Cap: **2 corrected re-runs**, then
go to the user (the criteria probably aren't testable as written). An edited
existing test only has to fail if the edit encodes the new behavior.

A content fixture ships as real content, so it meets the Writing Standard.
Once locked, only a Stage 2 re-run may change it (a prose finding about it
goes to Stage 4a's test-writer). **Before every
snapshot**, here and in later re-runs, run each `verify` step up to and including
`test:run` as its own command: the chain stops at its first failure, so an
expected one hides whatever comes after it. Only the new tests may fail, plus
type errors for names the spec or finding introduces. Those also fail `build`, and
`check-bundle.test.mjs` may then fail on the old `dist/`.

Then lock the tests, naming every fixture the test-writer created or changed:

```bash
npm run check:test-lock -- --snapshot [fixture paths...]
```

The Stage 3, 4a and 5 gates compare against it; only a fresh test-writer's
change re-takes it.

**Re-running after Stage 3 has started** (a test looks wrong): you want the
tests to pass, so you don't decide this. Give a fresh test-writer Stage 2's
instruction, the failing output and the spec line it contradicts (not your
proposed fix), scoped to the tests you name, and tell it to keep any test the
spec supports. If it keeps the test, implement to it or ask the user. Gate:

```bash
npm run review:diff      # saved before and after the re-run: only the named tests and fixtures differ
npm run check:test-lock -- --verify   # lists exactly what the re-run changed
# then every verify step, as "Before every snapshot" says
```

Every listed path must be one you named (or a fixture it depends on);
a corrected test needn't fail. Re-take the snapshot, note the
changed test in the spec's `## As built`, then carry on with Stage 3. Cap: **2 re-runs per feature**; a third wrong test goes
to the user as a spec problem.

## Stage 3 — Implementation (green) + docs

Implement the spec yourself until the failing tests pass. Work from the saved
spec and the test files, not from memory of the planning.

- Don't edit, delete or add any file `npm run check:test-lock` locks (its header
  in `scripts/check-test-lock.mjs` lists them: every test file and vitest
  snapshot, the test runners' and the lock's own scripts and config, every
  ignore rule) or a fixture locked in Stage 2. If a test looks wrong or is too
  slow to run, re-run Stage 2 as above; don't add app code to work around it.
- If the spec is ambiguous in a way that blocks you, ask the user.
- Update any doc this change makes stale (`CLAUDE.md`, `README.md`, `docs/`,
  `.claude/skills/`, `evals/`) if it adds or changes a convention future work
  should follow. Update only what actually changed.

**Gate** (not `git diff`, which misses untracked files and staged edits):

```bash
npm run check:test-lock -- --verify   # MUST pass — any changed, deleted or added locked file is a hard stop
npm run verify
```

A lock failure: stop and surface it to the user; don't judge the edit
yourself. Only `verify` red: fix it, at most **2** more attempts at the gate,
then the user.

Also:

- **Keep the spec truthful.** If you deviated from the spec (a
  different mechanism, a changed signature, a behavior the tests forced), add
  an `## As built` section listing each and why; leave the original text.
- **See any new guard fail.** For a new regression guard (a `scripts/`
  check, a CI step, a size or bundle assertion), plant the regression in a
  copy outside the working tree (`git worktree add` or `cp -R` into the
  scratchpad) and confirm it exits non-zero. Its planted cases belong in the
  guard's own locked test file (Stage 2's instruction says which file):
  Stage 2 wrote them if the spec planned the
  guard; otherwise re-run Stage 2 for them before this gate
  passes.
- **Run the listed mutations.** Run each mutation Stage 2 listed for code
  that didn't exist then, the same way; a remaining test must fail on it, or
  re-run Stage 2 for that behaviour.

## Stage 4 — Adversarial review (code + UI)

**Not `/code-review`**: the `Skill` tool forks it from this session, so it
isn't independent (fine ad hoc, outside this pipeline). Spawn a **fresh**
`general-purpose` agent (never `fork`) with only the spec, the path of
[docs/NON_NEGOTIABLES.md](../../../docs/NON_NEGOTIABLES.md) and the full diff
from `npm run review:diff` (`git diff HEAD` omits new files) — no exploration,
implementation notes or framing of yours. Instruction, close to verbatim:

> Review the diff below against the spec above, adversarially — assume
> nothing in it is correct until you've checked it yourself. Read
> docs/NON_NEGOTIABLES.md first: a violation of any line there is at least a
> high-severity finding, whatever the spec says. Look for
> correctness bugs, missed edge cases from the spec's acceptance criteria,
> accessibility issues, and security issues. If this change has a
> user-facing UI surface, also start the dev server and actually drive it
> in a browser — click through the real flow, not just the happy path,
> check both themes and a mobile-width viewport, check the console for
> errors, and hold it to docs/DESIGN.md's accessibility checklist. Resizing
> the browser window may not change the page's viewport, so confirm
> `innerWidth` after resizing, or load the page in a 375px-wide same-origin
> iframe and compare `document.documentElement.scrollWidth` to it. Check the
> page with the widest content (tables, long code lines) for each kind of
> page the change renders, not only the page the diff names, since a change
> to a shared wrapper affects all of them. If the change adds a check or guard
> script, try every way you can find of regressing what it guards that it
> might miss, in a copy of the repo outside the working tree, and report the
> ones it misses as one finding that lists each missed vector with its own
> trigger (triage rules on each vector). For every
> finding, say whether this diff introduced it or it was already there, and
> name a realistic trigger: for app behavior, real inputs or content; for a
> guard or check, an edit an author following docs/content.md or
> docs/case-studies.md could plausibly make, or a shape a doc says the check
> covers (a doc/code mismatch is itself a finding). Label a finding without
> one "theoretical". If the spec has a `## Review decisions` list, re-raise a
> listed decision only with new evidence. If this change adds or edits topic
> content (`src/content/**/*.md` or `src/system-design/case-studies/*.md`),
> also hold the prose to every bullet of docs/writing-standard.md, including
> its "Case studies" section; a test fixture planted to break a rule is exempt. Also check whether
> this diff makes any documentation elsewhere in the repo (CLAUDE.md,
> README.md, docs/**, other SKILL.md files) inaccurate or incomplete —
> a convention this change establishes that isn't written down anywhere,
> a fact (a command, a file list, a section name) that a doc now states
> incorrectly. The implementer was already asked to update docs as part
> of Stage 3; verify that independently rather than trusting it was done
> correctly, the same way you verify the code itself. Do not write or
> edit any code in the working tree — review only. Report findings ranked by severity, or say
> explicitly that you found nothing worth flagging.

No findings, or only cosmetic ones → Stage 5, listing the cosmetic ones you
skipped in the handoff.
Findings already there before this diff → the Stage 5 list. Other real
findings → finding triage.

**Finding triage, before any fix.** Do it yourself, to this standard:

> For each finding below, confirm or dispute it with evidence from the
> current repo: does the input or shape it describes occur in real files,
> does it reproduce (try it in a copy outside the working tree, via
> `git worktree add` or `cp -R` into the scratchpad), and is it reachable?
> Reachable means:
> for app behavior, with real inputs or content; for a guard or check, by an
> edit an author following docs/content.md or docs/case-studies.md could
> plausibly make, or in a shape a doc says the check covers (a doc/code
> mismatch is itself a finding). Anything else is theoretical. Quote the file
> and line, or the command and its output, for each. Do not edit any file in
> the working tree.

Assign each finding one outcome from that evidence, weighing
impact × likelihood, not history alone (a severe-if-unlikely class such as
XSS, data loss or money created isn't dismissed because it hasn't happened
yet):

- **Fix with a test**: every reachable behavior bug, including a vector a
  guard misses.
- **Fix, no new test**: prose, docs or layout only.
- **Known limitation**: real but theoretical, or the fix costs more than the
  risk.
- **Reject**: not true of the current code or content.

A finding that breaks a line of docs/NON_NEGOTIABLES.md is never Known
limitation or Reject for reachability: it is Fix (with a test when that line
names a check or vector table, e.g. #6), and only the user can waive it, by
amending that file. For security, reachable means reachable under the threat
the line names, not by today's content.

You wrote the code under review, so waving a finding off takes more than your
own word. You may not Reject or Known-limit a finding you confirmed reachable
without asking the user. To Reject a High or Medium, or call it theoretical,
send the reviewer your evidence (`SendMessage`); if it withdraws the finding, that is a Reject; if it stands by it, the user
decides. The exchange isn't a fix round. Record each Reject and Known
limitation in the spec under `## Review decisions`, one line each with its
reason; the re-review gets that list, and the PR description repeats it.

### Stage 4a — Capped fix loop

Up to **2 rounds**, each in this order:

1. **Test first, only for Fix with a test** (a reachable behavior bug or a
   vector a guard misses, as finding triage defines reachable). A **fresh** test-writer gets
   Stage 2's instruction scoped to those findings; each test must fail for the
   finding's reason and exercise real output (the rendered page, the real
   file, the real CSS), not a re-implementation of it. Gate it like the Stage 2
   re-run, every `verify` step included, then re-take the snapshot. Another
   failure goes to a fresh test-writer, at most **2** times a round, then to the
   user. Any other change to a locked file goes here too,
   since you may not touch one: prose in a fixture, or a locked script
   (the lock's own, a runner). For a script, the brief names it as allowed;
   the test-writer adds the planted case to that guard's test file (Stage 2's
   instruction says which file), shows it failing, then edits the script, and the gate accepts the script in
   `--verify`. These runs don't count against Stage 2's caps and aren't
   logged. For a guard, the test-writer plants every vector triage rated Fix
   in one pass. If the guard enforces more than one rule and its test file
   lacks a case that one of them accepts or rejects, it adds that case too;
   those cases needn't fail, since they exist so a fix to one rule can't
   quietly break another.
2. Fix the findings yourself, under Stage 3's rules and gate.
3. Re-run the review and finding triage on a fresh `npm run review:diff`.
   If every change this round is prose in `src/content/**/*.md`,
   `src/system-design/case-studies/*.md` or a doc that isn't a `SKILL.md`,
   and no fixture or locked file changed, save `npm run review:diff` before
   you fix; the fresh reviewer then gets Stage 4's brief with the
   fixed findings and each changed paragraph, before and after, in place of
   the full diff, confirms each fix holds or names what it broke, and raises
   nothing new.

Only fix outcomes the diff introduced count as remaining findings. After
round 2, open Mediums and non-cosmetic Lows default to Known limitation; if any finding
remains, **stop** and report to the user rather than running a third round.
Rounds past the cap are for High findings only, one per explicit go-ahead:
then stop and report again (NON_NEGOTIABLES #12). "Keep
going until it's clean" authorizes one round; say so.

## Stage 5 — Final gate and handoff

```bash
npm run check:test-lock -- --verify   # the reviewer ran the app; confirm it changed no locked file
npm run verify
npm run check:test-lock -- --clear    # the run's snapshot has done its job
```

Run and log the evals the spec listed, then summarize: what changed, a link to
the spec, the review outcome, the eval results, each Reject and Known
limitation with its reason, and that everything above is green.
List separately each finding this change didn't cause, for the user to fix
now, file or drop. Add the Stage 6 result. Ask before committing or pushing.

## Stage 6 — Retrospective

In the same handoff, by you. Look for friction that actually happened: a gate
or agent output that was wrong or misleading, redone work, a doc that turned
out false. Evidence: the agents' reports, failed gates, tools that misbehaved.
Don't invent friction or add a rule to justify the stage; a run with none
reports "nothing to change" and only logs its row.

For each real issue, first judge its severity. One a stage let through (it
reached main, was caught only by chance, or was a High that review found
because the spec or tests never covered it) that is user-visible, breaks a line
of docs/NON_NEGOTIABLES.md or falls under a published standard (WCAG, WAI-ARIA,
OWASP; looked up, not recalled) gets its process fix in this retro, on its
first occurrence. Other friction may wait for the pattern `docs-audit` looks
for; the Retro cell then says why, and what would trigger a revisit. Then ask: could something be deleted or simplified
instead? Otherwise fix it at the strongest level that fits: (1) a mechanical
check (script, test, CI step), which still gets Stage 3's planted-regression
test; (2) a correction in place to the doc or skill that covers the area (a
new section only when nothing fits); (3) a new sentence, only if neither
applies. A retro aims for no net added words in process files; when it adds,
the pipeline-log row's Retro cell says what it removed. A bug
this change didn't cause goes on the Stage 5 list, and a problem in a topic is
fixed in 4a or listed there; neither is a retro edit. When the row's Agents
count is high, name the stage that cost the most before proposing any change,
since an agent earns its cost only where its independence prevents a bias
(docs/SDLC.md).

If a [deferred practice's](../../../docs/DEFERRED_PRACTICES.md) revisit
condition came true, propose adopting it (a large one is its own `/feature`)
and update or remove its entry; lessons and fixes don't go there.

If the edits touch a process file (a `SKILL.md`, `CLAUDE.md`, a doc under
`docs/` other than a spec or the pipeline log, `evals/`, `.claude/hooks/`),
**one fresh** `general-purpose` agent (never `fork`) reads them first, given
the diff, the friction evidence per edit (not your reasoning) and the files'
paths, review only. Ask it, skeptically: does an edit contradict existing text
(counts and stage numbers included); could a hurried newcomer apply it
differently; is each edit earned by its evidence; would a check or a deletion
make the prose unnecessary. It also dry-runs the text against two or three
realistic runs, saying where it gave no clear answer. One pass: fix each
finding you can't refute in a sentence, report the rest.

Show the user the findings, proposed edits and review findings you didn't act
on. Once approved, commit the retro edits separately and run the eval
`evals/README.md`'s table names for them.

Then append this run's row to [docs/pipeline-log.md](../../../docs/pipeline-log.md),
following its header (columns, the Retro cell, **Escaped defect**), once the
user has decided on the retro edits: in the retro commit; when there is none,
in the feature's commit if it isn't made yet, else a commit of its own. Until
then the Stage 5 handoff carries the row's draft, so a later session can
append it. The Retro cell records that decision (applied, or declined with its
reason), never a pending proposal (`check:pipeline-log` rejects one). No
independent read; run `npm run check:pipeline-log` and
`npm run format:check`. A bug this run fixed that an earlier approved run
introduced is friction for this retro.
