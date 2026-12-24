import { beforeAll, describe, expect, it } from 'vitest';
import type { Heading, Nodes, Paragraph, Root, RootContent } from 'mdast';
import { TOPICS, loadAllTopicBodies, parseTopicMeta } from '@/lib/content';
import { parseFrontmatter } from '@/lib/frontmatter';
import { markdownParser, proseWordCount } from '@/lib/markdown.mjs';
import { CATALOG_WORD_BUDGET } from '@/lib/reading-time';
import contentReviewFixtures, {
  BASE_HEADING,
  extractEvalFixtures,
  scenariosText,
  type TopicDraft,
} from '@/test/eval-fixtures';
import { wordBudgetProblems } from '@/test/structure';

/**
 * Content-structure test for the catalog topics under src/content/; the rules
 * are the Writing Standard's "Catalog topics" section
 * (docs/specs/compact-catalog-format.md, design 2 and criteria 2 to 6):
 *
 * - `proseWordCount(body)` is at most `CATALOG_WORD_BUDGET`;
 * - the title doesn't start "What is" (or "What are", "What's"), has no
 *   subtitle of any kind (colon, dash or parenthetical; a trailing all-caps
 *   acronym gloss such as "(XSS)" is not a subtitle) and uses "and", never
 *   "&";
 * - the H1 and H2 headings anywhere in the body, nested ones included, are
 *   exactly the four in `HEADINGS`, as top-level H2s, in that order, and
 *   nothing comes before the first;
 * - exactly one paragraph opens with bold `Rule of thumb.`, and it is the
 *   last block of `## The essentials`;
 * - each of the four sections holds at least `SECTION_MIN_WORDS` prose words
 *   (`proseWordCount` over its nodes, so code blocks don't count; inline code
 *   does);
 * - `## Watch out for` holds exactly one top-level list, of 2 to 4 items, and
 *   it is the section's last block (a sentence may introduce it).
 *
 * A topic in `PENDING` isn't converted yet and is held to less, unless it
 * already uses one of the four headings, in any case and at any level; see
 * there.
 */

const ESSENTIALS = 'The essentials';
const WATCH = 'Watch out for';
const HEADINGS = [ESSENTIALS, 'A simple example', 'A harder example', WATCH];
const RULE = 'Rule of thumb.';
const SECTION_MIN_WORDS = 25;
const WATCH_MIN_ITEMS = 2;
const WATCH_MAX_ITEMS = 4;

/** The word budget of a topic still in `PENDING`: what every topic was held to
 * before the compact format. Its own number, not `CATALOG_WORD_BUDGET`, and
 * deleted with the list. */
const PENDING_WORD_BUDGET = 1000;

/**
 * The topics (`section/slug`) not yet rewritten to the compact format. Each is
 * still held to the title rules, one rule-of-thumb paragraph and
 * `PENDING_WORD_BUDGET`. One with a heading that matches any of the four
 * `HEADINGS`, in any case and at any level, is a rewrite, so it gets the full
 * checks although it's listed: a mistake in it can't hide behind the list.
 * Rewriting a topic removes its line: the test fails on an entry that already
 * passes the full checks or names no topic, so the list only shrinks. Never add
 * a new topic to it.
 */
const PENDING: ReadonlySet<string> = new Set([
  'ai-and-ml/context-window',
  'ai-and-ml/hybrid-search-and-reranking',
  'ai-and-ml/kv-cache',
  'ai-and-ml/lora-and-qlora',
  'ai-and-ml/prompt-engineering',
  'ai-and-ml/prompt-injection',
  'ai-and-ml/rag-evaluation',
  'ai-and-ml/tokenization',
  'ai-and-ml/tool-use-function-calling',
  'ai-and-ml/vector-search',
  'ai-and-ml/what-are-ai-agents',
  'ai-and-ml/what-are-evals',
  'ai-and-ml/what-is-mcp',
  'ai-and-ml/what-is-mlops',
  'ai-and-ml/what-is-rag',
  'ai-and-ml/when-to-finetune',
  'coding-agents/context-is-a-budget',
  'coding-agents/documentation-vs-skill-vs-hook',
  'coding-agents/keeping-ai-native-docs-from-going-stale',
  'coding-agents/triaging-ai-code-review',
  'computing-fundamentals/big-o-notation',
  'computing-fundamentals/compilers-interpreters-and-jit',
  'computing-fundamentals/cpu-caches',
  'computing-fundamentals/data-representation',
  'computing-fundamentals/encoding-hashing-and-encryption',
  'computing-fundamentals/http-and-https',
  'computing-fundamentals/ip-tcp-udp-and-dns',
  'computing-fundamentals/load-balancers-and-cdns',
  'computing-fundamentals/processes-threads-and-async',
  'computing-fundamentals/rest-vs-grpc-vs-graphql',
  'computing-fundamentals/stack-heap-and-garbage-collection',
  'computing-fundamentals/time-clocks-and-time-zones',
  'computing-fundamentals/virtual-memory',
  'engineering-practices/git-rebase-vs-merge',
  'engineering-practices/numbers-every-engineer-should-know',
  'engineering-practices/plan-before-you-build',
  'engineering-practices/software-design-principles',
  'engineering-practices/technical-debt-vs-time-to-market',
  'engineering-practices/testing-pyramid',
  'focus-and-attention/procrastination',
  'focus-and-attention/why-you-cant-focus-anymore',
  'security/csrf',
  'security/jwt',
  'security/oauth-oidc',
  'security/same-origin-policy-and-cors',
  'security/sql-injection',
  'security/xss',
  'systems-and-infrastructure/backpressure',
  'systems-and-infrastructure/batching-and-asynchronous-writes',
  'systems-and-infrastructure/cache-invalidation',
  'systems-and-infrastructure/caching',
  'systems-and-infrastructure/cap-theorem',
  'systems-and-infrastructure/circuit-breaker',
  'systems-and-infrastructure/consistent-hashing',
  'systems-and-infrastructure/cqrs',
  'systems-and-infrastructure/database-connection-pooling',
  'systems-and-infrastructure/database-indexing',
  'systems-and-infrastructure/distributed-locks',
  'systems-and-infrastructure/exponential-backoff',
  'systems-and-infrastructure/forward-vs-reverse-proxy',
  'systems-and-infrastructure/idempotency',
  'systems-and-infrastructure/latency-vs-throughput',
  'systems-and-infrastructure/message-queues',
  'systems-and-infrastructure/monolith-vs-microservices',
  'systems-and-infrastructure/n-plus-one-queries',
  'systems-and-infrastructure/observability',
  'systems-and-infrastructure/optimistic-vs-pessimistic-locking',
  'systems-and-infrastructure/outbox-pattern',
  'systems-and-infrastructure/partitioning-vs-sharding',
  'systems-and-infrastructure/race-conditions',
  'systems-and-infrastructure/rate-limiting',
  'systems-and-infrastructure/read-replicas',
  'systems-and-infrastructure/saga-pattern',
  'systems-and-infrastructure/scaling-reads-vs-scaling-writes',
  'systems-and-infrastructure/self-healing-systems',
  'systems-and-infrastructure/sql-vs-nosql',
  'systems-and-infrastructure/thundering-herd-problem',
  'systems-and-infrastructure/websockets-vs-sse-vs-long-polling',
  'systems-and-infrastructure/worker-pools',
  'systems-and-infrastructure/workflow-engines',
]);

interface TopicSource {
  title: string;
  body: string;
}

const parser = markdownParser();

// textOf and sectionNodes used to come from src/lib/markdown.mjs; that module
// drops them (docs/specs/remove-dsa-tab.md, criterion 7), so this test keeps
// its own.

/** The text of a markdown node and everything under it, joined with nothing
 * added: a text or code node's value, or its children's text. */
function textOf(node: Nodes): string {
  if ('value' in node) return node.value;
  return 'children' in node ? node.children.map((c) => textOf(c)).join('') : '';
}

/** The top-level nodes of `tree` under its `## heading` (matched by the
 * heading's trimmed text), up to the next `#` or `##` heading; a deeper
 * heading inside stays part of the section. [] when there's no such section. */
function sectionNodes(tree: Root, heading: string): RootContent[] {
  const nodes: RootContent[] = [];
  let inSection = false;
  for (const node of tree.children) {
    if (node.type === 'heading' && node.depth <= 2) {
      inSection = node.depth === 2 && textOf(node).trim() === heading;
    } else if (inSection) {
      nodes.push(node);
    }
  }
  return nodes;
}

/** Every paragraph in the tree (nested ones included) that opens with bold
 * `Rule of thumb.`. */
function ruleParagraphs(node: Nodes): Paragraph[] {
  if (node.type === 'paragraph') {
    const first = node.children[0];
    return first?.type === 'strong' && textOf(first).trim() === RULE ? [node] : [];
  }
  return 'children' in node ? node.children.flatMap((c) => ruleParagraphs(c)) : [];
}

/** A trailing all-caps acronym gloss, "(XSS)" or "(APIs)": standard naming,
 * not a subtitle. */
const ACRONYM_GLOSS = /\s\([A-Z]{2,6}s?\)$/;

function titleProblems(title: string): string[] {
  const problems: string[] = [];
  if (/^what(\s+(is|are)\b|['’]s\b)/i.test(title))
    problems.push(`title "${title}" starts "What is"`);
  if (title.includes(':')) problems.push(`title "${title}" has a colon subtitle`);
  if (/[—–]|\s-\s|--/.test(title)) problems.push(`title "${title}" has a dash subtitle`);
  if (/\(.*\)/.test(title.replace(ACRONYM_GLOSS, ''))) {
    problems.push(`title "${title}" has a parenthetical subtitle`);
  }
  if (title.includes('&')) problems.push(`title "${title}" uses "&", not "and"`);
  return problems;
}

/** Every heading in the tree, nested ones (in a blockquote or list item)
 * included, in document order. */
function allHeadings(node: Nodes): Heading[] {
  if (node.type === 'heading') return [node];
  return 'children' in node ? node.children.flatMap((c) => allHeadings(c)) : [];
}

/** The H1s and H2s among `allHeadings`. */
const topHeadings = (node: Nodes) => allHeadings(node).filter(({ depth }) => depth <= 2);

/** Whether `node` is the H2 titled `heading`. */
const isH2 = (node: Nodes, heading: string) =>
  node.type === 'heading' && node.depth === 2 && textOf(node).trim() === heading;

/** How many top-level `## heading`s `root` has. */
const countOf = (root: Root, heading: string) =>
  root.children.filter((node) => isH2(node, heading)).length;

/** At most one problem, listing everything wrong with the body's H1s and H2s:
 * any that isn't a top-level `##` from `HEADINGS`, and any of the four that is
 * missing or repeated; or, when they're the right four, their order. A renamed
 * heading is one problem ("missing …; unexpected …"), not two. */
function headingProblems(root: Root): string[] {
  const wrong = [
    ...HEADINGS.flatMap((heading) => {
      const count = countOf(root, heading);
      if (count === 1) return [];
      return [count === 0 ? `missing "## ${heading}"` : `${count} "## ${heading}"`];
    }),
    ...topHeadings(root).flatMap((node) => {
      const nested = !root.children.includes(node);
      if (!nested && HEADINGS.some((heading) => isH2(node, heading))) return [];
      const label = `"${'#'.repeat(node.depth)} ${textOf(node).trim()}"`;
      return [`unexpected ${nested ? 'nested ' : ''}${label}`];
    }),
  ];
  if (wrong.length > 0)
    return [`headings are not the four sections: ${wrong.join('; ')}`];
  const order = topHeadings(root).map((node) => textOf(node).trim());
  return order.every((heading, i) => heading === HEADINGS[i])
    ? []
    : [`sections out of order: ${order.join(', ')}`];
}

/** A block before the first heading. */
function openingProblems(root: Root): string[] {
  const first = root.children[0];
  if (!first || (first.type === 'heading' && first.depth <= 2)) return [];
  return [`the body starts with a ${first.type}, not with "## ${ESSENTIALS}"`];
}

/** Whether the body has exactly one paragraph opening with bold `RULE`. */
function ruleCountProblems(root: Root): string[] {
  const count = ruleParagraphs(root).length;
  if (count === 0) return [`no paragraph opening with bold "${RULE}"`];
  return count === 1
    ? []
    : [`${count} paragraphs open with bold "${RULE}", need exactly 1`];
}

/** `ruleCountProblems`, plus where the one paragraph sits. A body with no
 * single `## The essentials` is left to `headingProblems`. */
function ruleProblems(root: Root): string[] {
  const problems = ruleCountProblems(root);
  if (problems.length > 0 || countOf(root, ESSENTIALS) !== 1) return problems;
  return sectionNodes(root, ESSENTIALS).at(-1) === ruleParagraphs(root)[0]
    ? []
    : [`the "${RULE}" paragraph is not the last block of "## ${ESSENTIALS}"`];
}

/** The prose words in `nodes` (top-level nodes of `body`'s tree), counted
 * by `proseWordCount` over their source. */
function proseWordsIn(body: string, nodes: RootContent[]): number {
  if (nodes.length === 0) return 0;
  const start = nodes[0].position!.start.offset!;
  const end = nodes[nodes.length - 1].position!.end.offset!;
  return proseWordCount(body.slice(start, end));
}

/** Each section with too few prose words. One that's missing or repeated is
 * left to `headingProblems`. */
function sectionLengthProblems(body: string, root: Root): string[] {
  return HEADINGS.filter((heading) => countOf(root, heading) === 1).flatMap((heading) => {
    const words = proseWordsIn(body, sectionNodes(root, heading));
    return words >= SECTION_MIN_WORDS
      ? []
      : [`"## ${heading}" holds ${words} prose words, need ${SECTION_MIN_WORDS}+`];
  });
}

/** Whether `## Watch out for` holds one top-level list of 2 to 4 items, with
 * nothing after it. A block after it that holds a rule of thumb is left to
 * `ruleProblems`, which already reports it. */
function watchProblems(root: Root): string[] {
  if (countOf(root, WATCH) !== 1) return [];
  const nodes = sectionNodes(root, WATCH);
  const lists = nodes.filter((node) => node.type === 'list');
  if (lists.length !== 1) {
    return [`"## ${WATCH}" holds ${lists.length} top-level lists, need exactly 1`];
  }
  const items = lists[0].children.length;
  const after = nodes
    .slice(nodes.indexOf(lists[0]) + 1)
    .find((node) => ruleParagraphs(node).length === 0);
  return [
    ...(items >= WATCH_MIN_ITEMS && items <= WATCH_MAX_ITEMS
      ? []
      : [
          `the "## ${WATCH}" list has ${items} item(s), need ${WATCH_MIN_ITEMS} to ${WATCH_MAX_ITEMS}`,
        ]),
    ...(after
      ? [`"## ${WATCH}" has a ${after.type} after its list, which must be its last block`]
      : []),
  ];
}

/** Every catalog-standard problem with one topic; [] when it's on the
 * standard. */
function structureProblems({ title, body }: TopicSource): string[] {
  const root = parser.parse(body);
  return [
    ...wordBudgetProblems(body, CATALOG_WORD_BUDGET, 'catalog'),
    ...titleProblems(title),
    ...headingProblems(root),
    ...openingProblems(root),
    ...ruleProblems(root),
    ...sectionLengthProblems(body, root),
    ...watchProblems(root),
  ];
}

/** Why a topic in `PENDING` got the full checks: the first problem listed for
 * a rewritten topic that fails any of them. */
const REWRITTEN_WHILE_PENDING =
  'a rewritten topic still in PENDING: it uses the four-section headings, so the full checks apply (fix the problems below, then remove it from PENDING)';

/** Whether any heading in the body, at any depth and nested or not, matches one
 * of the four `HEADINGS` in any case: the topic has been rewritten, at least in
 * part, even if its headings are wrong. */
const isRewritten = (body: string) =>
  allHeadings(parser.parse(body)).some((node) => {
    const text = textOf(node).trim().toLowerCase();
    return HEADINGS.some((heading) => heading.toLowerCase() === text);
  });

/** Every problem with a topic in `PENDING`: the full checks once it's
 * rewritten, else the ones an old-format topic still has to pass. */
function pendingTopicProblems(topic: TopicSource): string[] {
  const { title, body } = topic;
  const problems = structureProblems(topic);
  if (problems.length === 0) {
    return ['passes the full checks, so remove it from PENDING'];
  }
  if (isRewritten(body)) return [REWRITTEN_WHILE_PENDING, ...problems];
  return [
    ...wordBudgetProblems(body, PENDING_WORD_BUDGET, 'pending-topic'),
    ...titleProblems(title),
    ...ruleCountProblems(parser.parse(body)),
  ];
}

/** Every problem with `topics` (keyed `section/slug`) and with the `pending`
 * list itself, keyed by topic; only the keys with a problem appear. */
function catalogProblems(
  topics: ReadonlyMap<string, TopicSource>,
  pending: ReadonlySet<string>,
): Record<string, string[]> {
  const missing = [...pending]
    .filter((key) => !topics.has(key))
    .map((key) => [key, ['in PENDING, but there is no such topic']] as const);
  const checked = [...topics].map(
    ([key, topic]) =>
      [
        key,
        pending.has(key) ? pendingTopicProblems(topic) : structureProblems(topic),
      ] as const,
  );
  return Object.fromEntries(
    [...missing, ...checked].filter(([, problems]) => problems.length > 0),
  );
}

// ---------------------------------------------------------------------------
// Criteria 2 to 5: the checks, against passing fixtures and planted failures.
// ---------------------------------------------------------------------------

/** `count` filler words. */
const filler = (count: number) => Array.from({ length: count }, () => 'word').join(' ');

const RULE_PARAGRAPH = '**Rule of thumb.** Cache what is read often and changes rarely.';
const ESSENTIALS_PROSE = [
  'A product page runs the same slow query for every visitor.',
  'Keep a copy of the answer close to the code that reads it, and most visits skip the query.',
].join(' ');
const SIMPLE_PROSE = [
  'A read checks the cache first and falls back to the database on a miss.',
  'At a 90% hit rate, only one read in ten still reaches the database.',
].join(' ');
const HARDER_PROSE = [
  'A nightly report reads every row once and pushes the popular rows out.',
  'Every visitor then misses until the cache fills again, so let the report skip the cache.',
].join(' ');
const WATCH_ITEMS = [
  '- Stale copies. The cache does not know that a price changed, so expire entries.',
  '- Empty caches. After a restart every read misses at once.',
  "- Private data. Never put one customer's basket in a cache that others share.",
];
const WATCH_LIST = WATCH_ITEMS.join('\n');
const CODE = '```ts\nconst value = cache.get(key) ?? db.get(key);\n```';

/** A topic on the standard. */
const GOOD: TopicSource = {
  title: 'Caching',
  body: [
    '## The essentials',
    ESSENTIALS_PROSE,
    RULE_PARAGRAPH,
    '## A simple example',
    CODE,
    SIMPLE_PROSE,
    '## A harder example',
    HARDER_PROSE,
    '## Watch out for',
    WATCH_LIST,
  ].join('\n\n'),
};

/** `topic` with `from` (which must occur in its body exactly once) replaced
 * by `to`. */
function planted(topic: TopicSource, from: string, to: string): TopicSource {
  expect(topic.body.split(from)).toHaveLength(2);
  return { ...topic, body: topic.body.replace(from, () => to) };
}

/** `topic` with filler words added after `prose` until it has `words`. */
function withWords(topic: TopicSource, prose: string, words: number): TopicSource {
  const missing = words - proseWordCount(topic.body);
  expect(missing).toBeGreaterThan(0);
  const padded = planted(topic, prose, `${prose} ${filler(missing)}`);
  expect(proseWordCount(padded.body)).toBe(words);
  return padded;
}

describe('the topic-structure check itself (compact-catalog-format criteria 2, 3 and 4)', () => {
  it('passes the GOOD fixture on every rule', () => {
    expect(structureProblems(GOOD)).toEqual([]);
  });

  it('passes a body of exactly 600 words', () => {
    expect(structureProblems(withWords(GOOD, SIMPLE_PROSE, 600))).toEqual([]);
  });

  it('fails a body of 601 words, naming the count', () => {
    expect(structureProblems(withWords(GOOD, SIMPLE_PROSE, 601))).toEqual([
      expect.stringContaining('601 words'),
    ]);
  });

  it.each([
    ['a title starting "What is"', 'What is Caching?', 'starts "What is"'],
    ['a title starting "What are"', 'What are Caches?', 'starts "What is"'],
    [
      'a title with a colon subtitle',
      'Caching: Placement and Eviction',
      'colon subtitle',
    ],
    ['a title with "&"', 'Caching & Eviction', 'uses "&"'],
    ['a title starting "What\'s"', "What's RAG", 'starts "What is"'],
    [
      'a title with an em-dash subtitle',
      'Caching — Placement and Eviction',
      'dash subtitle',
    ],
    ['a title with an en-dash subtitle', 'Caching – Placement', 'dash subtitle'],
    ['a title with a spaced-hyphen subtitle', 'Caching - Placement', 'dash subtitle'],
    ['a title with a double-hyphen subtitle', 'Caching -- Placement', 'dash subtitle'],
    [
      'a title with a parenthetical subtitle',
      'Caching (And Why It Matters)',
      'parenthetical subtitle',
    ],
    [
      'a title with a lowercase parenthetical',
      'Caching (beta)',
      'parenthetical subtitle',
    ],
  ])('fails %s', (_, title, problem) => {
    expect(structureProblems({ ...GOOD, title })).toEqual([
      expect.stringContaining(problem),
    ]);
  });

  it.each([
    'Latency vs. Throughput',
    'Caching and Eviction',
    'Optimistic vs. Pessimistic Locking',
    'Read-Through Caching',
    'Write-Ahead Log',
    'Whatever Works',
    'Cross-Site Scripting (XSS)',
    'JSON Web Tokens (JWT)',
    'Cross-Site Request Forgery (CSRF)',
    'Rate Limiting Public (APIs)',
  ])('passes the title "%s"', (title) => {
    expect(structureProblems({ ...GOOD, title })).toEqual([]);
  });

  describe('the four headings', () => {
    const NOT_THE_FOUR = 'headings are not the four sections: ';

    it.each([
      [
        'a missing section',
        `## A harder example\n\n${HARDER_PROSE}\n\n`,
        '',
        'missing "## A harder example"',
      ],
      [
        'a renamed section',
        '## A harder example',
        '## When it goes wrong',
        'missing "## A harder example"; unexpected "## When it goes wrong"',
      ],
      [
        'a heading in another case',
        '## The essentials',
        '## The Essentials',
        'missing "## The essentials"; unexpected "## The Essentials"',
      ],
      [
        'a duplicated section',
        '## Watch out for',
        `## A harder example\n\n${HARDER_PROSE}\n\n## Watch out for`,
        '2 "## A harder example"',
      ],
      [
        'an extra section in the middle',
        '## A harder example',
        '## How it works\n\nMore.\n\n## A harder example',
        'unexpected "## How it works"',
      ],
      [
        'an extra section at the end',
        WATCH_LIST,
        `${WATCH_LIST}\n\n## Further reading\n\nMore.`,
        'unexpected "## Further reading"',
      ],
      [
        'a section heading written as an H1',
        '## A harder example',
        '# A harder example',
        'missing "## A harder example"; unexpected "# A harder example"',
      ],
      [
        'an extra H1',
        WATCH_LIST,
        `${WATCH_LIST}\n\n# Further reading\n\nMore.`,
        'unexpected "# Further reading"',
      ],
      [
        'an H2 nested in a blockquote',
        SIMPLE_PROSE,
        `${SIMPLE_PROSE}\n\n> ## Further reading\n>\n> More.`,
        'unexpected nested "## Further reading"',
      ],
      [
        'an H2 nested in a list item',
        SIMPLE_PROSE,
        `${SIMPLE_PROSE}\n\n- ## Further reading\n\n  More.`,
        'unexpected nested "## Further reading"',
      ],
      [
        'an H1 nested in a blockquote',
        SIMPLE_PROSE,
        `${SIMPLE_PROSE}\n\n> # Further reading`,
        'unexpected nested "# Further reading"',
      ],
      [
        'an H1 nested in a list item',
        SIMPLE_PROSE,
        `${SIMPLE_PROSE}\n\n- # Further reading`,
        'unexpected nested "# Further reading"',
      ],
      [
        'a nested heading that repeats one of the four',
        SIMPLE_PROSE,
        `${SIMPLE_PROSE}\n\n> ## A harder example`,
        'unexpected nested "## A harder example"',
      ],
    ])('fails %s', (_, from, to, problem) => {
      expect(structureProblems(planted(GOOD, from, to))).toEqual([
        `${NOT_THE_FOUR}${problem}`,
      ]);
    });

    it('fails reordered sections, naming the order found', () => {
      const simple = `## A simple example\n\n${CODE}\n\n${SIMPLE_PROSE}`;
      const harder = `## A harder example\n\n${HARDER_PROSE}`;
      const topic = planted(GOOD, `${simple}\n\n${harder}`, `${harder}\n\n${simple}`);
      expect(structureProblems(topic)).toEqual([
        'sections out of order: The essentials, A harder example, A simple example, Watch out for',
      ]);
    });

    it('does not read a heading inside a code block as a heading', () => {
      const topic = planted(GOOD, CODE, '```md\n## Further reading\n```');
      expect(structureProblems(topic)).toEqual([]);
    });

    it.each([
      ['inside a section', `${SIMPLE_PROSE}\n\n### On a miss\n\nMore.`],
      ['nested in a blockquote', `${SIMPLE_PROSE}\n\n> ### On a miss\n>\n> More.`],
    ])('passes an H3 %s', (_, to) => {
      expect(structureProblems(planted(GOOD, SIMPLE_PROSE, to))).toEqual([]);
    });

    it.each([
      ['a paragraph', 'This page covers caching.', 'paragraph'],
      ['a list', '- Caching\n- Eviction', 'list'],
      ['a code block', CODE, 'code'],
      ['an H3', '### Before you start', 'heading'],
    ])('fails %s before the first heading', (_, intro, type) => {
      expect(structureProblems({ ...GOOD, body: `${intro}\n\n${GOOD.body}` })).toEqual([
        `the body starts with a ${type}, not with "## The essentials"`,
      ]);
    });
  });

  describe('the rule of thumb', () => {
    const NOT_LAST =
      'the "Rule of thumb." paragraph is not the last block of "## The essentials"';

    it.each([
      [
        'a missing one',
        RULE_PARAGRAPH,
        'Cache what is read often and changes rarely.',
        'no paragraph opening with bold "Rule of thumb."',
      ],
      [
        'one that is not bold',
        RULE_PARAGRAPH,
        'Rule of thumb. Cache what is read often and changes rarely.',
        'no paragraph opening with bold "Rule of thumb."',
      ],
      [
        'a second one in another section',
        HARDER_PROSE,
        `${HARDER_PROSE}\n\n**Rule of thumb.** Let scans skip the cache.`,
        '2 paragraphs open with bold "Rule of thumb.", need exactly 1',
      ],
      [
        'a second one in the same section',
        RULE_PARAGRAPH,
        `${RULE_PARAGRAPH}\n\n${RULE_PARAGRAPH}`,
        '2 paragraphs open with bold "Rule of thumb.", need exactly 1',
      ],
      [
        'one followed by another block',
        RULE_PARAGRAPH,
        `${RULE_PARAGRAPH}\n\nOne more thought.`,
        NOT_LAST,
      ],
      ['one nested in a blockquote', RULE_PARAGRAPH, `> ${RULE_PARAGRAPH}`, NOT_LAST],
    ])('fails %s', (_, from, to, problem) => {
      expect(structureProblems(planted(GOOD, from, to))).toEqual([problem]);
    });

    it('fails one that closes another section', () => {
      const ruleless = planted(GOOD, `\n\n${RULE_PARAGRAPH}`, '');
      const moved = planted(ruleless, WATCH_LIST, `${WATCH_LIST}\n\n${RULE_PARAGRAPH}`);
      expect(structureProblems(moved)).toEqual([NOT_LAST]);
    });
  });

  describe('the section length', () => {
    /** GOOD with the prose of `heading` replaced by `words` words, and how it
     * does that: The essentials keeps its rule, and
     * Watch out for stays a list of two items. */
    const holding: [string, (words: number) => TopicSource][] = [
      [
        'The essentials',
        (words) =>
          planted(GOOD, ESSENTIALS_PROSE, filler(words - proseWordCount(RULE_PARAGRAPH))),
      ],
      ['A simple example', (words) => planted(GOOD, SIMPLE_PROSE, filler(words))],
      ['A harder example', (words) => planted(GOOD, HARDER_PROSE, filler(words))],
      [
        'Watch out for',
        (words) => planted(GOOD, WATCH_LIST, `- ${filler(10)}\n- ${filler(words - 10)}`),
      ],
    ];

    it.each(holding)('passes "## %s" with exactly 25 prose words', (_, topic) => {
      expect(structureProblems(topic(25))).toEqual([]);
    });

    it.each(holding)('fails "## %s" with 24 prose words', (heading, topic) => {
      expect(structureProblems(topic(24))).toEqual([
        `"## ${heading}" holds 24 prose words, need 25+`,
      ]);
    });

    it('does not count a code block', () => {
      const code = `\`\`\`ts\n${filler(40)}\n\`\`\``;
      const topic = planted(GOOD, HARDER_PROSE, `${filler(10)}\n\n${code}`);
      expect(structureProblems(topic)).toEqual([
        '"## A harder example" holds 10 prose words, need 25+',
      ]);
    });

    it('counts prose under an H3 inside the section', () => {
      const prose = `${filler(13)}\n\n### On a miss\n\n${filler(9)}`;
      expect(structureProblems(planted(GOOD, HARDER_PROSE, prose))).toEqual([]);
    });
  });

  describe('the "Watch out for" list', () => {
    const items = (count: number) =>
      Array.from({ length: count }, () => `- ${filler(13)}`).join('\n');

    it.each([2, 4])('passes %i items', (count) => {
      expect(structureProblems(planted(GOOD, WATCH_LIST, items(count)))).toEqual([]);
    });

    it('passes a numbered list', () => {
      const list = `1. ${filler(13)}\n2. ${filler(13)}`;
      expect(structureProblems(planted(GOOD, WATCH_LIST, list))).toEqual([]);
    });

    it('counts only the top-level list and its own items', () => {
      const nested = `${items(4)}\n  - ${filler(3)}\n  - ${filler(3)}`;
      expect(structureProblems(planted(GOOD, WATCH_LIST, nested))).toEqual([]);
    });

    it.each([
      ['no list', filler(30), 'holds 0 top-level lists, need exactly 1'],
      [
        'a list only inside a blockquote',
        `> - ${filler(13)}\n> - ${filler(13)}`,
        'holds 0 top-level lists, need exactly 1',
      ],
      [
        'two lists',
        `${items(2)}\n\nAnd when it is full:\n\n${items(2)}`,
        'holds 2 top-level lists, need exactly 1',
      ],
      ['1 item', `- ${filler(30)}`, 'list has 1 item(s), need 2 to 4'],
      ['5 items', items(5), 'list has 5 item(s), need 2 to 4'],
    ])('fails %s', (_, list, problem) => {
      expect(structureProblems(planted(GOOD, WATCH_LIST, list))).toEqual([
        expect.stringContaining(problem),
      ]);
    });

    it('passes a sentence that introduces the list', () => {
      const list = `Three mistakes come up often:\n\n${WATCH_LIST}`;
      expect(structureProblems(planted(GOOD, WATCH_LIST, list))).toEqual([]);
    });

    // Review decisions, after Stage 4, round 2.
    it.each([
      ['a paragraph', 'One more thought.', 'paragraph'],
      ['an H3 with text', '### On a restart\n\nWarm the cache first.', 'heading'],
      [
        'the old closing section as an H3',
        "### Where you'll meet this\n\nIn any product page.",
        'heading',
      ],
      ['a code block', CODE, 'code'],
    ])('fails %s after the list', (_, after, type) => {
      const topic = planted(GOOD, WATCH_LIST, `${WATCH_LIST}\n\n${after}`);
      expect(structureProblems(topic)).toEqual([
        `"## Watch out for" has a ${type} after its list, which must be its last block`,
      ]);
    });

    it('leaves a second rule of thumb after the list to the rule check', () => {
      const topic = planted(GOOD, WATCH_LIST, `${WATCH_LIST}\n\n${RULE_PARAGRAPH}`);
      expect(structureProblems(topic)).toEqual([
        '2 paragraphs open with bold "Rule of thumb.", need exactly 1',
      ]);
    });

    it('still reports another block next to that rule of thumb', () => {
      const after = `${RULE_PARAGRAPH}\n\nOne more thought.`;
      const topic = planted(GOOD, WATCH_LIST, `${WATCH_LIST}\n\n${after}`);
      expect(structureProblems(topic)).toEqual([
        '2 paragraphs open with bold "Rule of thumb.", need exactly 1',
        '"## Watch out for" has a paragraph after its list, which must be its last block',
      ]);
    });
  });
});

describe('the PENDING list (compact-catalog-format criterion 5)', () => {
  /** A topic in the old format: an intro, its own headings, the rule last. */
  const OLD: TopicSource = {
    title: 'Caching',
    body: ['An intro.', '## How it works', SIMPLE_PROSE, RULE_PARAGRAPH].join('\n\n'),
  };
  const KEY = 'security/old';
  const check = (topic: TopicSource, pending: string[]) =>
    catalogProblems(new Map([[KEY, topic]]), new Set(pending));

  it('passes a pending topic in the old format, and a converted one not listed', () => {
    const topics = new Map([
      [KEY, OLD],
      ['security/new', GOOD],
    ]);
    expect(catalogProblems(topics, new Set([KEY]))).toEqual({});
  });

  it('gives a topic that is not listed the full checks', () => {
    expect(check(OLD, [])[KEY]).toContainEqual(
      expect.stringContaining('headings are not the four sections'),
    );
  });

  it('fails an entry that names no topic, by name', () => {
    expect(check(OLD, [KEY, 'security/gone'])).toEqual({
      'security/gone': ['in PENDING, but there is no such topic'],
    });
  });

  it('fails an entry whose topic already conforms, by name', () => {
    expect(check(GOOD, [KEY])).toEqual({
      [KEY]: ['passes the full checks, so remove it from PENDING'],
    });
  });

  it('passes a pending topic of exactly 1,000 words', () => {
    expect(check(withWords(OLD, SIMPLE_PROSE, 1000), [KEY])).toEqual({});
  });

  it.each([
    [
      '1,001 words',
      () => withWords(OLD, SIMPLE_PROSE, 1001),
      '1001 words, over the 1000-word pending-topic budget',
    ],
    [
      'a bad title',
      () => ({ ...OLD, title: 'What is Caching?' }),
      'title "What is Caching?" starts "What is"',
    ],
    [
      'no rule of thumb',
      () => planted(OLD, `\n\n${RULE_PARAGRAPH}`, ''),
      'no paragraph opening with bold "Rule of thumb."',
    ],
    [
      'two rules of thumb',
      () => planted(OLD, 'An intro.', RULE_PARAGRAPH),
      '2 paragraphs open with bold "Rule of thumb.", need exactly 1',
    ],
  ])('still fails a pending topic with %s', (_, topic, problem) => {
    expect(check(topic(), [KEY])).toEqual({ [KEY]: [problem] });
  });

  // Review decisions, after Stage 4, round 1: a rewrite left on the list with
  // one mistake in it used to get only the pending checks, and pass.
  it.each([
    [
      '601 words',
      () => withWords(GOOD, SIMPLE_PROSE, 601),
      '601 words, over the 600-word catalog budget',
    ],
    [
      '5 "Watch out for" items',
      () => planted(GOOD, WATCH_LIST, `${WATCH_LIST}\n- One more.\n- And another.`),
      'the "## Watch out for" list has 5 item(s), need 2 to 4',
    ],
    [
      'one heading renamed',
      () => planted(GOOD, '## The essentials', '## Essentials'),
      'headings are not the four sections: missing "## The essentials"; unexpected "## Essentials"',
    ],
  ])('gives a pending topic that is already rewritten the full checks: %s', (...args) => {
    const [, topic, problem] = args;
    expect(check(topic(), [KEY])).toEqual({ [KEY]: [REWRITTEN_WHILE_PENDING, problem] });
  });

  // Review decisions, after Stage 4, round 2: a rewrite whose headings are all
  // in the wrong case, or at the wrong level, used to get only the pending
  // checks, and pass.
  const TITLE_CASED = [
    'The Essentials',
    'A Simple Example',
    'A Harder Example',
    'Watch Out For',
  ];
  /** GOOD with its four headings replaced by `headings`, in order. */
  const reheaded = (headings: string[]) =>
    HEADINGS.reduce(
      (topic, heading, i) => planted(topic, `## ${heading}`, headings[i]),
      GOOD,
    );
  it.each<[string, () => TopicSource]>([
    [
      'all four headings title-cased',
      () => reheaded(TITLE_CASED.map((heading) => `## ${heading}`)),
    ],
    [
      'all four headings as H3s',
      () => reheaded(HEADINGS.map((heading) => `### ${heading}`)),
    ],
    ...TITLE_CASED.map((heading): [string, () => TopicSource] => [
      `only "## ${heading}"`,
      () => planted(OLD, '## How it works', `## ${heading}`),
    ]),
    [
      'one of the four as an H4 nested in a list item',
      () => planted(OLD, 'An intro.', 'An intro.\n\n- #### a HARDER example'),
    ],
  ])('gives a pending topic with %s the full checks', (_, topic) => {
    expect(check(topic(), [KEY])[KEY]).toEqual([
      REWRITTEN_WHILE_PENDING,
      ...structureProblems(topic()),
    ]);
  });

  it('gives a pending topic in the old format only the pending checks', () => {
    // Over 600 words, none of the four headings, and one of them quoted in a
    // code block, which is not a heading.
    const quoting = planted(OLD, 'An intro.', '```md\n## The essentials\n```');
    const topic = withWords(quoting, SIMPLE_PROSE, 601);
    expect(structureProblems(topic)).not.toEqual([]);
    expect(check(topic, [KEY])).toEqual({});
  });
});

// ---------------------------------------------------------------------------
// Criterion 6: the real topics.
// ---------------------------------------------------------------------------

describe('the real topics (compact-catalog-format criterion 6)', () => {
  let topics: Map<string, TopicSource>;
  beforeAll(async () => {
    const bodies = await loadAllTopicBodies();
    topics = new Map(
      TOPICS.map((t) => {
        const key = `${t.section}/${t.slug}`;
        return [key, { title: t.title, body: bodies.get(key)! }];
      }),
    );
  });

  it('has a body for every topic', () => {
    expect(topics.size).toBeGreaterThan(0);
    for (const [key, topic] of topics) expect(topic.body, key).toBeTypeOf('string');
  });

  it('passes every check for every topic, pending ones the checks they still have', () => {
    expect(catalogProblems(topics, PENDING)).toEqual({});
  });
});

// ---------------------------------------------------------------------------
// The content-review eval's CR drafts (docs/specs/eval-fixture-structure-check.md,
// criteria 1, 2, 3 and 5): every `### CR-` draft in
// evals/content-review/scenarios.md passes the same rules as a converted topic
// (docs/specs/compact-catalog-format.md, criterion 6). PENDING never applies.
// ---------------------------------------------------------------------------

/** The draft's frontmatter checked by `parseTopicMeta`, the contract every
 * published topic meets (required fields, no others), as if the draft were
 * `src/content/<section>/<id>.md`; [] when it passes, else its error. */
function draftMetaProblems(draft: TopicDraft, data: Record<string, string>): string[] {
  try {
    parseTopicMeta(`/src/content/${draft.section}/${draft.id.toLowerCase()}.md`, data);
    return [];
  } catch (error) {
    return [(error as Error).message];
  }
}

/** Every frontmatter and catalog-standard problem with each draft, keyed by
 * its ID; only the drafts with a problem appear. The title is the draft's
 * frontmatter title. */
function draftProblems(drafts: TopicDraft[]): Record<string, string[]> {
  return Object.fromEntries(
    drafts
      .map((draft) => {
        const { data, content } = parseFrontmatter(draft.raw);
        const problems = [
          ...draftMetaProblems(draft, data),
          ...(data.title === undefined
            ? []
            : structureProblems({ title: data.title, body: content })),
        ];
        return [draft.id, problems] as const;
      })
      .filter(([, problems]) => problems.length > 0),
  );
}

describe('the content-review CR drafts (eval-fixture-structure-check criteria 1, 2, 3 and 5)', () => {
  const BASE = [
    `### ${BASE_HEADING}`,
    '````markdown\n---\ntitle: Design a Demo\n---\n\nA demo.\n````',
  ].join('\n\n');
  const DRAFT = [
    '---',
    'title: Caching',
    'summary: A copy of hot data close to the code that reads it.',
    'date: 2026-10-15',
    '---',
    '',
    GOOD.body,
  ].join('\n');

  /** One CR scenario block as scenarios.md writes one: the heading, the
   * `**Section:**` paragraph (unless `section` is null) and the draft fenced
   * with four backticks (unless `draft` is null). */
  function scenario(id: string, section: string | null, draft: string | null): string {
    return [
      `### ${id} — a planted problem`,
      ...(section === null
        ? []
        : [`**Section:** \`${section}\`\n**Planted violation:** one.`]),
      ...(draft === null ? [] : [`\`\`\`\`markdown\n${draft}\n\`\`\`\``]),
      '**Expected finding:** it.',
    ].join('\n\n');
  }

  /** A scenarios file: a header, `blocks`, then the case-study base. */
  function scenariosFile(...blocks: string[]): string {
    return [
      '# Content-review scenarios',
      'Intro.',
      ...blocks,
      '## Case-study scenarios',
      BASE,
    ].join('\n\n');
  }

  describe('extraction', () => {
    it('returns one draft per `### CR-` heading, in file order, with its ID and section', () => {
      const text = scenariosFile(
        scenario('CR-01', 'security', DRAFT),
        scenario('CR-02', 'systems-and-infrastructure', DRAFT),
      );
      expect(extractEvalFixtures(text).topics).toEqual([
        { id: 'CR-01', section: 'security', raw: DRAFT },
        { id: 'CR-02', section: 'systems-and-infrastructure', raw: DRAFT },
      ]);
    });

    it('takes the first inline code of the "Section:" paragraph as the section', () => {
      const block = scenario('CR-01', 'security', DRAFT).replace(
        '`security`',
        '`security`, not `ai-and-ml`',
      );
      expect(extractEvalFixtures(scenariosFile(block)).topics[0].section).toBe(
        'security',
      );
    });

    it('takes the first `markdown` block, skipping code in another language', () => {
      const block = scenario('CR-01', 'security', DRAFT)
        .replace('````markdown', '```text\nnot a draft\n```\n\n````markdown')
        .replace(
          '**Expected finding:**',
          '```markdown\n---\ntitle: Second\n---\n```\n\n**Expected finding:**',
        );
      expect(extractEvalFixtures(scenariosFile(block)).topics[0].raw).toBe(DRAFT);
    });

    // Review decisions: a `### CR-` heading under a retired block used to be
    // skipped silently, and the last retired block runs to the end of the
    // file, so a new scenario appended there dropped out of the check.
    it('throws, naming it, for a `### CR-` heading under a `##` heading marked retired', () => {
      const text = scenariosFile(
        scenario('CR-01', 'security', DRAFT),
        '## CR-07 — retired',
        '### CR-07 — the old one',
        'No draft any more.',
      );
      expect(() => extractEvalFixtures(text)).toThrow(/CR-07.*retired/);
    });

    it('throws for a new CR scenario appended after the last retired block', () => {
      const text = [
        scenariosFile(scenario('CR-01', 'security', DRAFT)),
        '## DS-* — retired',
        scenario('CR-08', 'security', DRAFT),
      ].join('\n\n');
      expect(() => extractEvalFixtures(text)).toThrow(/CR-08.*retired/);
    });

    it('still extracts a CR scenario after a retired block once a non-retired `##` closes it', () => {
      const text = scenariosFile(
        '## DS-* — retired',
        'Nothing here any more.',
        '## Topic scenarios',
        scenario('CR-01', 'security', DRAFT),
      );
      expect(extractEvalFixtures(text).topics.map((t) => t.id)).toEqual(['CR-01']);
    });

    // Criterion 5: a four-backtick fence around an inner triple-backtick block
    // comes out whole, as CR-01's does.
    it('extracts a four-backtick draft with an inner triple-backtick block whole', () => {
      const draft = `${DRAFT}\n\nAfter the inner block.`;
      const [topic] = extractEvalFixtures(
        scenariosFile(scenario('CR-01', 'security', draft)),
      ).topics;
      expect(topic.raw).toBe(draft);
      expect(topic.raw).toContain('```ts\nconst value');
      expect(topic.raw).toContain('After the inner block.');
    });
  });

  // Criterion 2: the helper fails loudly, naming the scenario.
  describe('loud failures', () => {
    it('throws, naming the scenario, for a `### CR-` heading with no `markdown` block', () => {
      expect(() =>
        extractEvalFixtures(scenariosFile(scenario('CR-09', 'security', null))),
      ).toThrow(/CR-09.*markdown/);
    });

    it('throws for a CR scenario whose only code block is not `markdown`', () => {
      const block = scenario('CR-09', 'security', null).replace(
        '**Expected finding:**',
        '```text\nnot a draft\n```\n\n**Expected finding:**',
      );
      expect(() => extractEvalFixtures(scenariosFile(block))).toThrow(/CR-09.*markdown/);
    });

    it("does not borrow the next scenario's draft", () => {
      const text = scenariosFile(
        scenario('CR-09', 'security', null),
        scenario('CR-10', 'security', DRAFT),
      );
      expect(() => extractEvalFixtures(text)).toThrow(/CR-09.*markdown/);
    });

    it('throws, naming the scenario, for a CR scenario with no "Section:" paragraph', () => {
      expect(() =>
        extractEvalFixtures(scenariosFile(scenario('CR-09', null, DRAFT))),
      ).toThrow(/CR-09.*Section:/);
    });

    it('throws, naming the scenario, for a "Section:" paragraph with no inline code', () => {
      const block = scenario('CR-09', 'security', DRAFT).replace(
        '`security`',
        'security',
      );
      expect(() => extractEvalFixtures(scenariosFile(block))).toThrow(/CR-09.*Section:/);
    });

    // Review decisions: an eval run compares the draft with its section's
    // topics, so a misspelt or unknown section fails here.
    it.each([
      ['a misspelt section', 'systems-and-infrastucture'],
      ['a section the registry does not have', 'devops'],
    ])('throws, naming the scenario and the value, for %s', (_, section) => {
      expect(() =>
        extractEvalFixtures(scenariosFile(scenario('CR-09', section, DRAFT))),
      ).toThrow(new RegExp(`CR-09.*${section}`));
    });
  });

  // Criterion 3: the check reports a failing draft under its ID.
  describe('the check', () => {
    it('passes a draft on the standard', () => {
      const { topics } = extractEvalFixtures(
        scenariosFile(scenario('CR-01', 'security', DRAFT)),
      );
      expect(draftProblems(topics)).toEqual({});
    });

    it('reports a draft with no rule of thumb under its ID', () => {
      const broken = DRAFT.replace(`\n\n${RULE_PARAGRAPH}`, '');
      expect(broken).not.toBe(DRAFT);
      const { topics } = extractEvalFixtures(
        scenariosFile(
          scenario('CR-01', 'security', DRAFT),
          scenario('CR-02', 'security', broken),
        ),
      );
      expect(draftProblems(topics)).toEqual({
        'CR-02': [
          expect.stringContaining('no paragraph opening with bold "Rule of thumb."'),
        ],
      });
    });

    it('gives a draft the full checks: one in the old format fails under its ID', () => {
      const draft = DRAFT.replace('## Watch out for', "## Where you'll meet this");
      expect(draft).not.toBe(DRAFT);
      const { topics } = extractEvalFixtures(
        scenariosFile(scenario('CR-01', 'security', draft)),
      );
      expect(draftProblems(topics)).toEqual({
        'CR-01': [
          expect.stringContaining(
            'missing "## Watch out for"; unexpected "## Where you\'ll meet this"',
          ),
        ],
      });
    });

    it("checks the draft's frontmatter title", () => {
      const draft = DRAFT.replace('title: Caching', 'title: What is Caching?');
      const { topics } = extractEvalFixtures(
        scenariosFile(scenario('CR-01', 'security', draft)),
      );
      expect(draftProblems(topics)).toEqual({
        'CR-01': [expect.stringContaining('starts "What is"')],
      });
    });

    // Review decisions: the drafts' frontmatter goes through parseTopicMeta,
    // the contract every published topic's frontmatter meets.
    it.each([
      [
        'no summary',
        'summary: A copy of hot data close to the code that reads it.\n',
        '',
        'missing required frontmatter field "summary"',
      ],
      ['no date', 'date: 2026-10-15\n', '', 'missing required frontmatter field "date"'],
      ['no title', 'title: Caching\n', '', 'missing required frontmatter field "title"'],
      [
        'an extra key',
        'date: 2026-10-15\n',
        'date: 2026-10-15\ntags: [caching]\n',
        'unknown frontmatter field "tags"',
      ],
    ])("reports a draft's frontmatter with %s under its ID", (_, from, to, problem) => {
      expect(DRAFT.split(from)).toHaveLength(2);
      const draft = DRAFT.replace(from, to);
      const { topics } = extractEvalFixtures(
        scenariosFile(
          scenario('CR-01', 'security', DRAFT),
          scenario('CR-02', 'security', draft),
        ),
      );
      expect(draftProblems(topics)).toEqual({
        'CR-02': [expect.stringContaining(problem)],
      });
    });

    it('reports a real CR draft with its rule of thumb removed under its ID', () => {
      const text = scenariosText();
      const [first] = contentReviewFixtures().topics;
      const start = first.raw.indexOf('\n\n**Rule of thumb.**');
      expect(start).toBeGreaterThan(-1);
      const end = first.raw.indexOf('\n\n', start + 2);
      const broken = first.raw.slice(0, start) + (end === -1 ? '' : first.raw.slice(end));
      expect(text.split(first.raw)).toHaveLength(2);
      const { topics } = extractEvalFixtures(text.replace(first.raw, broken));
      expect(draftProblems(topics)[first.id]).toContainEqual(
        expect.stringContaining('no paragraph opening with bold "Rule of thumb."'),
      );
    });
  });

  // Criteria 1, 3 and 5 on the real scenarios file.
  describe('the real scenarios file', () => {
    /** The IDs of every line that reads like a CR scenario heading (`##` to
     * `######`, then `CR-` and a number), except a heading that itself says
     * "retired" (a `## CR-07 — retired` block). It keeps no "inside a retired
     * block" state: a draft line containing "retired" would hide every later
     * scenario, and the helper already throws for a `### CR-` under a retired
     * `##`. A raw line scan that does not track fences, on purpose: a scan
     * that reads fences the way the parser does loses the same scenario a
     * broken fence swallows. No draft holds such a line today. */
    function headingIds(text: string): string[] {
      return text
        .split('\n')
        .filter((line) => !line.toLowerCase().includes('retired'))
        .flatMap((line) => /^#{2,6} (CR-\d+)/.exec(line)?.[1] ?? []);
    }

    it('extracts a draft for every `### CR-` heading, in file order', () => {
      const ids = headingIds(scenariosText());
      expect(ids.length).toBeGreaterThan(0);
      expect(contentReviewFixtures().topics.map((t) => t.id)).toEqual(ids);
    });

    /** The real scenarios text with `from` (which must occur exactly once)
     * replaced by `to`. */
    function plantedScenarios(from: string, to: string): string {
      const text = scenariosText();
      expect(text.split(from)).toHaveLength(2);
      return text.replace(from, () => to);
    }

    // Review decisions: one bare four-backtick line right after CR-02's
    // closing fence swallowed CR-03 into an unclosed fence. The parser and a
    // fence-tracking scan both lost it, so the IDs still matched and every
    // test stayed green.
    it("catches a scenario swallowed by a neighbour's stray fence", () => {
      const cr02 = contentReviewFixtures().topics.find((t) => t.id === 'CR-02')!;
      const fenced = `\`\`\`\`markdown\n${cr02.raw}\n\`\`\`\``;
      const text = plantedScenarios(fenced, `${fenced}\n\`\`\`\``);
      const extracted = extractEvalFixtures(text).topics.map((t) => t.id);
      expect(extracted).not.toContain('CR-03');
      expect(headingIds(text)).toContain('CR-03');
      expect(extracted).not.toEqual(headingIds(text));
    });

    // Review decisions, round 2: a draft line containing "retired" used to
    // switch the scan's retired toggle on, hiding every later scenario behind
    // an ID mismatch that pointed at the wrong cause.
    it('gives matching IDs when a draft heading contains "retired"', () => {
      // Every draft has the same four headings, so plant it in CR-02's.
      const { raw } = contentReviewFixtures().topics.find((t) => t.id === 'CR-02')!;
      const edited = raw.replace('## A harder example', '## A harder retired example');
      expect(edited).not.toBe(raw);
      const text = plantedScenarios(raw, edited);
      expect(headingIds(text)).toContain('CR-03');
      expect(extractEvalFixtures(text).topics.map((t) => t.id)).toEqual(headingIds(text));
    });

    it('catches a CR scenario heading at the wrong depth', () => {
      const text = plantedScenarios('\n### CR-02 ', '\n#### CR-02 ');
      expect(headingIds(text)).toContain('CR-02');
      expect(extractEvalFixtures(text).topics.map((t) => t.id)).not.toEqual(
        headingIds(text),
      );
    });

    it('gives every draft a section, a frontmatter title and a body', () => {
      for (const draft of contentReviewFixtures().topics) {
        const { data, content } = parseFrontmatter(draft.raw);
        expect(draft.section, draft.id).not.toBe('');
        expect(data.title, draft.id).toBeTypeOf('string');
        expect(content.trim(), draft.id).not.toBe('');
      }
    });

    // Criterion 5: CR-01 and the other four-backtick drafts hold inner code
    // blocks; each comes out as everything between its outer fences.
    it('extracts each four-backtick draft with inner code blocks whole', () => {
      const scenarios = scenariosText();
      const nested = contentReviewFixtures().topics.filter((t) =>
        t.raw.includes('\n```'),
      );
      expect(nested.map((t) => t.id)).toContain('CR-01');
      for (const draft of nested) {
        expect(scenarios, draft.id).toContain(`\`\`\`\`markdown\n${draft.raw}\n\`\`\`\``);
        expect(draft.raw.trimEnd().endsWith('```'), draft.id).toBe(false);
      }
    });

    it('passes every check for every CR draft', () => {
      expect(draftProblems(contentReviewFixtures().topics)).toEqual({});
    });
  });
});
