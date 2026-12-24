import type { Nodes } from 'mdast';
import remarkRehype from 'remark-rehype';
import { beforeAll, describe, expect, it } from 'vitest';
import { REDIRECTS } from '@/content/redirects';
import { getSection } from '@/content/registry';
import { TOPICS, getTopic, loadAllTopicBodies } from './content';
import { rehypeHeadingIds, type HastNode } from './headings';
import { extractCaseStudyRefs, extractTopicRefs, markdownParser } from './markdown.mjs';
import { CASE_STUDIES, getCaseStudy, loadAllCaseStudyBodies } from './system-design';

/**
 * Every internal link in every published body resolves: each `/<section>/<slug>`
 * link names a topic that exists, and each `/system-design/<slug>` link names a
 * case study that exists. Covers every topic in every section and every case
 * study, so a renamed or removed page can't leave a dead link anywhere. A link
 * resolves against topics and case studies only (docs/specs/remove-dsa-tab.md,
 * criterion 4), so a link to the retired DSA tab is dead like any other.
 *
 * A link with a `#fragment`, to another page or within its own, must also name
 * a heading the page it lands on has (docs/specs/compact-catalog-format.md,
 * Review decisions): renaming or cutting a heading kills its anchor.
 *
 * Those checks read only some URLs, so a link must also have a shape they read
 * or be external (`hasAllowedShape`): `/section/slug/` or `../section/slug`
 * would otherwise pass however dead it is.
 */

interface Labelled {
  label: string;
  body: string;
}

/** Every dead internal link in `bodies`, as `label -> /path`. */
function deadLinks(bodies: Labelled[]): string[] {
  const dead: string[] = [];
  for (const { label, body } of bodies) {
    for (const { section, slug } of extractTopicRefs(body)) {
      if (!getTopic(section, slug)) dead.push(`${label} -> /${section}/${slug}`);
    }
    for (const slug of extractCaseStudyRefs(body)) {
      if (!getCaseStudy(slug)) dead.push(`${label} -> /system-design/${slug}`);
    }
  }
  return dead;
}

/** Every link in `bodies` to a path that `redirects` sends elsewhere, as
 * `label -> /old/path (now /new/path)`. */
function redirectedLinks(
  bodies: Labelled[],
  redirects: Readonly<Record<string, string>>,
): string[] {
  return bodies.flatMap(({ label, body }) =>
    extractTopicRefs(body)
      .map(({ section, slug }) => `${section}/${slug}`)
      .filter((path) => Object.hasOwn(redirects, path))
      .map((path) => `${label} -> /${path} (now /${redirects[path]})`),
  );
}

/** Every link URL in `body` as the site's parser reads it: inline links, and
 * reference links through their definition. Code holds no link nodes. */
function linkUrls(body: string): string[] {
  const nodes: Nodes[] = [];
  const collect = (node: Nodes) => {
    nodes.push(node);
    if ('children' in node) node.children.forEach(collect);
  };
  collect(markdownParser().parse(body));
  const definitions = new Map<string, string>();
  for (const node of nodes) {
    // The first definition of a label wins, as when the page renders.
    if (node.type === 'definition' && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url);
    }
  }
  return nodes.flatMap((node) => {
    if (node.type === 'link') return [node.url];
    if (node.type !== 'linkReference') return [];
    return definitions.get(node.identifier) ?? [];
  });
}

/** The id of every heading that gets one when `body` renders (each H1 and H2;
 * a deeper heading has none), from the pass `MarkdownRenderer` runs. */
function renderedHeadingIds(body: string): Set<string> {
  const processor = markdownParser()
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeHeadingIds);
  const ids = new Set<string>();
  const visit = (node: HastNode) => {
    if (node.tagName === 'h1' || node.tagName === 'h2') ids.add(`${node.properties?.id}`);
    node.children?.forEach(visit);
  };
  visit(processor.runSync(processor.parse(body)) as unknown as HastNode);
  return ids;
}

/** A link to a topic or case study, `/section/slug?query#fragment`, or to a
 * heading on its own page, `#fragment`. Captures the path and the fragment. */
const PAGE_LINK = /^(?:(\/[^/?#]+\/[^/?#]+)(?:\?[^#]*)?(?:#(.+))?|#(.+))$/;

/** Every link in `pages` whose `#fragment` matches no heading on the page it
 * lands on, as `label -> /path#id` or, within a page, `label -> #id`. A page's
 * label is its path. A link to a page that isn't in `pages` is left to
 * `deadLinks`. */
function deadAnchors(pages: Labelled[]): string[] {
  const bodyAt = new Map(pages.map(({ label, body }) => [label, body]));
  return pages.flatMap(({ label, body }) =>
    linkUrls(body).flatMap((url) => {
      const [, path = label, pageId, ownId] = PAGE_LINK.exec(url) ?? [];
      const id = pageId ?? ownId;
      if (id === undefined) return [];
      const target = bodyAt.get(path);
      if (target === undefined || renderedHeadingIds(target).has(id)) return [];
      return [`${label} -> ${url}`];
    }),
  );
}

/** Whether `url` is an `http(s)://` address outside this site. The site's own
 * is `https://enbattle.github.io/til`, and a link to it belongs in the internal
 * form, which the other checks read. */
function isExternal(url: string): boolean {
  if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) return false;
  const { hostname, pathname } = new URL(url);
  return !(hostname === 'enbattle.github.io' && /^\/til(\/|$)/i.test(pathname));
}

/** The allowlist of link shapes. Whether a page or heading it names exists is
 * left to `deadLinks` and `deadAnchors`; a section page has no other check, so
 * its section must be registered. */
function hasAllowedShape(url: string): boolean {
  return (
    PAGE_LINK.test(url) ||
    url === '/' ||
    url === '/system-design' ||
    (url.startsWith('/') && getSection(url.slice(1)) !== undefined) ||
    /^mailto:./i.test(url) ||
    isExternal(url)
  );
}

/** Every link in `pages` whose URL isn't one of the allowed shapes, as
 * `label -> url`. */
function misshapenLinks(pages: Labelled[]): string[] {
  return pages.flatMap(({ label, body }) =>
    linkUrls(body)
      .filter((url) => !hasAllowedShape(url))
      .map((url) => `${label} -> ${url}`),
  );
}

let bodies: Labelled[];
beforeAll(async () => {
  const [topicBodies, caseStudyBodies] = await Promise.all([
    loadAllTopicBodies(),
    loadAllCaseStudyBodies(),
  ]);
  bodies = [
    ...[...topicBodies].map(([key, body]) => ({ label: `/${key}`, body })),
    ...[...caseStudyBodies].map(([slug, body]) => ({
      label: `/system-design/${slug}`,
      body,
    })),
  ];
});

describe('the dead-link check itself', () => {
  // A topic-shaped body with a link to the retired DSA tab and a catalog link
  // to a topic that doesn't exist.
  const BODY = [
    '## How it works',
    'A [heap](/dsa/heap) keeps the smallest key on top.',
    'A sorted index is how a database finds a row',
    '([database indexing](/systems-and-infrastructure/no-such-topic)).',
  ].join('\n\n');

  it('reports a link to the retired DSA tab and a dead catalog link, naming each', () => {
    expect(deadLinks([{ label: '/s/planted', body: BODY }])).toEqual([
      '/s/planted -> /dsa/heap',
      '/s/planted -> /systems-and-infrastructure/no-such-topic',
    ]);
  });

  it('passes a body whose links name a live topic and a live case study', () => {
    const body = [
      'A [database index](/systems-and-infrastructure/database-indexing) finds a row.',
      'See the [URL shortener](/system-design/url-shortener).',
    ].join('\n\n');
    expect(getTopic('systems-and-infrastructure', 'database-indexing')).toBeDefined();
    expect(deadLinks([{ label: '/s/planted', body }])).toEqual([]);
  });

  it('reports a link to a case study that does not exist', () => {
    const body = 'See the [missing design](/system-design/no-such-case-study).';
    expect(deadLinks([{ label: '/s/planted', body }])).toEqual([
      '/s/planted -> /system-design/no-such-case-study',
    ]);
  });
});

describe('the redirected-link check itself', () => {
  const redirects = { 'ai-and-ml/old': 'coding-agents/new' };

  it('reports a link to a redirected path, naming the new one', () => {
    const body = 'See [the old page](/ai-and-ml/old) and [the new](/coding-agents/new).';
    expect(redirectedLinks([{ label: '/s/planted', body }], redirects)).toEqual([
      '/s/planted -> /ai-and-ml/old (now /coding-agents/new)',
    ]);
  });

  it('passes a link to the new path, and the old path inside code', () => {
    const body = 'See [the new page](/coding-agents/new), not `[old](/ai-and-ml/old)`.';
    expect(redirectedLinks([{ label: '/s/planted', body }], redirects)).toEqual([]);
  });
});

describe('the dead-anchor check itself', () => {
  const TOPIC = {
    label: '/s/queues',
    body: [
      '## Failed letter queues',
      'Failed messages wait here.',
      '### Retries',
      'Three of them.',
      '## Notes',
      'One.',
      '## Notes',
      'Two.',
    ].join('\n\n'),
  };
  const CASE_STUDY = {
    label: '/system-design/demo',
    body: '## Verdict: `ids` and links\n\nTen characters.',
  };
  /** The dead anchors when a page at `/s/planted` holding `body` joins the two
   * pages above. */
  const check = (body: string) =>
    deadAnchors([{ label: '/s/planted', body }, TOPIC, CASE_STUDY]);

  it.each([
    ['a dead anchor on a live topic', '/s/queues#failed-letters'],
    ['a dead anchor on a live case study', '/system-design/demo#verdict-ids'],
    ['a dead in-page anchor', '#nowhere'],
    ['a dead anchor after a query', '/s/queues?q=a#failed-letters'],
    ['an H3, which renders with no id', '/s/queues#retries'],
    ['a repeat number past the last repeat', '/s/queues#notes-2'],
  ])('reports %s, naming the page and the link', (_, url) => {
    const body = `## Here\n\nSee [this](${url}).`;
    expect(check(body)).toEqual([`/s/planted -> ${url}`]);
  });

  it.each([
    ['a live anchor on a topic', '/s/queues#failed-letter-queues'],
    ['a live anchor on a case study', '/system-design/demo#verdict-ids-and-links'],
    ['a live in-page anchor', '#here'],
    ['the second of two headings with the same text', '/s/queues#notes-1'],
    ['a link with no anchor', '/s/queues'],
    ['an external link', 'https://example.com/s/queues#failed-letters'],
    ['a page that does not exist (the dead-link check reports it)', '/s/gone#here'],
  ])('passes %s', (_, url) => {
    expect(check(`## Here\n\nSee [this](${url}).`)).toEqual([]);
  });

  it('reports a dead anchor in a reference link', () => {
    const body = 'See [this][queues].\n\n[queues]: /s/queues#failed-letters';
    expect(check(body)).toEqual(['/s/planted -> /s/queues#failed-letters']);
  });

  it('ignores a link inside code, inline or fenced', () => {
    const link = '[this](/s/queues#failed-letters)';
    expect(check(`Write \`${link}\`.\n\n\`\`\`md\n${link}\n\`\`\``)).toEqual([]);
  });
});

describe('the link-shape check itself', () => {
  const pageWith = (url: string) => [
    { label: '/s/planted', body: `## Here\n\nSee [this](${url}).` },
  ];

  it.each([
    ['a trailing slash on a topic', '/systems-and-infrastructure/caching/'],
    ['a trailing slash, then a fragment', '/systems-and-infrastructure/caching/#x'],
    ['a trailing slash, then a query', '/systems-and-infrastructure/caching/?q=a'],
    ['a trailing slash on a case study', '/system-design/url-shortener/'],
    ['a trailing slash on a section page', '/security/'],
    ['a path below a topic', '/systems-and-infrastructure/caching/more'],
    ['an empty fragment', '/systems-and-infrastructure/caching#'],
    ['a fragment on a section page', '/security#x'],
    ['a query on a section page', '/security?q=a'],
    ['a fragment on the System Design page', '/system-design#x'],
    ['a fragment on the home page', '/#x'],
    ['a section that is not registered', '/nope'],
    ["the site's own address", 'https://enbattle.github.io/til/security/xss'],
    ["the site's own home page", 'https://enbattle.github.io/til'],
    ["the site's own address with a fragment", 'https://enbattle.github.io/til#x'],
    ["the site's own address over http", 'http://enbattle.github.io/til/security/xss'],
    ["the site's own address in capitals", 'HTTPS://Enbattle.GitHub.io/TIL/security/xss'],
    ['a protocol-relative address', '//enbattle.github.io/til/security/xss'],
    ['a relative link to a sibling', 'caching#x'],
    ['a relative link with no fragment', 'caching'],
    ['a relative link through the parent folder', '../security/xss'],
    ['a query with no path', '?q=a#nowhere'],
    ['another scheme', 'ftp://example.com/file'],
    ['an empty link', ''],
  ])('reports %s, which no other check reports', (_, url) => {
    const pages = pageWith(url);
    expect(misshapenLinks(pages)).toEqual([`/s/planted -> ${url}`]);
    expect([...deadLinks(pages), ...deadAnchors(pages)]).toEqual([]);
  });

  it.each([
    ['an in-page anchor', '#here'],
    ['a topic', '/systems-and-infrastructure/caching'],
    ['a topic with a query', '/systems-and-infrastructure/caching?q=a'],
    ['a topic with a fragment', '/systems-and-infrastructure/caching#x'],
    ['a topic with a query and a fragment', '/systems-and-infrastructure/caching?q=a#x'],
    ['a case study', '/system-design/url-shortener'],
    ['a case study with a query and a fragment', '/system-design/url-shortener?q=a#x'],
    ['a section page', '/security'],
    ['the System Design page', '/system-design'],
    ['the home page', '/'],
    ['an email address', 'mailto:someone@example.com'],
    ['an https address', 'https://example.com/til/#x'],
    ['an http address', 'http://example.com'],
    ['another site on the same host', 'https://enbattle.github.io/tiles/'],
    ['a page that does not exist (the dead-link check reports it)', '/s/gone'],
    ['a dead in-page anchor (the dead-anchor check reports it)', '#nowhere'],
  ])('passes %s', (_, url) => {
    expect(misshapenLinks(pageWith(url))).toEqual([]);
  });

  it('reads a bare email address as the mailto: link it renders as', () => {
    const body = 'Write to someone@example.com.';
    expect(linkUrls(body)).toEqual(['mailto:someone@example.com']);
    expect(misshapenLinks([{ label: '/s/planted', body }])).toEqual([]);
  });

  it('reports a reference link', () => {
    const body = 'See [this][xss].\n\n[xss]: /security/xss/';
    expect(misshapenLinks([{ label: '/s/planted', body }])).toEqual([
      '/s/planted -> /security/xss/',
    ]);
  });

  it('ignores a link inside code', () => {
    const body = 'Write `[this](../security/xss)`.';
    expect(misshapenLinks([{ label: '/s/planted', body }])).toEqual([]);
  });
});

describe('internal links', () => {
  it('are external or have a shape the checks below read, in every topic and case study body', () => {
    expect(misshapenLinks(bodies)).toEqual([]);
  });

  it('resolve to a topic or case study that exists, in every topic and case study body', () => {
    expect(bodies).toHaveLength(TOPICS.length + CASE_STUDIES.length);
    expect(deadLinks(bodies)).toEqual([]);
  });

  it('with a #fragment name a heading on the page they land on', () => {
    expect(deadAnchors(bodies)).toEqual([]);
  });

  // docs/specs/catalog-standard.md, criterion 7, for every redirect there is
  // (docs/specs/compact-catalog-format.md, design 3): a body links a moved or
  // merged topic at its new path, never through a redirect.
  it('never go to a path that is redirected', () => {
    expect(Object.keys(REDIRECTS).length).toBeGreaterThan(0);
    expect(redirectedLinks(bodies, REDIRECTS)).toEqual([]);
  });
});
