# Writing standard

The bar every published topic and case study meets. Every
reviewer of published prose is given this file;
[docs/NON_NEGOTIABLES.md](NON_NEGOTIABLES.md) #4 makes it binding.

Every page is written so a reader with **no background in its subject** can
walk away with real understanding — possibly needing a second pass on denser
subjects, not assumed on the first read. For a catalog topic, that reader is
an engineer meeting the subject for the first time
([Catalog topics](#catalog-topics) says what they already know); a case study
assumes zero background. Concretely:

- Build up from first principles, at a beginner's pace (a catalog topic starts
  from what its reader already knows);
  [Teaching progression](#teaching-progression) below says how.
- Prefer concrete examples (code, a worked scenario) over abstract
  description.
- The `summary` frontmatter field is a one-sentence scannable hook — it's
  the only place terseness comes before teaching. The body is a teaching
  write-up, however short, not a "gotcha" note. (Every page has a word budget;
  the two sections below say how catalog topics and case studies meet this
  standard within it.)
- Prose reads like something a knowledgeable person actually wrote, not
  a generically AI-patterned draft: avoid stock rhetorical crutches
  ("not just X — it's Y," "that's the real/actual X" as a closer),
  bullet lists where every item follows an identical rhythm with no
  variation, filler intensifiers stacked for emphasis ("genuinely,"
  "actually," "real"), a header's point immediately restated
  almost verbatim in the sentence right under it, meta-commentary about
  the explanation itself ("here's the interesting part," "the key
  insight is"), and exhaustive, evenly-weighted lists that read as
  trying to cover every angle rather than a selective, opinionated take.
- A figurative or casual phrase (an analogy, a shorthand term like
  "dopamine detox") is used naturally and trusted to land — not
  over-explained or defended against a literal misreading nobody would
  actually make.
- A System Design case study applies topics to one design; it doesn't
  re-teach a topic's mechanism (that's the topic's job, one link away). Where
  the design uses a topic, it says what that choice buys and costs here, in
  this design's numbers, then links. Its estimates are worked arithmetic that
  follows from its stated requirements, every key decision names the
  alternative it turns down, and it describes a plausible design, not a
  specific company's (see "Named companies" below).
- Every substantive technical claim is independently verified against
  real knowledge of the subject before publishing, not assumed correct
  because it reads confidently.
- **Named companies.** This rule covers every published page. A product may
  be named as a familiar example ("a URL shortener like TinyURL"), for its
  documented public behavior (a "Log in with Google" button uses OpenID
  Connect), or as an example of a category of tool. Never describe how a
  specific company builds its systems or runs its teams internally: that can't
  be verified from outside, and it goes stale without anyone noticing.

## Teaching progression

Pace, not length, loses a beginner: a page that moves faster than its reader
loses them however long it is. These rules set the pace for every topic and
case study. Breaking one is a real finding (Medium), not polish. Published
pages meet them when they are next rewritten, and `content-audit` reports the
ones that don't yet.

- **Four stages, in order.** (1) The reader's situation: a concrete scenario,
  with a number where the subject has one, and the question the page answers
  in one plain sentence. (2) The route, in a case study: before the first `##`
  heading, one sentence naming what the page covers, in order ("the obvious formula, why it
  breaks when you add a server, and the ring that fixes it"). Naming the
  content this way isn't the meta-commentary banned above, which is talk about
  what is interesting or important. (3) The core idea, built one step at a
  time. Where a reader would first suggest something simpler, start there and
  show it fail on the running example. (4) Only then the complications,
  costs, variations and product specifics.
- **Describe, then name.** A new term is any word the page's reader couldn't
  define. A term the page teaches is shown before it is named ("bend
  the range into a circle… give this ring 100 positions"), and gets a plain
  sentence of its own plus an example. A bullet that teaches a term follows the
  same order, so its bold lead can't be the undefined term. In a catalog topic
  the example may come in a later section, and two opposing options may be
  described and named in one sentence, description first. A term the page
  only uses gets a short gloss where it first appears, as in "entropy
  (randomness)", at most one gloss per sentence, and a link to the page that
  teaches it. At most two new terms per paragraph, and none before its definition or gloss.
- **One job per paragraph**: set up a problem, explain one step, or work one
  example. A paragraph over five sentences is almost always doing two.
- **End each stage on the next problem**, so the reader knows why the next
  section exists ("It works, until the number of servers changes."; "That
  gets codes minted. Serving them fast is the harder part."). Vary the
  wording: these are examples, not a formula. A new heading alone is not a
  transition.
- **Show the arithmetic.** Every derived figure shows its steps from the
  running example's numbers, one operation at a time (a code block is fine),
  ending in the result the prose uses. Never a bare result the reader can't
  check, such as "true for 1 hash value in 5". A chosen input ("give the ring
  100 positions") needs no working.
- **Give every number in a sum its unit**, so the units work out to the
  result's and nothing is left to guess. Write a conversion with both its units:
  "2 days × 24 hours a day × 60 minutes an hour = 2,880 minutes", never
  "2 days × 24 × 60"; "10,000,000 a day ÷ 86,400 seconds a day ≈ 116 a second",
  never "10,000,000 ÷ 86,400". "Unit" means time, data, money or a rate. A
  plain multiplier ("× 10 at peak") has none, and neither does a count of things:
  "50 posts × 10 KB = 500 KB" is complete. Restating a result in a bigger unit
  ("1,080 s = 18 min") needs no step.
  The number after each `=` or `≈` is that step's result: write "7 ÷ 3 ≈ 2.33",
  not "(3 + 4) ÷ 3 = 7 ÷ 3 ≈ 2.33".
- **Restate the model after the hardest step**, in one line, so a reader who
  struggled has the gist before going on ("So the ring keeps moves small, and
  virtual nodes keep shares even.").

In a catalog topic, the four fixed headings are the route, so stage 2 needs no
sentence. `The essentials` holds stage 1, where the concrete problem stands in
for the question, and the core of stage 3: the idea, then its name. Its rule
of thumb is the one-line restatement. `A simple example` finishes stage 3 by
showing the idea work. `A harder example` and `Watch out for` are stage 4, and
the harder example opens with what changed, which is the hand-off from the
simple one.

In a case study, the template ([docs/case-studies.md](case-studies.md)) fixes
the section order. Its intro holds stages 1 and 2. `Start simple` is stage
3's simple version: the design a reader would suggest first, shown breaking on
this design's numbers. The architecture comes before Key numbers, so each
figure sizes a part the reader has already met, and its derivation writes out
its steps (`40 million a day ÷ 86,400 seconds a day ≈ 460 a second`). Each decision is a
stage-3 build too: the simpler option, where it breaks in this design's
numbers, then the choice and its cost, with the rule of thumb as the one-line
restatement.

## Catalog topics

A topic under `src/content/` teaches one idea, as briefly as it can while still
giving the essentials, a simple and a harder example, and what to watch out
for. It is also where case studies send a reader for more.

- **The reader** is an engineer meeting the topic for the first time, or coming
  back to it after a while. Assume general working knowledge, such as databases,
  transactions, HTTP, threads, hash functions and basic SQL. Explain the topic's own terms, and
  any specialised term it borrows. A `focus-and-attention` topic assumes no
  subject knowledge.
- **Four sections.** The body is exactly these `##` headings, in this order,
  with nothing before the first:

| Section            | Holds                                                                                                                                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `The essentials`   | The problem in a concrete situation, the idea, its name and when to use it, in about 200 words or fewer. Its last paragraph opens with bold `**Rule of thumb.**` and gives the rule to carry away. |
| `A simple example` | The idea working, with real numbers or code.                                                                                                                                                       |
| `A harder example` | The same scenario where the simple answer breaks or, for "X vs. Y", where the choice flips.                                                                                                        |
| `Watch out for`    | One list of 2–4 real mistakes, each with its consequence or fix.                                                                                                                                   |

- **The first-section test.** Read only `The essentials`, then say what the
  problem is, what the idea is and when to use it. If the reader above couldn't
  do that from those words alone, the topic fails (a Medium finding). The two
  summaries below show the difference.
- **At most 600 words of prose; aim for 350–500.** Stop when the four sections
  are covered: the cap isn't a target, and a merged topic gets no extra. Words
  count as in the section below (tables count; code blocks and frontmatter
  don't). In code, `src/lib/reading-time.ts` owns the number as
  `CATALOG_WORD_BUDGET`, which `src/content/topic-structure.test.ts` imports.
- **What to cut.** Keep a "why" when missing it would lead the reader to a wrong
  decision. Otherwise cut it.
- **The lecturer voice and one running example**, as the section below
  describes them: talk to the reader, and carry one scenario from
  `The essentials` through both examples.
- **One title pattern.** A plain noun phrase ("Consistent Hashing") or
  "X vs. Y" ("Latency vs. Throughput"). Join with "and", never "&". No
  "What is…", "What are…" or "What's…" opener, and no subtitle of any kind
  (colon, dash, `--` or parenthetical). The one exception is a trailing
  all-caps acronym gloss in parentheses ("Cross-Site Scripting (XSS)"), which
  is allowed and isn't a subtitle.

This summary fails the first-section test, because it only works for a reader
who already knows the terms:

> Optimistic locking uses version checks to detect write conflicts at commit time, while pessimistic locking acquires exclusive row locks up front.

This one passes. It goes problem, then idea, then name:

> Two buyers click "Buy" on the last ticket at the same moment. Both requests read a stock of 1, both write 0, and you've sold one ticket twice. That's a **race condition**: each request is correct alone, but the result depends on how their steps interleave.
>
> The fix is to leave no gap between the check and the write. If both fit in one SQL statement, let the database do it. If they don't, either lock the row before reading it (**pessimistic locking**) or write only if the row hasn't changed since you read it (**optimistic locking**).
>
> **Rule of thumb.** Try one guarded statement first. Otherwise, use a version check when conflicts are rare and a row lock when they're common.

[docs/content.md](content.md) says which of these rules
`topic-structure.test.ts` enforces.

## Case studies

These pages prepare a reader to talk through a design in an interview. A
reader who zones out halfway learns nothing, so they trade completeness for a
page someone finishes and remembers. Where a rule above
pulls the other way, this section decides for these pages; catalog topics,
written for an engineer, teach more depth, and they are where these pages send a reader for more.

- **About ten minutes.** At most 2,300 words of prose, about ten minutes at
  230 words a minute; aim for roughly 1,700–2,000, not the cap. Tables count;
  code blocks, diagrams and frontmatter don't. The cap and the reading speed live in `src/lib/reading-time.ts` as `WORD_BUDGET` (ten minutes' worth) and `WORDS_PER_MINUTE`, and this section quotes them;
  `case-study-structure.test.ts` imports `WORD_BUDGET`.
- **Enough to reason, not everything.** An interview never covers every
  scenario, and a reader will be asked things no page mentions. Teach the few
  decisions that shape the answer and the reasoning behind each, well enough
  that the reader can make an educated guess at a question the page never
  asked. Leave out an exception or edge case that doesn't change a decision.
- **Why not the obvious alternative?** Interviewers push on this, so every
  decision starts from the alternative a reader would suggest and shows where
  it breaks in this design's numbers before making its choice. One
  alternative, not a survey of all of them.
- **The rule behind it.** A decision ends with the general rule it
  illustrates ("read-heavy and fine with slightly stale data: cache in
  front"), since the rule is what transfers to the next question.
- **A good lecturer's voice.** Talk to the reader as "you", the way someone
  who loves the subject thinks out loud in front of a class. Ask the question
  the reader is about to ask, then answer it. Carry one running example
  through the page instead of starting a new one per section, and let each
  section hand off to the next, as "Teaching progression" says. The energy comes
  from pace and concrete examples, never from exclamation marks, hype words or
  the stock phrases banned above.
- **Zero background, briefly.** Define a term in a short phrase at first use
  and link the catalog topic for the rest, rather than teaching it here.
