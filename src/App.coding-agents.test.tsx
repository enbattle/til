import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SECTIONS } from '@/content/registry';
import { TOPICS, getTopic } from '@/lib/content';
import { renderAt } from '@/test/render';

// docs/specs/catalog-standard.md, criterion 4: the "Working with Coding
// Agents" section shows on the home page and in the sidebar right after AI
// and Machine Learning, its page lists its topics, and their prev/next stays
// inside it. The topics come from the loader, so merging or adding one needs no
// edit here (docs/specs/compact-catalog-format.md, design 3). The section order and labels are pinned in
// registry.test.ts (which also pins this section right after AI and Machine
// Learning); these tests check the pages render the registry's order, so a
// new section needs no edit here.

const LABEL = 'Working with Coding Agents';
const SLUGS = TOPICS.filter((t) => t.section === 'coding-agents').map((t) => t.slug);
/** The slugs the section's first topics had under ai-and-ml. */
const MOVED = [
  'context-is-a-budget',
  'documentation-vs-skill-vs-hook',
  'keeping-ai-native-docs-from-going-stale',
  'triaging-ai-code-review',
];
const ORDER = SECTIONS.map((s) => s.slug);
const LABELS = SECTIONS.map((s) => s.label);

describe('the Working with Coding Agents section (catalog-standard criterion 4)', () => {
  it('has topics, more than one so there is a pager, and no moved one left under ai-and-ml', () => {
    expect(SLUGS.length).toBeGreaterThan(1);
    for (const slug of MOVED) {
      expect(getTopic('ai-and-ml', slug), slug).toBeUndefined();
    }
  });

  it('lists the sections on the home page in order, the new one right after AI and Machine Learning', () => {
    renderAt('/');
    const main = screen.getByRole('main');
    const sections = within(main)
      .getByRole('heading', { level: 2, name: 'Sections' })
      .closest('section') as HTMLElement;
    expect(
      within(sections)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(LABELS);
    expect(
      within(sections).getByRole('link', { name: new RegExp(LABEL) }),
    ).toHaveAttribute('href', '/coding-agents');
  });

  it('lists the sections in the sidebar in the same order', () => {
    renderAt('/');
    const main = screen.getByRole('main');
    const wanted = new Set(ORDER.map((slug) => `/${slug}`));
    const hrefs = [...document.querySelectorAll('a')]
      .filter((a) => !main.contains(a))
      .map((a) => a.getAttribute('href') ?? '')
      .filter((href) => wanted.has(href));
    expect([...new Set(hrefs)]).toEqual(ORDER.map((slug) => `/${slug}`));
    expect(screen.getAllByRole('link', { name: LABEL }).length).toBeGreaterThan(0);
  });

  it("lists exactly the section's topics on its section page", () => {
    renderAt('/coding-agents');
    expect(screen.getByRole('heading', { level: 1, name: LABEL })).toBeInTheDocument();
    const main = screen.getByRole('main');
    const topicHrefs = within(main)
      .getAllByRole('link')
      .map((a) => a.getAttribute('href') ?? '')
      .filter((href) => href.startsWith('/coding-agents/'))
      .sort();
    expect(topicHrefs).toEqual(SLUGS.map((slug) => `/coding-agents/${slug}`).sort());
  });

  it.each(SLUGS)(
    'keeps prev/next inside the section on /coding-agents/%s',
    async (slug) => {
      renderAt(`/coding-agents/${slug}`);
      // The pager renders only after the topic's lazy body chunk loads, which
      // took over 5 s twice during full-suite runs. 10 s stays under
      // vite.config.ts's 15 s testTimeout, so a missing pager still fails here.
      const pager = await screen.findByRole(
        'navigation',
        { name: `More in ${LABEL}` },
        { timeout: 10000 },
      );
      const hrefs = within(pager)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href') ?? '');
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        expect(href).toMatch(/^\/coding-agents\/[^/]+$/);
        expect(SLUGS).toContain(href.slice('/coding-agents/'.length));
      }
    },
  );
});
