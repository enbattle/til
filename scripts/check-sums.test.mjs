// @vitest-environment node
// Planted-violation tests for scripts/check-sums.mjs (docs/specs/
// arithmetic-check.md, criteria 1 to 13): every sum the published pages write
// out is recalculated in base units, and one whose amount or units are wrong,
// or that can't be read, fails.
//
// Interface assumed for scripts/check-sums.mjs:
//
// - It exports `sumProblems(root = ROOT, exceptions = EXCEPTIONS)`, which
//   returns its problems as strings, `[]` when clean. Importing it runs
//   nothing. Each problem starts `<file>:<line>:` (the line the sum starts on,
//   counted from the top of the file, frontmatter included), or `<file>:` for
//   an exception at fault, with <file> relative to `root` and forward slashes.
// - The kinds of problem can be told apart. A wrong amount names the
//   recalculated value and the page's, and doesn't say "unit". A units problem
//   says "unit", and names both kinds (time, data, money) when they differ. An
//   unreadable sum is worded unlike either. A conversion multiplied where it
//   should divide, or the reverse, is said to go "the wrong way".
// - It exports `EXCEPTIONS`, an array of `{ file, text, reason }`.
// - It reads `src/content/**/*.md` and `src/system-design/case-studies/*.md`.
// - Run as `node scripts/check-sums.mjs`, it checks the repository and prints
//   how many sums it checked.
//
// Exact message wording is not asserted. The order of the `verify` steps
// (criterion 14) is tested in check-bundle.test.mjs.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanTemps, repoWith } from '../src/test/guard-helpers.mjs';
import { EXCEPTIONS, sumProblems } from './check-sums.mjs';

afterEach(cleanTemps);

const TOPIC = 'src/content/alpha/topic.md';
const CASE = 'src/system-design/case-studies/demo.md';
const FRONTMATTER = '---\ntitle: T\nsummary: S.\ndate: 2026-12-24\n---\n\n';
const FIRST_LINE = 7; // the body's first line, after the frontmatter

/** The problems for a throwaway repository whose one page has this body. */
const problems = (body, { file = CASE, exceptions = [] } = {}) =>
  sumProblems(repoWith({ [file]: `${FRONTMATTER}${body}\n` }), exceptions);

/** Each text as its own paragraph, so text `i` is on line FIRST_LINE + 2i. */
const paragraphs = (texts) => texts.join('\n\n');
const fence = (language, ...lines) => ['```' + language, ...lines, '```'].join('\n');

/** Matches `value` as a whole number, not as part of a longer one. */
const number = (value) =>
  new RegExp(`(?<![\\d.,])${value.replace('.', '\\.')}(?!\\d|[.,]\\d)`);

/** The texts that fail, so a surprise names itself. A line with two problems
 * lists its text twice. */
const failing = (texts) =>
  problems(paragraphs(texts)).map((problem) => {
    const line = Number(/:(\d+):/.exec(problem)?.[1]);
    return texts[(line - FIRST_LINE) / 2] ?? problem;
  });
const expectAllToPass = (texts) => expect(failing(texts)).toEqual([]);
/** Expects exactly one problem per text, on that text's line. */
const expectEachToFail = (texts) => expect(failing(texts)).toEqual(texts);

/** Registers a passing and a failing test for each [rule, right, wrong]. */
function eachRule(rules) {
  it.each(rules)('%s: passes right sums', (_rule, right) => expectAllToPass(right));
  it.each(rules)('%s: fails wrong sums', (_rule, _right, wrong) =>
    expectEachToFail(wrong),
  );
}

describe('where it looks (criteria 1, 3 and 9)', () => {
  // [place, the body around a sum, the sum's line within the body]
  const PLACES = [
    ['a paragraph', (sum) => `That is ${sum} orders.`, 1],
    ['a later line of a paragraph', (sum) => `Some prose first,\nthen ${sum}.`, 2],
    ['a list item', (sum) => `- One item.\n- **Reads:** ${sum} reads.`, 2],
    ['a heading', (sum) => `## Load: ${sum}`, 1],
    ['a table cell', (sum) => `| Load | Sum |\n| --- | --- |\n| Reads | ${sum} |`, 3],
    ['a code block with no language', (sum) => fence('', 'reads:', `  ${sum}`), 3],
    ['a text code block', (sum) => fence('text', 'reads:', `  ${sum}`), 3],
  ];

  it.each(PLACES)('reads a sum in %s', (_place, body, line) => {
    expect(problems(body('24 × 20 = 480'))).toEqual([]);
    const found = problems(body('24 × 20 = 960'));
    expect(found).toHaveLength(1);
    expect(found[0].startsWith(`${CASE}:${FIRST_LINE + line - 1}:`)).toBe(true);
    expect(found[0]).toMatch(number('480'));
    expect(found[0]).toMatch(number('960'));
  });

  it('reads catalog topics as well as case studies, and no other markdown', () => {
    const wrong = '24 × 20 = 960';
    expect(problems(wrong, { file: TOPIC })).toEqual([
      expect.stringMatching(/^src\/content\/alpha\/topic\.md:7:/),
    ]);
    expect(problems(wrong, { file: 'docs/notes.md' })).toEqual([]);
  });

  it.each(['js', 'sql', 'http', 'json'])('ignores a %s code block', (language) => {
    expect(problems(fence(language, '24 × 20 = 960', '24 * 20 = 960'))).toEqual([]);
  });

  it('ignores an = or ≈ with no arithmetic', () => {
    expectAllToPass([
      'Set N = 3 and W = 2.',
      'The query filters on `user_id = 42`.',
      'cost = price × quantity',
      'Here π ≈ 3.14.',
      'Take 3 max 4 = 4.', // a word that contains x
      'So 2 x = 10.', // a variable
    ]);
  });

  it('checks every sum in a sentence, not only the first', () => {
    const found = problems('It gets 24 × 20 = 480 orders, and 480 ÷ 4 = 130 of them.');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatch(number('120'));
  });

  // [how the lines join, the first line, the second up to its result]
  it.each([
    ['ends with =', '24 × 20 =', ''],
    ['ends with ≈', '24 × 20 ≈', ''],
    ['ends with ×', '24 ×', '20 = '],
    ['ends with ÷', '960 ÷', '2 = '],
    ['ends with +', '460 +', '20 = '],
    ['ends with −', '500 −', '20 = '],
    ['ends with x', '24 x', '20 = '],
    ['ends with ·', '24 ·', '20 = '],
    ['is followed by =', '24 × 20', '= '],
    ['is followed by ≈', '24 × 20', '≈ '],
    ['is followed by ×', '24', '× 20 = '],
    ['is followed by ÷', '960', '÷ 2 = '],
    ['is followed by +', '460', '+ 20 = '],
    ['is followed by −', '500', '− 20 = '],
    ['is followed by x', '24', 'x 20 = '],
    ['is followed by ·', '24', '· 20 = '],
  ])('joins a code line that %s', (_label, first, second) => {
    expect(problems(fence('', first, `${second}480`))).toEqual([]);
    expect(problems(fence('', first, `${second}960`))).toEqual([
      expect.stringMatching(`^${CASE}:${FIRST_LINE + 1}:`), // where the sum starts
    ]);
  });

  it.each(['-', '–', '*', '/'])('does not join code lines on %s', (sign) => {
    const secondLine = [expect.stringMatching(`^${CASE}:${FIRST_LINE + 2}:`)];
    // Joined, each wrong sum would start on the line above.
    expect(problems(fence('', `480 ${sign}`, '20 × 4 = 80'))).toEqual([]);
    expect(problems(fence('', `480 ${sign}`, '20 × 4 = 90'))).toEqual(secondLine);
    expect(problems(fence('', '24 × 20 = 480', `${sign} 480 ÷ 4 = 130`))).toEqual(
      secondLine,
    );
  });
});

describe('operators and number forms (criteria 1 and 3)', () => {
  eachRule([
    [
      'every operator',
      [
        ...['6 × 7 = 42', '84 ÷ 2 = 42', '6 * 7 = 42', '84 / 2 = 42', '40 + 2 = 42'],
        ...['50 − 8 = 42', '50 - 8 = 42', '50 – 8 = 42'],
        ...['24 x 20 = 480', '24 X 20 = 480', '24 · 20 = 480', '24x20 = 480'],
        ...['2x3x4 = 24', '50 posts x 10 KB = 500 KB'],
      ],
      [
        ...['6 × 7 = 48', '84 ÷ 2 = 48', '6 * 7 = 48', '84 / 2 = 48', '40 + 2 = 48'],
        ...['50 − 8 = 48', '50 - 8 = 48', '50 – 8 = 48'],
        ...['24 x 20 = 960', '24 X 20 = 960', '24 · 20 = 960', '24x20 = 960'],
        ...['2x3x4 = 48', '10x20 = 400'],
        ...['50 posts x 10 KB = 5 GB', '50 posts · 10 KB = 5 GB'],
      ],
    ],
    [
      'precedence and parentheses',
      ['2 + 3 × 4 = 14', '(2 + 3) × 4 = 20', '100 ÷ 10 × 2 = 20', '100 - 30 - 20 = 50'],
      ['2 + 3 × 4 = 20', '(2 + 3) × 4 = 14', '100 ÷ 10 × 2 = 5', '100 - 30 - 20 = 90'],
    ],
    [
      'commas, decimals, percentages and powers',
      [
        ...['1,000,000 × 2.5 = 2,500,000', '200 × 5% = 10', '1 ÷ 4 = 25%'],
        ...['10^3 × 2 = 2,000', '62^7 × 2 ≈ 7 trillion', '10⁹ × 2 = 2 billion'],
        ...['10⁻³ × 5 = 0.005', '3 × 10⁻² = 0.03'],
      ],
      [
        ...['1,000,000 × 2.5 = 25,000,000', '200 × 5% = 100', '1 ÷ 4 = 2.5%'],
        ...['10^3 × 2 = 200', '62^7 × 2 ≈ 7 billion', '10⁹ × 2 = 2 million'],
        ...['10⁻³ × 5 = 50', '3 × 10⁻² = 30'],
      ],
    ],
    [
      'scales',
      [
        ...['5 thousand × 1,000 = 5 million', '300 × 300 × 300 = 27 million'],
        ...['4 billion ÷ 2 = 2,000 million', '500 × 2 billion = 1 trillion'],
        ...['500 × 2K = 1M', '500 × 2k = 1M'],
      ],
      [
        ...['5 thousand × 1,000 = 5 billion', '300 × 300 × 300 = 27 billion'],
        ...['4 billion ÷ 2 = 2,000 billion', '500 × 2 billion = 1 billion'],
        ...['500 × 2K = 10M', '10 × 8k = 80M'],
      ],
    ],
    [
      'words and formatting among the numbers',
      [
        ...['50 posts × 10 KB = 500 KB', '80 MB ÷ 4 KB = about 20,000 pages'],
        ...['It gets 580 on average, × 10 = 5,800 at peak.', '24 × 20 = **480**'],
      ],
      [
        ...['50 posts × 10 KB = 5 MB', '80 MB ÷ 4 KB = about 200,000 pages'],
        ...['It gets 580 on average, × 10 = 58,000 at peak.', '24 × 20 = **960**'],
      ],
    ],
  ]);
});

const PREFIXES = ['K', 'M', 'G', 'T', 'P', 'E'];
const DATA = ['', 'i'].flatMap((i) =>
  PREFIXES.flatMap((p) => [`${p}${i}B`, `${p}${i}bit`]),
);
/** Each spelled-out unit as [the symbol it stands for, its singular name]. */
const SPELLED_DATA = [
  ...['kilo', 'mega', 'giga', 'tera', 'peta', 'exa'].flatMap((name, i) => [
    [`${PREFIXES[i]}B`, `${name}byte`],
    [`${PREFIXES[i]}bit`, `${name}bit`],
  ]),
  ...['kibi', 'mebi', 'gibi', 'tebi', 'pebi', 'exbi'].map((name, i) => [
    `${PREFIXES[i]}iB`,
    `${name}byte`,
  ]),
];
const SPELLED_TIMES = [
  ['ns', 'nanosecond'],
  ['µs', 'microsecond'],
  ['ms', 'millisecond'],
];
const LONG_TIMES = ['second', 'minute', 'hour', 'day', 'week', 'month', 'year'];
const TIMES = ['ns', 'µs', 'ms', ...LONG_TIMES.map((unit) => `${unit}s`)];

/** `41 × 3 KB = 123,000 bytes`, `41 × 3 MB = 123,000 KB` and so on, up to E. */
const ladder = (unit, below, result) =>
  PREFIXES.map(
    (p, i) => `41 × 3 ${p}${unit} = ${result} ${i ? PREFIXES[i - 1] + unit : below}`,
  );

describe('units (criteria 1 and 4)', () => {
  // Three figures in the result, so 1 KB for 1 KiB is past the rounding allowance.
  it.each([
    ['time units', TIMES, (unit) => unit],
    ['data units', ['bits', 'bytes', ...DATA], (unit) => unit],
    ['rates', LONG_TIMES, (unit) => `a ${unit}`],
    [
      'spelled-out units',
      [...SPELLED_DATA, ...SPELLED_TIMES].map(([, name]) => name),
      (name) => `${name}s`,
    ],
  ])('fails a slip between any two %s', (_kind, units, write) => {
    const sum = (from, to) => `2 ${write(from)} × 308 = 616 ${write(to)}`;
    expectAllToPass(units.map((unit) => sum(unit, unit)));
    expectEachToFail(
      units.flatMap((from) =>
        units.filter((to) => to !== from).map((to) => sum(from, to)),
      ),
    );
  });

  /** `308 × 2 us = 616 µs` as `308 × 2 µs = 616 us`: the spelling on the result. */
  const flip = (sum) => sum.replace(/2( ?\/?.+) = 616(.+)/, '2$2 = 616$1');

  // [the unit a spelling stands for, another unit, the spellings]
  it.each([
    ['µs', 'ms', ['us']],
    ['seconds', 'minutes', ['s', 'sec', 'secs', 'second']],
    ['minutes', 'hours', ['min', 'mins', 'minute']],
    ['hours', 'days', ['h', 'hr', 'hrs', 'hour']],
    ['bytes', 'KB', ['B', 'byte']],
    ['bits', 'bytes', ['bit']],
    ['KB', 'MB', ['kB']],
    ['Kbit', 'Mbit', ['Kb', 'kbit']],
    ['Mbit', 'MB', ['Mb']],
    ['Gbit', 'Mbit', ['Gb']],
    ['Kbit/s', 'Mbit/s', ['Kbps', 'kbps']],
    ['Mbit/s', 'MB/s', ['Mbps']],
    ['MB/s', 'GB/s', ['MBps']],
    [
      'a second',
      'a minute',
      [
        '/s',
        '/sec',
        '/second',
        'per second',
        'each second',
        'requests a second',
        'requests/s',
        'jobs per second',
      ],
    ],
    ['a day', 'an hour', ['/day', 'per day', 'each day']],
    ['an hour', 'a day', ['/hour', 'per hour', 'each hour']],
    // singular and plural (criterion 12)
    ...SPELLED_DATA.map(([unit, name]) => [unit, 'bytes', [name, `${name}s`]]),
    ...SPELLED_TIMES.map(([unit, name]) => [unit, 'seconds', [name, `${name}s`]]),
  ])('reads other spellings of %s', (unit, other, spellings) => {
    const sums = (result) =>
      spellings.map((spelling) => {
        const gap = spelling.startsWith('/') ? '' : ' ';
        return `308 × 2${gap}${spelling} = 616 ${result}`;
      });
    expectAllToPass([...sums(unit), ...sums(unit).map(flip)]);
    expectEachToFail(sums(other));
  });

  eachRule([
    [
      'time converts',
      [
        ...[
          '3 µs × 41 = 123,000 ns',
          '3 ms × 41 = 123,000 µs',
          '500 × 10 ms = 5 seconds',
        ],
        ...['3 seconds × 41 = 123,000 ms', '41 minutes × 3 = 7,380 seconds'],
        ...['90 minutes × 2 = 3 hours', '12 hours × 4 = 2 days', '2 weeks × 3 = 42 days'],
        ...[
          '2 months × 3 = 180 days',
          '2 years × 3 = 2,190 days',
          '73 days × 5 = 1 year',
        ],
        ...['1 hour + 30 minutes = 90 minutes', '24 hours ÷ 15 minutes = 96'],
        ...['48 hours ÷ 6 hours = 8', '2 GB × 1 hour ÷ 30 minutes = 4 GB'],
      ],
      [
        ...['90 minutes × 2 = 4 hours', '1 hour + 30 minutes = 31 minutes'],
        ...['24 hours ÷ 15 minutes = 1.6', '2 weeks ÷ 4 days = 0.5'], // 96 and 3.5
        '3 GB × 1 hour ÷ 30 minutes = 0.1 GB', // 6 GB
      ],
    ],
    [
      'data converts',
      [
        ...ladder('B', 'bytes', '123,000'),
        ...ladder('bit', 'bits', '123,000'),
        ...ladder('iB', 'bytes', '125,952'),
        ...ladder('ibit', 'bits', '125,952'),
        ...['41 × 3 bytes = 984 bits', '1 GB + 500 MB = 1.5 GB'],
        '4,000 × 128 KiB ≈ 500 MiB',
      ],
      ['1 GB + 500 MB = 501 GB', '512 × 2 KiB = 10 MiB', '40 Mbit × 2 = 80 MB'],
    ],
    [
      'the bps units are per second',
      [
        ...ladder('bps', 'bits a second', '123,000'),
        ...ladder('Bps', 'bytes a second', '123,000'),
        ...['10 Gbit ÷ 1 Gbps = 10 seconds', '600 Mbit ÷ 10 Mbps = 1 minute'],
      ],
      [
        ...['600 Kbit ÷ 10 Kbps = 60 minutes', '600 Mbit ÷ 10 Mbps = 60 hours'],
        ...['10 Tbit ÷ 1 Tbps = 10 days', '10 GB ÷ 1 GBps = 10 minutes'],
        ...['10 Tbps × 8 = 80 Gbps', '10 MBps × 8 = 80 GBps', '80 Mbps ÷ 8 = 10 MBps'],
      ],
    ],
    [
      'money',
      [
        ...['1,000 × $0.05 = $50', '2 × $12 + $24 = $48', '$36 ÷ $12 = 3'],
        ...['4 million tokens × $3 per million = $12', '500 GB × $0.02 per GB = $10'],
        '2,000,000 × $3 per million tokens = $6',
      ],
      [
        ...['1,000 × $0.05 = $500', '1,000 × $0.05 = 50', '1,000 × $0.05 = 50 GB'],
        ...['4 million tokens × $3 per million = $12 million'],
        ...['500 GB × $0.02 per GB = $10,000', '1,000 × 0.05 = $50'],
      ],
    ],
    [
      'dividing by a rate',
      [
        ...['6,000 Mbit ÷ 100 Mbit/s = 60 s', '600 GB ÷ 1 GB/s = 10 minutes'],
        ...['100 GB ÷ 10 GB a day = 10 days', '6,000 ÷ (2 × 50 a second) = 1 minute'],
        ...['50,000,000 emails ÷ 20,000 a second = 2,500 seconds'],
      ],
      [
        ...[
          '6,000 Mbit ÷ 100 Mbit/s = 60 minutes',
          '1,000 updates ÷ 50 a second = 20 ms',
        ],
        ...['600 Mbit ÷ 10 Mbit/s = 60 hours', '6,000 ÷ 100/second = 60 minutes'],
        ...['50,000,000 emails ÷ 20,000 a second = 2,500 hours'],
        ...['6,000 jobs ÷ 100 jobs per second = 60 minutes'],
        ...['6,000 requests ÷ 100 requests/s = 60 hours'],
        ...['600 GB ÷ 1 GB/sec = 600 minutes', '10 GB ÷ 200 MB a second = 50 minutes'],
        ...['6,000 ÷ (2 × 50 a second) = 60 minutes'],
      ],
    ],
    [
      'multiplying by a rate, or working one out',
      [
        ...['14,000 a second × 2 minutes = 1,680,000', '2 GB a day × 30 days = 60 GB'],
        ...['6 GB ÷ 1 minute = 100 MB/s', '6 Gbit ÷ 1 minute = 100 Mbps'],
        ...['600 ÷ 60 seconds = 10 per second', '8,640,000 ÷ 1 day = 100 a second'],
      ],
      [
        ...['14,000 a second × 2 minutes = 28,000', '2 GB a day × 30 days = 60 GB a day'],
        ...['6 GB ÷ 1 minute = 6 GB/s', '6 Gbit ÷ 1 minute = 6 Gbps'],
        ...['50,000,000 ÷ 60 minutes ≈ 833,000 a second'],
        ...['10,000,000 ÷ 24 hours ≈ 416,667 per second'],
        ...['600 requests ÷ 1 minute = 600 requests a second', '5 GB × 3 = 15 GB/s'],
      ],
    ],
    [
      'a rate over anything else is a word',
      ['64 bytes a line ÷ 8 bytes a price = 8', '10 KB/user × 50 users = 500 KB'],
      ['64 bytes a line ÷ 8 bytes a price = 80', '10 KB/user × 50 users = 500 MB'],
    ],
    [
      'a compound unit is its last part',
      [
        ...['720 core-seconds ÷ 4 cores = 180 s', '600 s × 2 cores = 1,200 core-seconds'],
        ...['3 GPU-hours × 2 = 360 GPU-minutes', '3,600 core-seconds × 2 = 2 core-hours'],
        '1.5 billion core-seconds a day ÷ 86,400 seconds a day ≈ 17,400 cores',
      ],
      [
        ...[
          '720 core-seconds ÷ 4 cores = 180 minutes',
          '720 core-seconds ÷ 4 cores = 180',
        ],
        ...['600 s × 2 cores = 1,200 core-hours', '3 GPU-hours × 2 = 6 GPU-minutes'],
      ],
    ],
    [
      'a written conversion is worth 1',
      [
        ...[
          '10 minutes × 60 seconds a minute = 600 seconds',
          '2 hours + 60 minutes = 3 hours',
        ],
        ...['2 days × 24 hours/day × 60 minutes/hour = 2,880 minutes'],
        ...['2 days × (24 hours/day × 60 minutes/hour) = 2,880 minutes'],
        ...['10,080 minutes ÷ 60 minutes an hour ÷ 24 hours a day = 7 days'],
        ...['600 GB ÷ 1 GB/s ÷ 60 seconds a minute = 10 minutes'],
        ...['8,640,000 a day ÷ 86,400 seconds a day = 100 a second'],
        ...['20 a second × 60 seconds a minute = 1,200 a minute'],
        ...[
          '5 years × 12 months a year = 60 months',
          '3 weeks × 7 days per week = 21 days',
        ],
        ...['6,000 Mbit ÷ 8 bits a byte = 750 MB', '750 MB × 8 bits a byte = 6,000 Mbit'],
      ],
      [
        ...['10 minutes × 60 seconds a minute = 700 seconds'],
        ...['2 days × 24 hours/day × 60 minutes/hour = 2,880 hours'],
        ...['2 days × (24 hours/day × 60 minutes/hour) = 2,880 seconds'],
        ...['10,080 minutes ÷ 60 minutes an hour ÷ 24 hours a day = 7 weeks'],
        ...['600 GB ÷ 1 GB/s ÷ 60 seconds a minute = 10 hours'],
        ...['2 hours + 60 minutes = 62 minutes', '6,000 Mbit ÷ 8 bits a byte = 750 Mbit'],
      ],
    ],
  ]);
});

describe('other ways to write a quantity (criterion 12)', () => {
  eachRule([
    [
      'spelled-out units in rates and conversions',
      [
        '10 gigabytes ÷ 1 gigabyte per second = 10 seconds',
        '2 megabytes a second × 3 = 6 MB/s',
        '5 milliseconds × 200 = 1 second',
        '40 megabits × 2 = 10 megabytes',
        '500 GB × $0.02 per gigabyte = $10',
        '5 microservices × 3 = 15 microservices', // a word that starts like a unit
      ],
      [
        '10 gigabytes ÷ 1 gigabyte per second = 10 minutes',
        '2 megabytes a second × 3 = 6 megabytes',
        '5 milliseconds × 200 = 10 seconds',
        '40 megabits × 2 = 80 megabytes',
        '500 GB × $0.02 per gigabyte = $100',
        '5 microservices × 3 = 15 microseconds',
      ],
    ],
    [
      'percent, per cent and a spaced %',
      [
        ...['200 × 5 percent = 10', '200 × 5 per cent = 10', '200 × 5 % = 10'],
        ...['1 ÷ 4 = 25 percent', '1 ÷ 4 = 25 per cent', '1 ÷ 4 = 25 %'],
        ...['2 GB × 50 percent = 1 GB', '100% − 0.5 percent = 99.5 per cent'],
        '33 ÷ 2,000 ≈ 2 percent', // 1.65%: rounds as 2% does
      ],
      [
        ...['200 × 5 percent = 100', '200 × 5 per cent = 1,000', '200 × 5 % = 1,000'],
        ...['1 ÷ 4 = 2.5 percent', '1 ÷ 4 = 0.25 per cent', '1 ÷ 4 = 0.25 %'],
        ...['2 GB × 50 percent = 1 MB', '200 × 5 per cent = 10 ms', '200 × 5 % = 10 GB'],
        '33 ÷ 2,000 ≈ 3 percent',
        '99.9 percent × 99.9 percent × 99.9 percent = 99.0 percent', // 99.7003%
      ],
    ],
    [
      'a percentage of a quantity',
      [
        '20% of 120,000 a second = 24,000 a second',
        '20% of 120,000 a second × 10 seconds = 240,000',
        '5 percent of 200 = 10',
        '50 per cent of 3 GB = 1.5 GB',
        '2 % of 500 = 10',
        '100 GB + 20% of 50 GB = 110 GB',
      ],
      [
        '20% of 120,000 a second = 2,400 a second',
        '20% of 120,000 a second = 24,000 a minute',
        '20% of 120,000 a second = 24,000',
        '20% of 120,000 a second × 10 seconds = 24,000',
        '5 percent of 200 = 100',
        '50 per cent of 3 GB = 1.5 MB',
        '2 % of 500 = 1,000',
        '100 GB + 20% of 50 GB = 170 GB',
      ],
    ],
    [
      'a percentage of a word is still a percentage',
      [
        '20% of users × 500 = 100',
        '500 users × 20% of them = 100 users',
        '10 GB × 5% of traffic = 500 MB',
        'For 5% of users, 24 × 20 = 480 orders.',
      ],
      [
        '20% of users × 500 = 1,000',
        '500 users × 20% of them = 10,000 users',
        '10 GB × 5% of traffic = 500 GB',
        'For 5% of users, 24 × 20 = 960 orders.',
      ],
    ],
    [
      'a duration in two units',
      [
        '1 minute 30 seconds × 2 = 3 minutes',
        '2 × 1 minute 30 seconds = 180 seconds',
        '45 seconds × 2 = 1 minute 30 seconds',
        '1 min 30 s × 2 = 180 s',
        '2 hours 15 minutes ÷ 3 = 45 minutes',
        '1 day 12 hours × 2 = 3 days',
        // One quantity, so all of it is divided by or taken away.
        '6,000 Mbit ÷ 1 minute 40 seconds = 60 Mbit/s',
        '10 minutes − 1 minute 30 seconds = 510 seconds',
      ],
      [
        '1 minute 30 seconds × 2 = 4 minutes',
        '1 minute 30 seconds × 2 = 3 hours',
        '1 minute 30 seconds × 2 = 2 minutes', // drops the 30 seconds
        '1 minute 30 seconds × 2 = 60 seconds', // drops the minute
        '2 × 1 minute 30 seconds = 180 minutes',
        '45 seconds × 2 = 1 minute 50 seconds',
        '45 seconds × 2 = 1 hour 30 minutes',
        '2 hours 15 minutes ÷ 3 = 45 seconds',
        '1 day 12 hours × 2 = 3 weeks',
        '6,000 Mbit ÷ 1 minute 40 seconds = 60 Gbit/s',
        '10 minutes − 1 minute 30 seconds = 570 seconds',
      ],
    ],
    [
      'two durations that are not one quantity',
      [
        'It waits 1 minute, then 30 seconds × 2 = 60 seconds.',
        'Within 1 hour it runs for 30 minutes × 2 = 60 minutes.',
        '1 minute + 30 seconds × 2 = 2 minutes',
      ],
      [
        // Each result is right only if the two are added first.
        'It waits 1 minute, then 30 seconds × 2 = 3 minutes.',
        'Within 1 hour it runs for 30 minutes × 2 = 3 hours.',
        '1 minute + 30 seconds × 2 = 3 minutes',
        '30 seconds 1 minute × 2 = 3 minutes', // the second unit is the larger
        '10 minutes 20 minutes × 2 = 60 minutes', // the same unit
        '5 minutes a day 30 seconds × 2 = 11 minutes a day', // the first is a rate
      ],
    ],
    [
      'an x straight after a number',
      ['3x 5 GB = 15 GB', '3x 5 GB + 1 GB = 16 GB', '2x 3x 4 GB = 24 GB', '3x 20 = 60'],
      [
        ...['3x 5 GB = 150 GB', '3x 5 GB = 15 MB', '3x 5 GB = 8 GB', '3x 5 GB = 5 GB'],
        ...['3x 5 GB + 1 GB = 18 GB', '2x 3x 4 GB = 12 GB', '3x 20 = 23'],
      ],
    ],
    [
      'an x after a number and before a word is not a sum',
      ['A cache is 3x faster, so 24 × 20 = 480 orders.'],
      ['A cache is 3x faster, so 24 × 20 = 1,440 orders.'], // 3 × 480
    ],
    [
      'a rate over a number',
      [
        '4 million tokens × $3 per 1 million tokens = $12',
        '2,000 tokens × $0.003 per 1,000 tokens = $0.006',
        '1,000 requests × $0.50 per 100 requests = $5',
        '$12 ÷ $3 per 1 million tokens = 4 million tokens',
        '$12 ÷ 4 million tokens = $3 per 1 million tokens',
      ],
      [
        '4 million tokens × $3 per 1 million tokens = $120',
        '4 million tokens × $3 per 1 million tokens = $12 million',
        '4 million tokens × $3 per 1 million tokens = 12 GB',
        '2,000 tokens × $0.003 per 1,000 tokens = $6',
        '1,000 requests × $0.50 per 100 requests = $500',
        '$12 ÷ $3 per 1 million tokens = 4 tokens',
        '$12 ÷ 4 million tokens = $3 per 1,000 tokens',
      ],
    ],
    [
      'a rate after a spaced slash',
      [
        '4 million tokens × $3 / million tokens = $12',
        '$12 ÷ 4 million tokens = $3 / million tokens',
        '500 GB × $0.02 / GB = $10',
        '6 GB / day × 2 days = 12 GB',
      ],
      [
        '4 million tokens × $3 / million tokens = $1.20',
        '4 million tokens × $3 / million tokens = $12 million',
        '4 million tokens × $3 / million tokens = 12 seconds',
        '$12 ÷ 4 million tokens = $30 / million tokens',
        '500 GB × $0.02 / GB = $10,000',
        '6 GB / day × 2 days = 12 MB',
        '6 GB / day × 2 days = 12 GB / day',
      ],
    ],
    [
      'a spaced slash before a number still divides',
      [
        ...['6 GB / 2 GB = 3', '6 GB / 2 days = 3 GB a day', '4 million / 2 million = 2'],
        '$12 / 4 million tokens = $3 per million tokens',
      ],
      [
        ...[
          '6 GB / 2 GB = 12',
          '6 GB / 2 days = 3 GB',
          '4 million / 2 million = 2 million',
        ],
        '$12 / 4 million tokens = $48 per million tokens',
      ],
    ],
    [
      'a rate over two units',
      [
        '500 GB × $0.02 per GB per month = $10 a month',
        '500 GB × $0.02 per GB per month × 3 months = $30',
        '$30 ÷ 500 GB ÷ 3 months = $0.02 per GB per month',
      ],
      [
        '500 GB × $0.02 per GB per month = $100 a month',
        '500 GB × $0.02 per GB per month = $10 a day',
        '500 GB × $0.02 per GB per month = $10',
        '500 GB × $0.02 per GB per month × 3 months = $300',
        '500 GB × $0.02 per GB per month × 3 months = $30 a month',
        '500 MB × $0.02 per GB per month × 3 months = $30',
        '$30 ÷ 500 GB ÷ 3 months = $0.02 per MB per month',
      ],
    ],
    [
      'a rate over a compound unit',
      [
        '10 GPU-hours × $2 a GPU-hour = $20',
        '30 GPU-minutes × $2 per GPU-hour = $1',
        '4 GPUs × 3 hours × $2 a GPU-hour = $24',
        '3 × $2 a GPU-hour = $6 a GPU-hour',
      ],
      [
        '10 GPU-hours × $2 a GPU-hour = $200',
        '10 GPU-hours × $2 a GPU-hour = 20',
        '10 GPU-hours × $2 a GPU-hour = $20 an hour',
        '10 GPU-minutes × $2 a GPU-hour = $20',
        '30 GPU-minutes × $2 per GPU-hour = $60',
        '3 × $2 a GPU-hour = $6 a GPU-minute',
      ],
    ],
    [
      'a rate over a noun is still a word',
      [
        ...['$2 a page × 3 pages = $6', '10 KB a page × 50 pages = 500 KB'],
        '10 KB per user × 50 users = 500 KB',
        '200 users × $5 per user per month = $1,000 a month',
      ],
      [
        ...['$2 a page × 3 pages = $60', '10 KB a page × 50 pages = 500 MB'],
        '10 KB per user × 50 users = 500 KB a second',
        '200 users × $5 per user per month = $1,000 a day',
        '200 users × $5 per user per month = $1,000',
      ],
    ],
    [
      'a duration in two units joined by "and"',
      [
        '1 hour and 30 minutes × 2 = 3 hours',
        '2 × 1 hour and 30 minutes = 180 minutes',
        '45 minutes × 2 = 1 hour and 30 minutes',
        '6,000 Mbit ÷ 1 minute and 40 seconds = 60 Mbit/s',
      ],
      [
        '1 hour and 30 minutes × 2 = 4 hours',
        '1 hour and 30 minutes × 2 = 3 days',
        '1 hour and 30 minutes × 2 = 2 hours', // drops the 30 minutes
        '1 hour and 30 minutes × 2 = 60 minutes', // drops the hour
        '2 × 1 hour and 30 minutes = 180 seconds',
        '45 minutes × 2 = 1 hour and 50 minutes',
        '45 minutes × 2 = 1 minute and 30 seconds',
        '6,000 Mbit ÷ 1 minute and 40 seconds = 60 Gbit/s',
      ],
    ],
    [
      'an "and" between two quantities that are not one',
      [
        '1 hour and 30 users × 2 = 60 users',
        '30 seconds and 1 minute × 2 = 2 minutes', // the second unit is the larger
        '10 minutes and 20 minutes × 2 = 40 minutes', // the same unit
        '5 minutes a day and 30 seconds × 2 = 60 seconds', // the first is a rate
        '1 hour and 30 minutes a day × 2 = 60 minutes a day', // the second is
      ],
      [
        '1 hour and 30 users × 2 = 120 users',
        '1 hour and 30 users × 2 = 3 hours',
        // Each result is right only if the two are added first.
        '30 seconds and 1 minute × 2 = 3 minutes',
        '10 minutes and 20 minutes × 2 = 60 minutes',
        '5 minutes a day and 30 seconds × 2 = 11 minutes a day',
        '1 hour and 30 minutes a day × 2 = 3 hours a day',
      ],
    ],
    [
      'a share of a noun, then a separate sum',
      [
        'For 20% of the users, 24 × 20 = 480 orders.',
        'About 20% of all requests are writes, so 24 × 20 = 480 writes.',
        '80% of its pages are cold; 24 × 20 = 480 are not.',
        '20% of its 3 replicas fail, so 24 × 20 = 480 orders.',
      ],
      [
        // the share taken of the sum's first number
        'For 20% of the users, 24 × 20 = 96 orders.',
        'About 20% of all requests are writes, so 24 × 20 = 96 writes.',
        '80% of its pages are cold; 24 × 20 = 384 are not.',
        '20% of its 3 replicas fail, so 24 × 20 = 288 orders.',
      ],
    ],
    [
      'a rate over 1K or 1M',
      [
        '2,000 tokens × $0.003 per 1K tokens = $0.006',
        '4 million tokens × $3 per 1M tokens = $12',
        '4 million tokens × $3 per 1K tokens = $12,000',
        '$12 ÷ 4 million tokens = $3 per 1M tokens',
      ],
      [
        '2,000 tokens × $0.003 per 1K tokens = $0.06',
        '2,000 tokens × $0.003 per 1K tokens = $6',
        '2,000 tokens × $0.003 per 1K tokens = 0.006 GB',
        '4 million tokens × $3 per 1M tokens = $120',
        '4 million tokens × $3 per 1M tokens = $12 million',
        '4 million tokens × $3 per 1M tokens = 12 seconds',
        '4 million tokens × $3 per 1K tokens = $12',
        '$12 ÷ 4 million tokens = $3 per 1K tokens',
      ],
    ],
    [
      'a rate over a number of seconds',
      [
        '300 clients × 2 requests every 10 seconds = 60 requests a second',
        '600 jobs every 10 seconds × 2 minutes = 7,200 jobs',
        '5 MB every 10 seconds × 1 minute = 30 MB',
        '120 MB ÷ 20 seconds = 60 MB every 10 seconds',
      ],
      [
        '300 clients × 2 requests every 10 seconds = 600 requests a second',
        '300 clients × 2 requests every 10 seconds = 60 requests a minute',
        '300 clients × 2 requests every 10 seconds = 60 requests',
        '600 jobs every 10 seconds × 2 minutes = 72,000 jobs',
        '600 jobs every 10 seconds × 2 minutes = 1,200 jobs',
        '5 MB every 10 seconds × 1 minute = 300 MB',
        '5 MB every 10 seconds × 1 minute = 30 GB',
        '120 MB ÷ 20 seconds = 6 MB every 10 seconds',
        '120 MB ÷ 20 seconds = 60 MB every 10 minutes',
      ],
    ],
    [
      'GB-months, and a rate over them',
      [
        '500 GB × 2 months = 1,000 GB-months',
        '500 GB-months × 2 = 1,000 GB-months',
        '500 GB-months × $0.02 per GB-month = $10',
        '500 GB × 3 months × $0.02 per GB-month = $30',
        '500 GB × $0.02 per GB-month = $10 a month',
        '$30 ÷ 1,500 GB-months = $0.02 per GB-month',
      ],
      [
        '500 GB × 2 months = 10,000 GB-months',
        '500 GB × 2 months = 1,000 TB-months',
        '500 GB × 2 months = 1,000 GB',
        '500 GB × 2 months = 1,000 months',
        '500 GB-months × $0.02 per GB-month = $100',
        '500 GB-months × $0.02 per GB-month = $10 a month',
        '500 MB-months × $0.02 per GB-month = $10',
        '500 GB × 3 months × $0.02 per GB-month = $10',
        '500 GB × $0.02 per GB-month = $10',
        '500 GB × $0.02 per GB-month = $10 a day',
        '$30 ÷ 1,500 GB-months = $0.02 per MB-month',
      ],
    ],
    [
      'a unit that only describes a count',
      [
        '60 one-minute counts × 8 bytes = 480 bytes',
        '24 × 60 one-minute counts = 1,440 counts',
        '60 one-minute counts ÷ 2 = 30 counts',
      ],
      [
        '60 one-minute counts × 8 bytes = 4,800 bytes',
        '60 one-minute counts × 8 bytes = 480 KB',
        '24 × 60 one-minute counts = 14,400 counts',
        '24 × 60 one-minute counts = 1,440 minutes',
        '60 one-minute counts ÷ 2 = 30 minutes',
      ],
    ],
  ]);

  it.each([
    ...['the', 'its', 'their', 'our', 'all', 'those', 'these'],
    ...['about', 'around', 'roughly', 'nearly'],
  ])('reads a share with "%s" before its number', (word) => {
    expectAllToPass([
      `20% of ${word} 500 a second = 100 a second`,
      `80% of ${word} 10 GB = 8 GB`,
      `20% of ${word} 500 a second × 10 seconds = 1,000`,
    ]);
    expectEachToFail([
      `20% of ${word} 500 a second = 1,000 a second`,
      `20% of ${word} 500 a second = 500 a second`, // drops the share
      `20% of ${word} 500 a second = 100 a minute`,
      `20% of ${word} 500 a second = 100`,
      `80% of ${word} 10 GB = 80 GB`,
      `80% of ${word} 10 GB = 10 GB`, // drops the share
      `80% of ${word} 10 GB = 8 MB`,
      `80% of ${word} 10 GB = 8 seconds`,
    ]);
  });

  it.each([
    '200 × 5 percent = 10 ms',
    '20% of 120,000 a second = 24,000',
    '1 minute 30 seconds × 2 = 180',
    '3x 5 GB = 15',
    '4 million tokens × $3 per 1 million tokens = 12',
    '4 million tokens × $3 / million tokens = 12',
    '500 GB × $0.02 per GB per month = $10',
    '10 GPU-hours × $2 a GPU-hour = 20',
    '20% of the 500 a second = 100',
    '1 hour and 30 minutes × 2 = 180',
    '2,000 tokens × $0.003 per 1K tokens = 0.006',
    '300 clients × 2 requests every 10 seconds = 60 requests',
    '500 GB × $0.02 per GB-month = $10',
    '60 one-minute counts ÷ 2 = 30 minutes',
    '7 ÷ 3 ≈ 2.33 GB',
  ])('fails %s with a message about units', (sum) => {
    expect(problems(sum)).toEqual([expect.stringMatching(/\bunits?\b/i)]);
  });
});

describe('amounts (criteria 2 and 3)', () => {
  it('fails the CS-01 line, naming both values, and passes the corrected one', () => {
    const line = (rate) =>
      `- **Reads:** 10,000,000 reads a day ÷ 86,400 seconds a day ≈ ${rate} a\n  second on average.`;
    const found = problems(line('1,160'));
    expect(found).toHaveLength(1);
    expect(found[0].startsWith(`${CASE}:${FIRST_LINE}:`)).toBe(true);
    expect(found[0]).toContain('115.7');
    expect(found[0]).toMatch(number('1,160'));
    expect(problems(line('116'))).toEqual([]);
  });

  // 24 × 20 = 480, and the same with MB.
  it.each([
    ['1.2', '576', '576 MB'],
    ['2', '960', '960 MB'],
    ['10', '4,800', '4.8 GB'],
    ['0.1', '48', '48 MB'],
    ['1,000', '480,000', '480 GB'],
    ['0.001', '0.48', '480 KB'],
  ])('fails a result wrong by ×%s, in prose and in code', (_factor, plain, unit) => {
    const sums = [`24 × 20 = ${plain}`, `24 × 20 MB = ${unit}`];
    expectEachToFail(sums);
    expect(problems(fence('', ...sums))).toHaveLength(2);
  });

  it('passes a chain whose every step is right', () => {
    expectAllToPass([
      '1,000 × 10 = 10,000 ÷ 4 = 2,500',
      '2 × 500 = 1,000 × 3 = 3,000 ÷ 7 ≈ 429',
      '1,000,000 events × 250 B = 250 MB ÷ 10 seconds = 25 MB/s',
      '30 × 2,000 MB = 60,000 MB = 60 GB',
    ]);
  });

  it.each([
    ['first', '1,000 × 10 = 12,000 ÷ 4 = 3,000', '10,000'],
    ['middle', '2 × 500 = 1,000 × 3 = 4,000 ÷ 2 = 2,000', '3,000'],
    ['last', '1,000 × 10 = 10,000 ÷ 4 = 3,000', '2,500'],
  ])('fails a wrong %s step of a chain, and only that step', (_step, chain, right) => {
    const found = problems(chain);
    expect(found).toHaveLength(1);
    // The recalculated value, with or without its comma.
    expect(found[0].replaceAll(',', '')).toMatch(number(right.replace(',', '')));
  });

  it('fails a wrong unit in a step of a chain, and only that step', () => {
    expectEachToFail(['1,000,000 events × 250 B = 250 GB ÷ 10 seconds = 25 GB/s']);
  });

  // Every step's result is the number straight after its sign, so a step that
  // goes on to restate its sum fails, though what follows is right.
  it('fails a step whose result is restated by the next operation', () => {
    expectAllToPass(['7 ÷ 3 ≈ 2.33', '2 × 3 = 6 × 4 = 24', '6 GB ÷ 3 = 2 GB']);
    expectEachToFail([
      '(3 + 4) ÷ 3 = 7 ÷ 3 ≈ 2.33',
      '2 × 3 × 4 = 6 × 4 = 24',
      '24 × 20 = 48 × 10 = 480',
      '(2 GB + 4 GB) ÷ 3 = 6 GB ÷ 3 = 2 GB',
      '(1 hour + 30 minutes) × 2 = 90 minutes × 2 = 3 hours',
      // restated wrongly as well
      '(3 + 4) ÷ 3 = 8 ÷ 3 ≈ 2.67',
      '(3 + 4) ÷ 3 = 7 ÷ 4 = 1.75',
      '24 × 20 = 96 × 10 = 960',
      '(2 GB + 4 GB) ÷ 3 = 6 MB ÷ 3 = 2 MB',
      '(1 hour + 30 minutes) × 2 = 90 seconds × 2 = 3 minutes',
    ]);
  });

  it.each([
    '(3 + 4) ÷ 3 = 7 ÷ 3 ≈ 2.53',
    '2 × 3 × 4 = 6 × 4 = 28',
    '(2 GB + 4 GB) ÷ 3 = 6 GB ÷ 3 = 2 MB',
    '(1 hour + 30 minutes) × 2 = 90 minutes × 2 = 3 minutes',
  ])('fails both steps of %s', (chain) => {
    expect(problems(chain)).toHaveLength(2);
  });

  // 50,000,000 a day is 578.7 a second.
  const DAILY = '50,000,000 a day ÷ 86,400 seconds a day ≈';

  // Each wrong average is followed by a step that is right for it. In the first
  // group that step also leads back to 580, which must not excuse the average.
  // [factor, the wrong average, the next operation, its result, the right one]
  const WRONG_AVERAGES = [
    ['0.1', '58', '× 10', '580', '5,800'],
    ['0.01', '5.8', '× 100', '580', '58,000'],
    ['0.2', '116', '× 5', '580', '2,900'],
    ['0.5', '290', '× 2', '580', '1,160'],
    ['2', '1,160', '÷ 2', '580', '290'],
    ['10', '5,800', '÷ 10', '580', '58'],
    ['1,000', '580,000', '÷ 1,000', '580', '0.58'],

    ['0.1', '58', '× 3', '174', '1,740'],
    ['1.2', '696', '× 10', '6,960', '5,800'],
    ['2', '1,160', '× 10', '11,600', '5,800'],
    ['10', '5,800', '× 10', '58,000', '5,800'],
  ];
  // [how the average joins the next operation, the text between them]
  const JOINS = [
    ['a comma', ', '],
    ['"and"', ' and '],
    ['a semicolon', '; '],
    ['words', ' on average at peak '],
    ['words and a comma', ' on average, '],
    ['nothing', ' '],
  ];

  it.each(JOINS)(
    'fails a wrong average that the next step follows from, joined by %s',
    (_label, join) => {
      const chain = (average, next, result) =>
        `${DAILY} ${average} a second${join}${next} = ${result} a second`;
      const right = WRONG_AVERAGES.map(([, , next, , peak]) => chain('580', next, peak));
      const wrong = WRONG_AVERAGES.map(([, average, next, result]) =>
        chain(average, next, result),
      );
      expectAllToPass(right);
      expectEachToFail(wrong);
      expect(problems(fence('', ...right))).toEqual([]);
      // One problem a line, naming the right average and the page's.
      const found = problems(fence('', ...wrong));
      expect(found).toHaveLength(wrong.length);
      found.forEach((problem, i) => {
        expect(problem.startsWith(`${CASE}:${FIRST_LINE + 1 + i}:`)).toBe(true);
        expect(problem).toContain('578.7');
        expect(problem).toMatch(number(WRONG_AVERAGES[i][1]));
      });
    },
  );

  it('fails a wrong average whose next step is on the next code line', () => {
    const chain = (average, peak) =>
      fence('', `${DAILY} ${average} a second`, `  × 10 = ${peak} a second`);
    expect(problems(chain('580', '5,800'))).toEqual([]);
    expect(problems(chain('58', '580'))).toEqual([expect.stringContaining('578.7')]);
  });

  it('fails a wrong middle result that the rest of a longer chain follows from', () => {
    expectAllToPass([
      `${DAILY} 580 a second, × 10 = 5,800 a second, × 2 KB = 11.6 MB a second`,
      '2 × 500 = 1,000 × 3 = 3,000 × 10 = 30,000',
      '1,000,000 events × 250 B = 250 MB × 1,000 = 250 GB',
    ]);
    expectEachToFail([
      `${DAILY} 58 a second, × 10 = 580 a second, × 2 KB = 1.16 MB a second`,
      '2 × 500 = 1,000 × 3 = 300 × 10 = 3,000',
      '1,000,000 events × 250 B = 250 KB × 1,000 = 250 MB', // the wrong unit
    ]);
  });
});

describe('missing units (criterion 7)', () => {
  const MISSING = [
    // on the left, with a unit on the result
    ...['40 million ÷ 86,400 ≈ 463 a second', '50 + 10 = 60 ms', '3 × 4 = 12 hours'],
    ...['24 × 20 = 480 MB', '2 a second × 5 = 10 minutes'],
    // on the result
    ...['10 minutes × 3 = 30', '1 hour + 30 minutes = 31'],
    // on a rate, or on a conversion
    ...['8 TB × 30 days = 240 TB', '7 days × 24 hours = 168 hours'],
    ...['10 minutes × 60 = 600 seconds', '600 seconds ÷ 60 = 10 minutes'],
    ...['48 hours ÷ 24 = 2 days', '2 days × 24 × 60 = 2,880 minutes'],
    ...['20 a second × 60 = 1,200 a minute', '6,000 Mbit ÷ 8 = 750 MB'],
    // on seconds in an hour or a day, though both sides are plain numbers
    ...['500,000,000 ÷ 86,400 ≈ 6,000', '1,000 × 3,600 = 3,600,000'],
    // on one side of a + or −, or the two sides differ
    ...['5 GB + 3 minutes = 8 GB', '5 GB + 3 = 8 GB', '5 GB − 3 = 2 GB'],
  ];

  it.each(MISSING)('fails %s with a message about units', (sum) => {
    expect(problems(sum)).toEqual([expect.stringMatching(/\bunits?\b/i)]);
  });

  it.each([
    '24 × 20 = 960',
    '10 minutes × 2 = 30 minutes',
    '2 hours + 60 minutes = 62 minutes',
    '14,000 a second × 2 minutes = 28,000',
  ])('does not call the wrong amount in %s a units problem', (sum) => {
    expect(problems(sum)).toEqual([expect.not.stringMatching(/\bunits?\b/i)]);
  });

  // The sums that fail here come out right on their own terms: 3,600 seconds a
  // day would be worth 1/24. Only the number and its units give them away.
  it.each([
    '8,640,000 a day ÷ 3,600 seconds a day = 2,400 a second',
    '2 days × 3,600 seconds/day = 7,200 seconds',
    '2 hours × 86,400 seconds an hour = 172,800 seconds',
    '3 hours × 1,440 minutes an hour = 4,320 minutes',
  ])('fails the wrong conversion in %s with a message about units', (sum) => {
    expect(problems(sum)).toEqual([expect.stringMatching(/\bunits?\b/i)]);
  });

  it('passes 1,440, 3,600 and 86,400 as right conversions, counts and results', () => {
    expectAllToPass([
      '2 days × 1,440 minutes a day = 2,880 minutes',
      '2 hours × 3,600 seconds an hour = 7,200 seconds',
      '172,800 seconds ÷ 86,400 seconds/day = 2 days',
      // with a noun, or a time unit on one side only
      '1,440 photos ÷ 3 = 480 photos',
      '3,600 photos × 2 = 7,200 photos',
      '86,400 readings × 10 KB = 864 MB',
      '3,600 requests a second × 2 seconds = 7,200 requests',
      // as the result
      '24 × 60 = 1,440',
      '60 × 60 = 3,600',
      '43,200 × 2 = 86,400',
    ]);
  });

  it('still checks the amount of 1,440, 3,600 and 86,400 as counts and results', () => {
    expectEachToFail([
      '1,440 photos ÷ 3 = 48 photos',
      '3,600 photos × 2 = 72,000 photos',
      '86,400 readings × 10 KB = 864 GB',
      '24 × 50 = 1,440',
      '60 × 50 = 3,600',
      '43,200 × 3 = 86,400',
    ]);
  });

  // The sums name their units another way, so quoting one isn't enough.
  it.each([
    ['3 × 4 GB = 12 minutes', /data|byte/i, /time|second/i],
    ['3 × $4 = 12 GB', /money|dollar/i, /data|byte/i],
    ['5 GB + 3 minutes = 8 GB', /data|byte/i, /time|second/i],
  ])('names both kinds for %s', (sum, one, other) => {
    const [found] = problems(sum);
    expect(found).toMatch(one);
    expect(found).toMatch(other);
  });

  // Wrong sums from the first version, whose bare conversion numbers also hide
  // a wrong unit or amount. Whichever fault is named, they fail.
  it('fails a sum that is wrong as well', () => {
    expectEachToFail([
      '50 + 10 = 70 ms',
      '10 minutes × 60 = 600 hours',
      '48 hours × 24 = 1,152 days',
      '90 minutes ÷ 60 = 1.5 seconds',
      '7 days × 24 hours = 168 days',
      '7 days × 24 hours × 60 minutes = 10,080 hours',
      '2 days × (24 × 60) = 2,880 seconds',
      '10,080 minutes ÷ (24 × 60) = 7 weeks',
      '7 days × 24 ÷ 60 = 2.8 minutes',
      '600 GB ÷ 1 GB/s ÷ 60 = 10 hours',
      '600 GB ÷ 1 GB/s × 60 = 36,000 minutes',
      '8,640,000 ÷ 1 day ÷ 3,600 = 2,400 a second',
    ]);
  });
});

// A written conversion is worth 1, so multiplying and dividing by it give the
// same amount. Only the units, cancelled as written, tell the two apart.
describe('conversions the wrong way round (criterion 13)', () => {
  // In these sums [×] or [÷] marks the sign before a written conversion, the
  // right way round.
  const right = (sum) => sum.replace(/[[\]]/g, '');
  /** The sum with one, some and all of its marked signs turned round. */
  const wrongWays = (sum) => {
    const [first, ...rest] = sum.split(/\[([×÷])\]/);
    let ways = [first];
    for (let i = 0; i < rest.length; i += 2) {
      const [sign, text] = [rest[i], rest[i + 1]];
      const other = sign === '×' ? '÷' : '×';
      ways = ways.flatMap((way) => [way + sign + text, way + other + text]);
    }
    return ways.filter((way) => way !== right(sum));
  };
  /** Expects one problem per text, on its line, naming the wrong direction. */
  const expectWrongWay = (texts) => {
    expectEachToFail(texts);
    const found = problems(paragraphs(texts));
    expect(texts.filter((_text, i) => !/wrong way/i.test(found[i]))).toEqual([]);
  };

  // [how many, the smaller unit, the larger, three of the larger in the smaller]
  const TIME_STEPS = [
    ['1,000', 'millisecond', 'second', '3,000'],
    ['60', 'second', 'minute', '180'],
    ['60', 'minute', 'hour', '180'],
    ['24', 'hour', 'day', '72'],
    ['7', 'day', 'week', '21'],
    ['30', 'day', 'month', '90'],
    ['365', 'day', 'year', '1,095'],
    // more than one step at once
    ['3,600', 'second', 'hour', '10,800'],
    ['1,440', 'minute', 'day', '4,320'],
    ['86,400', 'second', 'day', '259,200'],
  ];
  const TIME = TIME_STEPS.flatMap(([count, small, large, three]) => {
    const conversion = `${count} ${small}s per ${large}`;
    return [
      `${three} ${small}s [÷] ${conversion} = 3 ${large}s`,
      `3 ${large}s [×] ${conversion} = ${three} ${small}s`,
      `3 per ${small} [×] ${conversion} = ${three} per ${large}`,
      `${three} per ${large} [÷] ${conversion} = 3 per ${small}`,
    ];
  });

  // [what it converts, the sums]
  const CONVERSIONS = [
    ['time, on a duration and on a rate', TIME],
    [
      'time, in other spellings',
      [
        '10 min [×] 60 s a minute = 600 s',
        '2 days [×] 24 hours/day = 48 hours',
        '1,000,000,000 a day [÷] 86,400 s a day ≈ 12,000 a second', // 11,574
        '10,000,000 reads a day [÷] 86,400 seconds a day ≈ 116 a second',
        '600 GB ÷ 1 GB/s [÷] 60 seconds a minute = 10 minutes',
        '6 GB ÷ 1 minute [÷] 60 seconds a minute = 100 MB/s',
        '7,200 core-seconds [÷] 3,600 seconds an hour = 2 core-hours',
      ],
    ],
    [
      'bits and bytes',
      [
        '6,000 Mbit [÷] 8 bits a byte = 750 MB',
        '750 MB [×] 8 bits a byte = 6,000 Mbit',
        '64 bits [÷] 8 bits a byte = 8 bytes',
        '16 gigabits [÷] 8 bits a byte = 2 gigabytes',
        '100 MB/s [×] 8 bits a byte = 800 Mbit/s',
        '1 Gbps [÷] 8 bits a byte = 125 MB/s',
        '500 requests a second × 20 KB [×] 8 bits a byte = 80 Mbit/s',
      ],
    ],
    [
      'bits and bytes, with another prefix on each side',
      [
        '6,000 Mbit [÷] 8 bits a byte = 0.75 GB',
        '48 Gbit [÷] 8 bits a byte = 6,000 MB',
        '4,000 Kbit [÷] 8 bits/byte = 0.5 MB',
        '750 MB [×] 8 bits a byte = 6 Gbit',
        '2 TB [×] 8 bits per byte = 16,000 Gbit',
        '2 KiB [×] 8 bits a byte = 16,384 bits',
      ],
    ],
    [
      'prefixes',
      [
        '2,500 ms [÷] 1,000 ms a second = 2.5 seconds',
        '2.5 seconds [×] 1,000 ms a second = 2,500 ms',
        '3,000 µs [÷] 1,000 µs a ms = 3 ms',
        '1,000 requests × 50 ms [÷] 1,000 ms a second = 50 seconds',
        '5,000 MB [÷] 1,000 MB a GB = 5 GB',
        '5 GB [×] 1,000 MB a GB = 5,000 MB',
        '3,000 KB [÷] 1,000 KB per MB = 3 MB',
        '4 TB [×] 1,000 GB per TB = 4,000 GB',
        '5,000 Mbit [÷] 1,000 Mbit a Gbit = 5 Gbit',
        '2,048 MiB [÷] 1,024 MiB a GiB = 2 GiB',
        '3 MiB [×] 1,024 KiB a MiB = 3,072 KiB',
        '3,000 MB/s [÷] 1,000 MB a GB = 3 GB/s',
      ],
    ],
    [
      // The `m` of `ms` must not cancel the `M` of `MB`.
      'time prefixes beside data prefixes',
      [
        '50 MB [×] 1,000 ms a second ÷ 1 GB/s = 50 ms',
        '200 KB ÷ 100 MB/s [×] 1,000 ms a second = 2 ms',
        '10 KB [×] 8 bits a byte ÷ 1 Gbps [×] 1,000,000 µs a second = 80 µs',
        '100 MB [×] 8 bits a byte ÷ 1 Gbps [×] 1,000 ms a second = 800 ms',
        '1 Gbps × 50 ms [÷] 1,000 ms a second [÷] 8 bits a byte = 6.25 MB',
        '1 GB/s × 5 ms [÷] 1,000 ms a second = 5 MB',
        '64 KB [×] 8 bits a byte ÷ 100 ms [×] 1,000 ms a second = 5.12 Mbit/s',
      ],
    ],
    [
      'money rates',
      [
        '$51,000 a day [×] 365 days a year ≈ $18.6 million a year', // 18.615
        '$18.6 million a year [÷] 365 days a year ≈ $51,000 a day', // 50,959
        '$2 an hour [×] 24 hours a day = $48 a day',
        '$720 a month [÷] 30 days a month = $24 a day',
        '$0.02 per GB [×] 1,000 GB a TB = $20 per TB',
      ],
    ],
    [
      'two conversions',
      [
        '2 days [×] 24 hours a day [×] 60 minutes an hour = 2,880 minutes',
        '10,080 minutes [÷] 60 minutes an hour [÷] 24 hours a day = 7 days',
        '1,000,000,000 a day [÷] 24 hours a day [÷] 3,600 seconds an hour ≈ 11,600 a second',
        '1,000,000 ms [÷] 1,000 ms a second [÷] 60 seconds a minute ≈ 16.7 minutes',
        '6,000 Mbit [÷] 8 bits a byte [÷] 1,000 MB a GB = 0.75 GB',
        '5 GB [×] 1,000 MB a GB [×] 8 bits a byte = 40,000 Mbit',
        // of two kinds, one multiplied and one divided
        '100 Mbit/s [÷] 8 bits a byte [×] 86,400 seconds a day = 1.08 TB a day',
        '8 TB a day [×] 8 bits a byte [÷] 86,400 seconds a day ≈ 741 Mbit/s',
      ],
    ],
    [
      'three conversions',
      [
        '2 days [×] 24 hours a day [×] 60 minutes an hour [×] 60 seconds a minute = 172,800 seconds',
        '172,800 seconds [÷] 60 seconds a minute [÷] 60 minutes an hour [÷] 24 hours a day = 2 days',
        '100 Mbit/s [÷] 8 bits a byte [×] 86,400 seconds a day [×] 30 days a month = 32.4 TB a month',
        '$0.001 a second [×] 60 seconds a minute [×] 60 minutes an hour [×] 24 hours a day = $86.40 a day',
      ],
    ],
    [
      'a conversion in or beside parentheses',
      [
        '2 days [×] (24 hours/day [×] 60 minutes/hour) = 2,880 minutes',
        '172,800 seconds [÷] (60 seconds a minute [×] 60 minutes an hour [×] 24 hours a day) = 2 days',
        '2 × (3 days [×] 24 hours a day) = 144 hours',
        '(6,000 Mbit + 2,000 Mbit) [÷] 8 bits a byte = 1,000 MB',
        '(3 GB [×] 8 bits a byte) ÷ 1 Gbit/s = 24 seconds',
        '6,000 Mbit ÷ (100 MB/s [×] 8 bits a byte) = 7.5 seconds',
        '10 minutes + (120 seconds [÷] 60 seconds a minute) = 12 minutes',
        '(2 days [×] 24 hours a day) + 2 hours = 50 hours',
        '2 hours + (2 days [×] 24 hours a day) = 50 hours',
        '10 minutes + 120 seconds [÷] 60 seconds a minute = 12 minutes',
        '10 minutes − 120 seconds [÷] 60 seconds a minute = 8 minutes',
      ],
    ],
    [
      'conversions in several parts of a + or −',
      [
        '(2 days [×] 24 hours a day) + (120 minutes [÷] 60 minutes an hour) = 50 hours',
        '120 seconds [÷] 60 seconds a minute + 3 hours [×] 60 minutes an hour = 182 minutes',
        '(3 days [×] 24 hours a day) − (120 minutes [÷] 60 minutes an hour) = 70 hours',
        '800 Mbit [÷] 8 bits a byte + 2 GB [×] 1,000 MB a GB = 2,100 MB',
        // in the third part, and in the second and third
        '1 hour + 2 hours + (120 minutes [÷] 60 minutes an hour) = 5 hours',
        '1 hour + (1 day [×] 24 hours a day) + (120 minutes [÷] 60 minutes an hour) = 27 hours',
      ],
    ],
    [
      'conversions close to 1 but not exactly',
      [
        '60 months [÷] 12 months a year = 5 years',
        '5 years [×] 12 months a year = 60 months',
        '$100 a month [×] 12 months a year = $1,200 a year',
        '104 weeks [÷] 52 weeks a year = 2 years',
        '2 years [×] 52 weeks a year = 104 weeks',
        '1,000 a second [×] 2,600,000 seconds a month = 2.6 billion a month',
        '2.6 billion a month [÷] 2,600,000 seconds a month = 1,000 a second',
      ],
    ],
    [
      // One marked step each, so only that step fails.
      'a step of a chain',
      [
        '6,000 Mbit [÷] 8 bits a byte = 750 MB × 2 = 1,500 MB',
        '1,000,000 events × 250 B = 250 MB [×] 8 bits a byte = 2,000 Mbit ÷ 10 seconds = 200 Mbit/s',
        '600 GB ÷ 1 GB/s = 600 seconds [÷] 60 seconds a minute = 10 minutes × 3 = 30 minutes',
        '50,000,000 a day [÷] 86,400 seconds a day ≈ 580 a second, × 10 = 5,800 a second',
        '2 days × 3 = 6 days [×] 24 hours a day = 144 hours',
      ],
    ],
    [
      'a sum among prose',
      [
        'It sends 1,000,000,000 messages a day [÷] 86,400 seconds a day ≈ 12,000 a second on average.',
        'A 6,000 Mbit file [÷] 8 bits a byte = about 750 MB, which fits in memory.',
        'A server costs $2 an hour [×] 24 hours a day = $48 a day in all.',
      ],
    ],
    [
      'one step written and another not',
      [
        '100 Mbit/s [×] 86,400 seconds a day = 1.08 TB a day',
        '1 TB a day [÷] 86,400 seconds a day ≈ 93 Mbit/s', // 92.6
        '2 days [×] 24 hours a day = 2,880 minutes',
      ],
    ],
  ];

  it.each(CONVERSIONS)('%s: passes the right way round', (_label, sums) => {
    expectAllToPass(sums.map(right));
    expect(problems(fence('', ...sums.map(right)))).toEqual([]);
  });

  it.each(CONVERSIONS)('%s: fails the wrong way round', (_label, sums) =>
    expectWrongWay(sums.flatMap(wrongWays)),
  );

  it.each(CONVERSIONS)('%s: fails the wrong way round in code', (_label, sums) => {
    const wrong = sums.flatMap(wrongWays);
    const found = problems(fence('', ...wrong));
    expect(found).toHaveLength(wrong.length);
    found.forEach((problem, i) => {
      expect(problem.startsWith(`${CASE}:${FIRST_LINE + 1 + i}:`), wrong[i]).toBe(true);
      expect(problem, wrong[i]).toMatch(/wrong way/i);
    });
  });

  it('fails the sums that criterion 13 names', () => {
    expectWrongWay([
      '6,000 Mbit × 8 bits a byte = 750 MB',
      '1,000,000,000 a day × 86,400 s a day ≈ 12,000 a second',
      '10 min ÷ 60 s a minute = 600 s',
      '2 days ÷ 24 hours a day ÷ 60 minutes an hour = 2,880 minutes',
      '$51,000 a day ÷ 365 days a year ≈ $18.6 million a year',
    ]);
  });

  it('reads past markdown around a sum', () => {
    const sum = '- **Cost:** $2 an hour [×] 24 hours a day = **$48 a day** in all.';
    expectAllToPass([right(sum)]);
    expectWrongWay(wrongWays(sum));
  });

  it('reads a conversion written before the quantity', () => {
    expectAllToPass([
      '8 bits a byte × 750 MB = 6,000 Mbit',
      '60 seconds a minute × 10 minutes = 600 seconds',
    ]);
    expectWrongWay([
      '8 bits a byte × 6,000 Mbit = 750 MB',
      '60 seconds a minute × 600 seconds = 10 minutes',
    ]);
  });

  it('reads a conversion on its own code line', () => {
    const lines = (sign) =>
      fence('text', '6,000 Mbit', `  ${sign} 8 bits a byte`, '  = 750 MB');
    expect(problems(lines('÷'))).toEqual([]);
    const found = problems(lines('×'));
    expect(found).toEqual([expect.stringMatching(/wrong way/i)]);
    expect(found[0].startsWith(`${CASE}:${FIRST_LINE + 1}:`)).toBe(true);
  });

  it('fails a conversion that is not needed', () => {
    expectEachToFail([
      '5 GB × 8 bits a byte = 5 GB',
      '5 GB ÷ 8 bits a byte = 5 GB',
      '5 GB × 1,000 MB a GB = 5 GB',
      '10 minutes × 60 seconds a minute = 10 minutes',
      '10 minutes ÷ 60 seconds a minute = 10 minutes',
      '3 a second × 60 seconds a minute = 3 a second',
      '$5 × 24 hours a day = $5',
      '24 × 20 × 60 seconds a minute = 480',
      // needed, then one that isn't
      '2 days × 24 hours a day × 60 minutes an hour = 48 hours',
      '6,000 Mbit ÷ 8 bits a byte × 60 seconds a minute = 750 MB',
      '20 TB × 1,000 GB a TB ÷ 40 servers = 0.5 TB',
    ]);
  });

  it('passes a sum that converts without writing the step', () => {
    expectAllToPass([
      '14,000 a second × 2 minutes = 1,680,000',
      '90 minutes × 2 = 3 hours',
      '600 GB ÷ 1 GB/s = 10 minutes',
      '100 Mbit/s × 1 day = 1.08 TB',
      '2 GB a day × 30 days = 60 GB',
    ]);
  });

  it('passes a written conversion beside unwritten ones', () => {
    expectAllToPass([
      '1 week × 24 hours a day ÷ 5 minutes = 2,016', // 168 hours × 12
      '3 months × 24 hours a day ÷ 15 minutes = 8,640', // 90 days × 96
      '2 a minute × 24 hours a day × 1 month = 86,400', // 2,880 a day × 30
      '100 a second × 1 KB × 30 days a month × 5 years ≈ 15.8 TB', // 15.768
      '2 hours × 60 minutes an hour + 30 minutes = 2.5 hours',
    ]);
  });

  it('passes a real rate, which is not a conversion', () => {
    expectAllToPass([
      '5 days × 9 hours a day = 45 hours',
      '45 hours ÷ 9 hours a day = 5 days',
      '4 hours × 30 minutes an hour = 2 hours',
      '2 hours ÷ 30 minutes an hour = 4 hours',
      '10 GB × 500 MB a GB = 5 GB', // compressed to half
      '$40 an hour × 8 hours a day = $320 a day',
    ]);
  });

  it('passes a conversion that is close to 1 but not exactly', () => {
    expectAllToPass([
      '5 years × 12 months a year = 60 months',
      '60 months ÷ 12 months a year = 5 years',
      '$100 a month × 12 months a year = $1,200 a year',
      '2 years × 52 weeks a year = 104 weeks',
      '104 weeks ÷ 52 weeks a year = 2 years',
      '1,000 a second × 2,600,000 seconds a month = 2.6 billion a month',
      '2.6 billion a month ÷ 2,600,000 seconds a month = 1,000 a second',
      '2 months × 31 days a month = 62 days',
    ]);
  });
});

describe('rounding (criterion 8)', () => {
  it('passes a result within 1%, or within half of its last written digit', () => {
    expectAllToPass([
      '50,000 ÷ 3 ≈ 16,700', // 16,667
      '1,000 ÷ 3 ≈ 335', // 333.3: 0.5% off, past half a digit
      '20 ÷ 3 ≈ 7', // 6.67: 5% off, within half a digit
      '1,157 × 1 ≈ 1,200', // 3.7% off, within half of a hundred
      '33 ÷ 2,000 ≈ 2%', // 1.65%: a small percentage has no 10% cap
      '99.9% × 99.9% × 99.9% = 99.7%', // 99.7003%
      '100% − 10.2% = 89%', // 89.8%: under 90%, so the 1% still applies
      '100% − 9.8% = 90%', // 90.2%
      '99.9% × 99.9% = 100%', // 99.8001%
    ]);
  });

  it('fails a result past both, or more than 10% off', () => {
    expectEachToFail([
      '1,157 × 1 ≈ 1,000', // within half of a thousand, but 13.6% off
      '1,157 × 1 ≈ 1,100', // 4.9% off, past half of a hundred
      '100 ÷ 3 ≈ 35', // 5% off, past half a digit
      '33 ÷ 2,000 ≈ 3%', // 1.65%: past half a digit
    ]);
  });

  it('gives a percentage from 90% only half of its last digit, zeros counted', () => {
    expectEachToFail([
      '99.9% × 99.9% × 99.9% = 99.0%', // 99.7003%
      '100% − 0.1% = 99%', // 99.9%
      '100% − 8.2% = 91%', // 91.8%
      '100% − 9.2% = 90%', // 90.8%
      '100% − 0.8% = 100%', // 99.2%
      '99.9% × 99.9% = 100.0%', // 99.8001%, past half of 0.1
    ]);
  });
});

describe('unreadable sums and exceptions (criterion 10)', () => {
  const SERIES = '4^0 + … + 4^14 = 357,913,941';
  const CLOCK = '10:00 + 5 = 10:05';
  const exception = (text, file = CASE) => ({ file, text, reason: 'Not arithmetic.' });
  /** A problem's wording: its letters, without the file. The sums here have none. */
  const wording = (problem) =>
    problem
      .replace(CASE, '')
      .replace(/[^a-z]+/gi, ' ')
      .trim();

  it.each([SERIES, CLOCK])('fails %s, worded unlike the other problems', (text) => {
    const found = problems(text);
    expect(found).toHaveLength(1);
    expect(found[0].startsWith(`${CASE}:${FIRST_LINE}:`)).toBe(true);
    const others = problems(paragraphs(['24 × 20 = 960', '24 × 20 = $480']));
    expect(others).toHaveLength(2);
    expect(others.map(wording)).not.toContain(wording(found[0]));
  });

  it.each([SERIES, CLOCK])('passes %s with a matching exception', (text) => {
    expect(problems(text, { exceptions: [exception(text)] })).toEqual([]);
  });

  it('applies an exception only to its own file', () => {
    const page = `${FRONTMATTER}${SERIES}\n`;
    const found = sumProblems(repoWith({ [CASE]: page, [TOPIC]: page }), [
      exception(SERIES),
    ]);
    expect(found).toEqual([expect.stringMatching(/^src\/content\/alpha\/topic\.md:7:/)]);
  });

  it.each([
    ['whose text is gone', 'No sums here.', SERIES],
    ['whose sum passes', '24 × 20 = 480', '24 × 20 = 480'],
  ])('fails an exception %s, by name', (_label, body, text) => {
    const found = problems(body, { exceptions: [exception(text)] });
    expect(found).toHaveLength(1);
    expect(found[0].startsWith(`${CASE}:`)).toBe(true);
    expect(found[0]).toContain(text);
  });

  it('gives every real exception a file, a text and a reason', () => {
    for (const entry of EXCEPTIONS) {
      expect(entry).toEqual({
        file: expect.stringMatching(/^src\/.+\.md$/),
        text: expect.stringMatching(/\S/),
        reason: expect.stringMatching(/\S/),
      });
    }
  });
});

describe('the real repository (criterion 11)', () => {
  it('has no problems', () => {
    expect(sumProblems()).toEqual([]);
  });

  it('exits 0 and prints how many sums it checked, run as a script', () => {
    const result = spawnSync(process.execPath, [resolve('scripts/check-sums.mjs')], {
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    // The catalog alone holds over 100, so fewer means pages went unread.
    const count = Number(/\d[\d,]*/.exec(result.stdout)?.[0].replaceAll(',', ''));
    expect(count).toBeGreaterThan(100);
  });
});
