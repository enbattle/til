---
name: add-topic
description: Add a new topic markdown file to an existing section in this til repo, or rewrite an existing topic to the catalog standard (including merging two topics or moving one between sections), with an independent review against the Writing Standard before it's considered done. Use when the user asks to add a topic, write up a til entry, add an entry about some subject to an existing section, or rewrite, merge or move catalog topics to the catalog standard (one topic or a batch) — not for adding a brand-new section (that's a registry.ts change; follow the "Adding a new section" steps in docs/content.md, or use /feature if it should get full review), and not for anything touching app code.
---

# Add a topic

A new topic file is the most common change in this repo, and the least
code-shaped: prose held to the
[Writing Standard](../../../docs/writing-standard.md) (its "Catalog topics"
section sets the reader, sections, budget, voice and title) and the
frontmatter contract in [docs/content.md](../../../docs/content.md), drafted
directly and then reviewed by a fresh agent. The review stages, and why content
gets this lighter process, are in
[docs/content-review.md](../../../docs/content-review.md).

## Stage 0 — Scope check

This skill is for a topic file in an **existing** section only. If the
request also needs a new section (a `registry.ts` change), a change to
`content.ts`/`frontmatter.ts`, or any other app code, stop — that's a
`/feature`-shaped change (or, if it's genuinely just the "Adding a
new section" process in docs/content.md with no ambiguity, just do that
directly). Don't stretch this skill to cover code changes.

**Rewrite mode.** Rewriting an existing topic to the catalog standard also
follows this skill, with the same stages. Treat the old text as research notes,
not a draft to trim: rebuild the topic around one running example, and list
what you cut for the reviewer. The topic keeps its file and slug, and its line
leaves `PENDING` in `src/content/topic-structure.test.ts`.
Before drafting, run `npm run links:inbound -- <section>/<slug>` (for a merge,
on each topic). It lists every page that links to the topic, with the anchor
and the sentence around each link. Keep every term those sentences rely on. If a
link's anchor names a heading the rewrite removes, drop the `#anchor` and keep
the link.
A merge folds one topic into another and deletes the old file; a move changes a
topic's section or slug. Both follow docs/content.md's "Moving, merging or
renaming a topic" (`git mv`, repointed links, a `REDIRECTS` entry, `PENDING`).

## Stage 1 — Draft the topic

Write the file yourself, directly — drafting prose has no adversarial bias
to guard against (the same reasoning `docs/SDLC.md` gives for keeping spec-writing
with the orchestrating session), so there's no reason to burn a subagent on
a first draft. Follow the contract in docs/content.md ("Content architecture") and
docs/writing-standard.md exactly:

- File at `src/content/<section-slug>/<topic-slug>.md`, slug kebab-case,
  matching an existing section folder.
- Frontmatter: `title` (the title pattern in the Writing Standard's "Catalog
  topics"), one-sentence `summary` (the scannable hook, not a summary of the
  body), `date` (today; a rewrite keeps the original date).
- Body: the four sections in "Catalog topics", for the reader it describes.
  Put `The essentials` through its first-section test before going on.
- **Structure and budget**: run `npx vitest run src/content/topic-structure.test.ts`
  rather than estimating: it names the word count when the prose is over budget,
  and every other mechanical problem. Never add a new topic to its `PENDING` list.

- **If a System Design case study already leans on the new topic's idea,**
  you may add a link to it there, at the point the case study uses it (a
  link-only edit to `src/system-design/case-studies/<slug>.md`; list it for
  the Stage 3 reviewer). This is optional: case studies have no coverage
  requirement, and a topic needs no case study.
- **Link existing topics to the new one where they already lean on it.** If
  other topics use the new topic's central term without explaining it, link
  that term's first mention in each to the new topic. Keep these edits
  link-only; any other prose change to an existing topic is its own change,
  except the part of a merged topic that moves into a third page.
  List them for the Stage 3 reviewer.

If anything about scope or angle is genuinely ambiguous (which section it
belongs in, how deep to go), ask the user — don't guess on something only
they'd know.

## Stage 2 — Self-check

```bash
npm run verify
```

`verify` already runs the structural tests (docs/content.md names each one and
what it catches), so this stage confirms they still pass; it never writes new
tests. A topic file never needs its own test. If a test or eval quotes text you
changed (`RECORDED` in `src/lib/search-content.test.ts`, or a `premise:` comment
under `evals/`), update it in the same change; a premise's scenario prompt
changes with it.

## Stages 3–4 — Review and final gate

Follow [docs/content-review.md](../../../docs/content-review.md) with:

- **`<kind>`**: til topic.
- **Existing items**: the other topics in the same section.
- **Files**: the topic, and any page a merge moved prose into, in full; the
  `git diff` of that page, of each case study or topic given a link in Stage 1, of
  each page whose links were repointed or whose anchors were dropped, of
  `src/content/topic-structure.test.ts`, and of any test or eval Stage 2 updated; in
  rewrite mode, the old version (`git show HEAD:<path>`) of each rewritten or
  merged topic, its `npm run links:inbound` output, and the list of what was cut.
- **`<checklist>`**: (1) no new topic was added to `PENDING` (the test file's
  diff), a rewritten topic's line is gone from it, and each link added from a
  case study or another topic sits where that text uses the concept, with a
  link-only diff (prose a merge moved into another page is reviewed under (3)
  and (4) instead); (2) before reading the rest,
  read only `The essentials`, then write down the problem, the idea and when to
  use it from that text alone; flag any you couldn't state, or could only
  because you already knew the subject; (3) the Writing Standard's "Catalog
  topics" section holds: the title is in the pattern, each section does the job its table gives it, one
  running example carries through both, the harder one breaks or flips the
  simple one's answer, the rule of thumb follows from the body and holds for
  every example in it, and every figure follows from the running example's
  stated numbers; (4) in rewrite mode, go through the list of cuts and compare
  with the old version yourself: flag a cut only if it makes a claim false,
  would lead a reader to a wrong decision, or breaks what an inbound link
  relies on (such as a defined term); other cuts are intended.
- **Commit**: the topic, its link edits, any page a merge moved prose into, and
  any redirect, `PENDING` removal or updated test or eval, with the log row.

## Batch mode

Several topics can be added or rewritten at once. A drafter's Stage 2 is the
self-check in docs/content-review.md's "Batch mode", with nothing added. Plan
merges, moves and repointed links before drafting so no two drafters change the
same page's prose; one drafter owns each merge. In its own worktree, each drafter makes
its topics' `PENDING` edits and, for a merge or move, its `REDIRECTS` edits (the
new entry, and any old entry that pointed at the old path), since its
self-check fails otherwise. The integration step then makes the batch's
`PENDING` and `REDIRECTS` edits once, rather than copying either file from a
worktree, since every drafter edits its own copy of the same file.

- **Links and anchors on other pages.** No draft links to a `#heading` on a
  batch-mate's page. A drafter whose change breaks a link or anchor on another
  page repoints or drops it in its own worktree, so its self-check passes, and
  reports it. Integration makes that edit again in the final copy of the page
  (the batch-mate's version, if it is a batch-mate's) instead of copying the
  file. If a batch-mate deleted the page, it stays deleted, and the edit goes
  wherever the merge moved that link.
- **Tests and evals that quote old text.** A drafter reports a test that fails
  for this reason and leaves it. Integration updates each once, after all pages
  are in, since search results depend on every page. Stale eval premises show up
  only in its `verify`: the self-check doesn't run `check:eval-premises`.
