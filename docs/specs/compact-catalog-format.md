# Spec: compact catalog format

Approved 2026-12-23.

## Context

The 80 catalog topics total about 74,000 words. The standard says to aim for 600–900 words, but the median is 947 and the cap is 1,000: drafts grow to fill it. The user wants each topic as short as possible while still giving the essentials, a simple and a harder example, and what to watch out for. Three pilots (Caching, Race Conditions and Locking, Procrastination) came out at 438–501 words, and the user approved the format.

This feature changes the standard, checks, evals, skills and docs. **It rewrites no published topic.** The rewrites and six merges follow as `add-topic` batches (see Rollout). System Design pages keep their text, template and budget.

## Design

### 1. The format (docs/writing-standard.md, "Catalog topics")

The body is exactly four `##` sections, in this order, with nothing before the first:

| Section            | Holds                                                                                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `The essentials`   | The problem in a concrete situation, the idea, its name, when to use it. Ends with the `**Rule of thumb.**` paragraph. Aim for 200 words or fewer. |
| `A simple example` | The idea working, with real numbers or code.                                                                                                       |
| `A harder example` | The same scenario where the simple answer breaks or, for "X vs. Y", where the choice flips.                                                        |
| `Watch out for`    | One list of 2–4 real mistakes, each with its consequence or fix.                                                                                   |

- **Length:** at most 600 prose words, aiming for 350–500. Stop when the four parts are covered; the cap isn't a target. Merged topics get the same cap.
- **Reader:** an engineer meeting the topic for the first time, or returning after a while.
  - Assume general working knowledge: databases, transactions, HTTP, threads, basic SQL.
  - Explain the topic's own terms, plus specialised terms it borrows.
  - `focus-and-attention` topics assume no subject knowledge.
- **First-section test:** after reading only `The essentials`, could that reader explain the problem, the idea and when to use it? The standard shows one summary that fails this and one that passes (the locking pair from the pilot discussion).
- **What to cut:** keep a "why" when missing it would lead to a wrong decision; otherwise cut it.
- **Dropped:** `## Where you'll meet this`, and the route sentence for catalog topics (the fixed headings are the route).
- **Kept:** describe then name, at most two new terms a paragraph, shown arithmetic, one running example, title pattern, verified claims, no company internals.

"Teaching progression" gains a short paragraph mapping its stages onto the four headings, as it already has for case studies. Its rules for case studies don't change.

### 2. The check (`src/content/topic-structure.test.ts`)

`CATALOG_WORD_BUDGET` becomes 600. The parser-based checks become:

- the H1 and H2 headings anywhere in the body, nested ones included, are exactly the four above, in order (an allowlist);
- the first block is `## The essentials`;
- exactly one `**Rule of thumb.**` paragraph, and it is the last block of `The essentials`;
- each section holds at least 25 prose words (code doesn't count);
- `Watch out for` holds exactly one top-level list, with 2–4 items;
- the title rules, unchanged.

**Rollout list.** A pinned `PENDING` set names every topic not yet converted, starting with all 80. This is the mechanism `docs/specs/catalog-standard.md` used.

- A pending topic is still held to the title rules, exactly one rule-of-thumb paragraph, and 1,000 words.
- The test fails when an entry names a missing topic, or a topic that already passes the new checks. The list can only shrink.
- New topics are never added to it.

### 3. Tests that would block the merges

These pin the four coding-agent topics by slug, and two of those topics are due to merge:

- `src/App.coding-agents.test.tsx`: take the section's topics from the loader.
- `src/content/redirects.test.ts` and `src/pages/TopicPage.redirects.test.tsx`: each old URL must reach a live `coding-agents` topic, not one with the same slug.
- `src/lib/catalog-gaps.test.ts`: replace the four-slug case with "no body links to any redirect source".

### 4. Eval fixtures (`evals/content-review/scenarios.md`)

CR-01 to CR-06 are rewritten to the new format, each keeping exactly one planted problem (CR-05 stays the clean control).

**CR-01 needs a new plant.** It relies on "hash function" being undefined, which the new reader is assumed to know. Its harder example will instead rely on an undefined "fingerprint" when a cuckoo filter handles deletes.

### 5. Skills and docs

- **`add-topic`:** the new format; the closing-section steps removed; the checklist gains the first-section test. In rewrite mode, the drafter lists what was cut. The reviewer checks that no cut makes a claim false, leads to a wrong decision, or removes an anchor or term an inbound link needs.
- **`content-audit`:** remove the "Where you'll meet this" instruction.
- **`docs/content.md`:** replace the closing-section rules with the four sections and the `PENDING` list.
- **`docs/content-review.md`, `docs/verification.md`, `reading-time.ts` comment, `content-review-eval`:** update only what becomes false. In batches, each drafter removes its own `PENDING` entry and the integration step combines the removals.
- `CLAUDE.md` needs no change.

### 6. Pilots

The three drafts are saved as `docs/specs/compact-catalog-format-pilots.md`, since their temporary folder can be cleared. Batch 1 publishes them and deletes that file.

## Acceptance criteria

1. `CATALOG_WORD_BUDGET` is 600; the case-study `WORD_BUDGET` stays 2,300.
2. A valid fixture passes. 600 words passes and 601 fails, naming the count.
3. Each of these fails, naming the problem:
   - a missing, renamed, reordered, duplicated or extra H2;
   - an H1, or an H1/H2 nested in a blockquote or list;
   - any text before the first heading;
   - the rule of thumb missing, not bold, duplicated, in another section, or not last in `The essentials`;
   - a section with 24 prose words, or one padded only by code;
   - `Watch out for` with no list, two lists, 1 item or 5 items.
4. An H3 inside a section passes. Every existing title case still passes or fails as it does today.
5. `PENDING`: a missing topic, or a topic that already conforms, fails by name. A pending topic still fails on a bad title, a missing rule of thumb, or 1,001 words. A topic not listed gets the full checks.
6. All 80 real topics and all six CR drafts pass their applicable checks.
7. The tests in design 3 pass today. In a scratch copy, they also pass after `documentation-vs-skill-vs-hook` is merged into `context-is-a-budget` with its links and redirects updated.
8. No live doc or skill still states the 1,000-word cap, the 600–900 aim or the closing section as the current rule, except where it describes pending topics. `npm run verify` passes.

**Who proves what:** Stage 2 covers 1–7, including the locked tests and the CR fixtures. Stage 3 covers the constant, the docs and skills, and 8. The orchestrator runs the criterion 7 scratch merge and the evals.

**Stage 2 gate note:** the checker lives inside its test file, so most planted cases pass as soon as they're written. Only the 600-word cases start red. For every other rule, the test-writer shows that removing it makes a planted case fail.

## Scope

- **In:** the files named above.
- **Out:** topic rewrites, merges, case studies, app UI, registry, bundle budgets.
- **UI surface:** none, so no browser check. Batch 1 checks a converted page in both themes and at 375px.
- **Non-negotiables:** no conflicts. #4 still holds, against the updated standard.

## Review decisions

Dropped at spec, because the product no longer has the section: every reject case for `## Where you'll meet this` (missing, duplicated, curly apostrophe, H1 form, under 25 words, not last, rule of thumb after it). The exact four-heading rule replaces their general protection, including nested headings and code not counting as prose.

**After Stage 4, round 1.**

- **Fix with a test:**
  - A pending topic that already uses any of the four headings gets the full checks, so a rewrite left on `PENDING` can't pass with a mistake in it.
  - Every internal link with a `#fragment`, in topics and case studies, must match a heading on the page it links to. Rewrites remove the old headings, and nothing caught a dead anchor.
- **Fix in the fixtures:** CR-05's three terms in one paragraph; the rounding in CR-01 and CR-06; CR-06's unmentioned trailing dash; CR-02's double gloss.
- **Fix in the docs, no test:** inline code counts as prose; a merge drafter makes its own `REDIRECTS` edits; drop a removed heading's anchor; a merge can send part of a topic elsewhere; hash functions are assumed knowledge; describe-then-name covers bullets; case studies link to topics written for an engineer.
- **Known limitations, theoretical (no page has the shape):** a footnote adds a "Footnotes" H2 the checker doesn't see; an empty rule of thumb passes; an empty list item counts toward the 2–4; a second rule spelled `Rule of thumb:` or placed mid-paragraph isn't counted; a link definition or HTML comment after the rule fails as "not the last block".
- **Known limitation, approved in design 2:** a pending topic isn't checked for where its rule of thumb sits or for its old closing section. This ends when the topic is rewritten.
- **Left to batch 1:** the pilots' own wording (three terms in one Caching paragraph; locking bullets that name before describing).
- **Reject:** the Procrastination paragraph said to have six sentences has five and a bold label.

**After Stage 4, round 2.**

- **Fix with a test:**
  - An internal link must have a shape the link checks read: `/section/slug` or `/system-design/slug`, with an optional `?query` or `#fragment` and no trailing slash; a live section page or `/system-design` with no fragment; or an in-page `#id`. The site's own full address and relative paths fail.
  - A pending topic counts as rewritten when any heading matches one of the four in any case or level.
  - The `Watch out for` list is that section's last block.
- **Fix in the fixtures:** CR-01 shows where 1.4 comes from; CR-04's rule of thumb covers its harder example.
- **Fix in the docs, no test:** review of prose a merge moves to a third page; dead anchors on a batch-mate's page; tests and eval premises that quote old text; cross-page fragments in case studies; describe-then-name in `The essentials`; which part of the title pattern the test checks.
- **Known limitations:** a rewrite left on `PENDING` with four entirely different headings passes (review checks the list); `The essentials` holding only its rule passes (the first-section test catches it); a second rule spelled `Rule of Thumb.` isn't counted; the 200-word aim for `The essentials` isn't checked, by design.
- **Reject:** checklist item 1 rejecting a moved topic's `PENDING` line. It rejects only new topics, and a moved one isn't new.

**After the final review.**

- **Fixed in the docs, no test:** a merge can leave a page linking to itself; batch integration now covers repointed links on a batch-mate's page and deleted files.
- **Known limitations** (theoretical; no page has these shapes): a link definition, comment or footnote after the `Watch out for` list fails as "not the last block"; a bold or linked heading passes as the exact heading; `|` or `;` as a subtitle separator passes; `https://enbattle.github.io//til/` and `https://enbattle.github.io./til/` pass as external links.

## As built

- **Process change, added at the user's request before the pull request.** Subagents now only write tests, review and run evals. `/feature`'s implementer, finding triager and fixer, and batch mode's drafters and worktrees, are folded into the main session; `docs/NON_NEGOTIABLES.md` #8 changes to match. Design 5's batch details are replaced by `docs/content-review.md`'s new "Batch mode", and batches drop from about eight topics to four.
- **`/feature` runs every `verify` step separately before locking tests.** In this run a partial gate locked a `check:colors` failure.

## Verification

- Stage gates as in `/feature`, then `npm run verify`.
- `content-review-eval`: all scenarios, since the Writing Standard changes.
- `skill-routing-eval`: SR-02, SR-04, SR-06, SR-11, SR-16.

## Rollout (after this merges)

Batches of about eight through `add-topic`, one pull request each, 80 topics becoming 74.

1. **Batch 1:** the three pilots, properly reviewed. You check the live result before the rest proceed.
2. **Batches 2 onward:** the other merges first, then the remaining rewrites by section.
3. **Last batch:** delete `PENDING` and tighten the reading-time test from five minutes to three.

The surviving page keeps its URL, and the other redirects to it:

| Merged topic                   | Survives                   | Folded in                                              |
| ------------------------------ | -------------------------- | ------------------------------------------------------ |
| Race Conditions and Locking    | `race-conditions`          | `optimistic-vs-pessimistic-locking`                    |
| Proxies and Load Balancers     | `forward-vs-reverse-proxy` | `load-balancers-and-cdns` (CDN part goes to `caching`) |
| Sagas and Workflow Engines     | `saga-pattern`             | `workflow-engines`                                     |
| AI Agents and Tool Use         | `what-are-ai-agents`       | `tool-use-function-calling`                            |
| Read Replicas                  | `read-replicas`            | `scaling-reads-vs-scaling-writes`                      |
| Instructions for Coding Agents | `context-is-a-budget`      | `documentation-vs-skill-vs-hook`                       |

Batches also handle what depends on the old text: link-only edits in case studies, the recorded search results in `search-content.test.ts`, the SR-06 premise quoting Caching, and the case-study fixture linking to `load-balancers-and-cdns`.

## Appendix: the two summaries for the Writing Standard

Fails the first-section test, since it only works for a reader who already knows the terms:

> Optimistic locking uses version checks to detect write conflicts at commit time, while pessimistic locking acquires exclusive row locks up front.

Passes it, going problem, then idea, then name:

> Two buyers click "Buy" on the last ticket at the same moment. Both requests read a stock of 1, both write 0, and you've sold one ticket twice. That's a **race condition**: each request is correct alone, but the result depends on how their steps interleave.
>
> The fix is to leave no gap between the check and the write. If both fit in one SQL statement, let the database do it. If they don't, either lock the row before reading it (**pessimistic locking**) or write only if the row hasn't changed since you read it (**optimistic locking**).
>
> **Rule of thumb.** Try one guarded statement first. Otherwise, use a version check when conflicts are rare and a row lock when they're common.
