#!/usr/bin/env node
// Recalculates every sum the published pages write out, and fails on one that
// is wrong or that it can't read (docs/specs/arithmetic-check.md). Reviewers
// miss a rate ten times too high; this doesn't.
//
// It reads src/content/**/*.md and src/system-design/case-studies/*.md: each
// paragraph (list items included), heading and table cell, inline code
// included, and each line of a code block with no language or `text`. A code
// line carries on the one before when it starts with `= ≈ × ÷ + − x ·`, or when
// the one before ends with one of those signs.
//
// How a sum is read:
// - A sum is an `=` or `≈` with an operator (× ÷ * / + − - –) between numbers
//   on its left; `24 x 20`, `24x20` and `24 · 20` are × too. The result is the
//   first number after the sign. In a chain (`a × b = c ÷ d ≈ e`) each step is
//   checked, and the result of one step starts the next. So
//   write `7 ÷ 3 ≈ 2.33`, not `(3 + 4) ÷ 3 = 7 ÷ 3 ≈ 2.33`, whose first step is wrong.
// - Words, commas and semicolons among the numbers are read past, so `580 a
//   second on average, × 10` is a sum. Two numbers with no operator between
//   them start a new sum at the second. A full stop ends the sum.
// - `- – /` count as operators with a space on both sides, or with a number
//   touching both sides. `512-token`, `4× faster` and a path such as
//   `/v1/ads?k=100` are words.
//
// How units work. Every number is a quantity: an amount in base units (seconds,
// bytes, dollars) and its kind, such as data per time.
// - The unit follows the number: `5 ms`, `2 billion`, `$3`, `10 Mbit`. A bit is
//   an eighth of a byte, a month 30 days, a year 365 days. `B` is a byte.
// - A rate divides by its unit: `/s`, `a day`, `per hour`, with words between if
//   need be (`20,000 requests a second`). `per million` divides by a million.
// - Units multiply, divide and cancel along with the numbers, so a conversion
//   is worth 1 when it is written with its units: `60 seconds a minute`,
//   `24 hours/day`, `8 bits a byte`.
// - 86,400 and 3,600 fail without a unit or a noun after them. They and 1,440 also
//   fail with time units that don't make them worth 1 (`3,600 seconds a day`).
// - `2 percent` and `2 %` are 2%, `20% of 500` and `20% of the 500` multiply, and `1 minute 30
//   seconds` is one quantity.
// - A conversion worth 1 gives the same amount multiplied or divided, so the
//   units as written have to cancel too: `6,000 Mbit ÷ 8 bits a byte = 750 MB`
//   passes, and with × it fails. So does a conversion the sum doesn't need (`5 GB
//   × 8 bits a byte = 5 GB`). Within 7% of 1 counts, for `12 months a year`. Units
//   converted without writing the step are fine.
// - The left has to come to the same kind of quantity as the result, and to the
//   same amount. `+` and `−` need the same kind on both sides.
// - Any other word is a count, not a unit: `50 posts × 10 KB` is 500 KB, and
//   `720 core-seconds` is 720 seconds; `GB-months` are both units, multiplied.
//
// Rounding: a result may be off by 1%, or by half of its last written digit
// (`16,700` is written to the hundreds; a zero after the decimal point does
// count), but never by more than 10%. A percentage under 10% has no such cap.
// One from 90% to 100% gets only the half digit, since 99.0% isn't 99.7%.
//
// A sum it can't read fails too, so nothing that looks like one is skipped. If
// a unit is missing, write it in. EXCEPTIONS is for lines that aren't arithmetic.
//
// Known gaps, left to reviewers:
// - a figure given without its sum, or before it (`960 (24 × 20)`), or on a
//   later line that doesn't start with the sign, or in another table cell;
// - any other wrong conversion (`100 seconds a minute`), since it could be a real
//   rate, as `30 minutes a day` is;
// - a wrong input to a correct sum, or two counts of things mixed up
//   (`5 users × 3 = 15 servers`);
// - a step with no operator, so also a wrong conversion (`365 h ≈ 15 days`) or
//   a lone power (`62^7 = …`);
// - a word for a number or an operator (`5 × ten`, `5 plus 10`), an operator not
//   listed above, `24*20*2` in prose (markdown reads it as emphasis), and a sum
//   broken by an abbreviation's full stop (`20 per sec. at peak = 960`);
// - a sum in the frontmatter, a diagram, or a code block in another language;
// - a share with other words before its number (`20% of peak, 500 a second`);
// - a unit left out on both sides (`24 × 60 = 1,440`), since both could be counts;
// - a first factor joined by a word: `100,000 rows of 2 KB × 3 copies` is read as
//   `2 KB × 3`; and `daily` or `hourly`, which are words;
// - a conversion that names the wrong prefixes (`5 GB × 1,000 KB a MB = 5,000 MB`),
//   any past the sixth in one sum, and one turned round beside a conversion that
//   isn't written, when its units cancel neither way (`1 week ÷ 24 hours a day ÷
//   5 minutes = 2,016`);
// - a slash straight after a word (`100 requests/5 servers`), a number in an aside
//   (`5 GB (2 GB compressed) × 3`), and a unit or scale not listed (`2bn`, `5G`);
// - an error within the rounding allowance.
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { markdownParser } from '../src/lib/markdown.mjs';
import { withoutFrontmatter } from './inbound-links.mjs';
import { isMain, listFiles, ROOT } from './lib.mjs';

/**
 * Sums the check may fail on: ones that aren't arithmetic, or that it misreads.
 * `text` is a stretch of the page as a reader sees it (no markdown marks, any
 * whitespace as one space), within one paragraph, cell or code line, that holds
 * the whole sum. It excuses only the sums inside it. An entry fails once its
 * text is gone or every sum in it passes.
 */
export const EXCEPTIONS = [
  {
    file: 'src/system-design/case-studies/maps.md',
    text: '4^0 + 4^1 + … + 4^14 ≈ 358 million',
    reason: 'A series with its middle terms left out.',
  },
  {
    file: 'src/system-design/case-studies/ticket-booking.md',
    text: '10:12:38 + 4 s = 10:12:42',
    reason: 'Clock times.',
  },
  {
    file: 'src/system-design/case-studies/ticket-booking.md',
    text: '10:12:42 − 10:12:40 = 2 s',
    reason: 'Clock times.',
  },
];

const PAGES = /^src\/(content\/.+|system-design\/case-studies\/[^/]+)\.md$/;

// --- The text to read -------------------------------------------------------

/** One stretch of text, whitespace runs collapsed, with each character's line. */
function newPassage() {
  const passage = { text: '', lines: [] };
  const add = (value, firstLine) => {
    let line = firstLine;
    for (const char of value) {
      const isSpace = /\s/.test(char);
      if (!isSpace || !passage.text.endsWith(' ')) {
        passage.text += isSpace ? ' ' : char;
        for (let i = 0; i < char.length; i++) passage.lines.push(line);
      }
      if (char === '\n') line++;
    }
  };
  return { passage, add };
}

/** The visible text of a paragraph, heading or table cell. */
function prosePassage(block) {
  const { passage, add } = newPassage();
  const visit = (node) => {
    if (node.type === 'text' || node.type === 'inlineCode') {
      add(node.value, node.position.start.line);
    } else if (node.type === 'break') {
      add(' ', node.position.start.line);
    }
    node.children?.forEach(visit);
  };
  visit(block);
  return passage;
}

// `-`, `*` and `/` aren't here: they also mark lists, dividers and paths.
const CONTINUES = /^\s*(?:[=≈×÷+−]|[xX·] [$(\d])/;
const CONTINUED = /\s[=≈×÷+−xX·]\s*$/;

/** Each line of a code block as a passage, joined to the line before when the
 * break is at an operator or an equals sign. */
function codePassages(node) {
  const { start, end } = node.position;
  const lines = node.value.split(/\r?\n/);
  // A fenced block's code starts on the line after its fence.
  const first = end.line - start.line + 1 > lines.length ? start.line + 1 : start.line;
  const found = [];
  lines.forEach((line, i) => {
    if (line.trim() === '') return;
    const joined = CONTINUES.test(line) || CONTINUED.test(found.at(-1)?.passage.text);
    if (!joined || found.length === 0) found.push(newPassage());
    found.at(-1).add(` ${line}`, first + i);
  });
  return found.map(({ passage }) => passage);
}

/** Every passage of a page that may hold a sum. */
function passages(markdown) {
  const collect = (node) => {
    if (['paragraph', 'heading', 'tableCell'].includes(node.type)) {
      return [prosePassage(node)];
    }
    if (node.type === 'code') {
      return !node.lang || node.lang === 'text' ? codePassages(node) : [];
    }
    return (node.children ?? []).flatMap(collect);
  };
  return collect(markdownParser().parse(withoutFrontmatter(markdown)));
}

// --- Tokens -----------------------------------------------------------------

const WORD_SCALES = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 };
const LETTER_SCALES = { K: 1e3, k: 1e3, M: 1e6 }; // only touching the number: `12.5M`
const SCALES = { ...WORD_SCALES, ...LETTER_SCALES };

// A kind counts how many times time, data and money multiply into a quantity:
// `GB/s` is { time: -1, data: 1, money: 0 }.
const NO_KIND = { time: 0, data: 0, money: 0 };
const TIME = { ...NO_KIND, time: 1 };
const TIMES = {
  ...{ ns: 1e-9, us: 1e-6, µs: 1e-6, μs: 1e-6, ms: 1e-3 }, // both mu characters
  ...{ nanosecond: 1e-9, microsecond: 1e-6, millisecond: 1e-3 },
  ...{ nanoseconds: 1e-9, microseconds: 1e-6, milliseconds: 1e-3 },
  ...{ s: 1, sec: 1, secs: 1, second: 1, seconds: 1 },
  ...{ min: 60, mins: 60, minute: 60, minutes: 60 },
  ...{ h: 3600, hr: 3600, hrs: 3600, hour: 3600, hours: 3600 },
  ...{ day: 86400, days: 86400, week: 604800, weeks: 604800 },
  ...{ month: 2592000, months: 2592000 }, // 30 days
  ...{ yr: 31536000, yrs: 31536000, year: 31536000, years: 31536000 }, // 365 days
};
const PREFIXES = {
  ...{ '': 1, K: 1e3, k: 1e3, M: 1e6, G: 1e9, T: 1e12, P: 1e15, E: 1e18 },
  ...{ Ki: 2 ** 10, Mi: 2 ** 20, Gi: 2 ** 30, Ti: 2 ** 40, Pi: 2 ** 50, Ei: 2 ** 60 },
};

const PREFIX_NAMES = {
  ...{ k: 'kilo', M: 'mega', G: 'giga', T: 'tera', P: 'peta', E: 'exa' },
  ...{ Ki: 'kibi', Mi: 'mebi', Gi: 'gibi', Ti: 'tebi', Pi: 'pebi', Ei: 'exbi' },
};

/** Every unit by name: `{ size, kind, written }`, the size in seconds or bytes.
 * `written` is the unit before conversion, to see whether units cancel: `Mbit` is
 * { bit: 1, prefix: 2 }, M being two steps of a thousand. The `m` of `ms` is
 * counted apart, so that it can't cancel an M. */
const SECOND = '1 s';
const UNITS = new Map([
  ...Object.entries(TIMES).map(([name, size]) => [
    name,
    {
      size,
      kind: { ...NO_KIND, time: 1 },
      written:
        size < 1
          ? { [SECOND]: 1, timePrefix: Math.round(Math.log10(size) / 3) }
          : { [`${size} s`]: 1 },
    },
  ]),
  ...Object.entries(PREFIXES).flatMap(([prefix, scale]) => {
    const data = { ...NO_KIND, data: 1 };
    const steps = Math.round(Math.log10(scale) / 3);
    const bytes = { size: scale, kind: data, written: { byte: 1, prefix: steps } };
    const bits = { size: scale / 8, kind: data, written: { bit: 1, prefix: steps } };
    const perSecond = ({ size, written }) => ({
      size,
      kind: { ...data, time: -1 },
      written: { ...written, [SECOND]: -1 },
    });
    const names = prefix === '' ? {} : { b: bits };
    const spelled = prefix === '' ? '' : PREFIX_NAMES[prefix];
    if (spelled !== undefined) {
      for (const end of ['', 's']) {
        names[`${spelled}byte${end}`] = bytes;
        names[`${spelled}bit${end}`] = bits;
      }
    }
    return [
      ...Object.entries(names).map(([name, unit]) => [
        name === 'b' ? prefix + name : name,
        unit,
      ]),
      [`${prefix}B`, bytes],
      [`${prefix}bit`, bits],
      [`${prefix}bits`, bits],
      [`${prefix}bps`, perSecond(bits)],
      [`${prefix}Bps`, perSecond(bytes)],
    ];
  }),
]);
const FRACTIONS = { '¼': 0.25, '½': 0.5, '¾': 0.75 };
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const OPERATORS = { '×': '*', '*': '*', '÷': '/', '/': '/', '+': '+' };
for (const minus of '−-–') OPERATORS[minus] = '-';

const oneOf = (names) => [...names].join('|');
const SKIPPED = new RegExp(
  [
    String.raw`https?://\S+`,
    String.raw`(?<![\p{L}\p{N})])/\p{L}\S*`, // a path, with its query string
    String.raw`\d+(?:\.\d+){2,}`, // a version or an IP address
    String.raw`[\p{L}_][\p{L}\p{N}_]*(?:[-'’.][\p{L}\p{N}_]+)*`, // a word, `ad-42`
    String.raw`[<>=!:+*/-]=[=>]?|=[=>]`, // `>=`, `==`, `+=`, `=>`
  ].join('|'),
  'uy',
);
const CLOCK = /\d{1,2}:\d{2}(?::\d{2})?(?!\d)/y;
const NUMBER = /[-−–]?\$?(?:(\d{1,3}(?:,\d{3})+(?!\d)|\d+)(\.\d+)?|([¼½¾]))/y;
const POWER = new RegExp(`\\^(\\d+)|(⁻?)([${SUPERSCRIPTS}]+)`, 'y');
const LETTER_SCALE = new RegExp(
  `(${oneOf(Object.keys(LETTER_SCALES))})(?![\\p{L}\\p{N}])`,
  'uy',
);
const SCALE_WORDS = oneOf(Object.keys(WORD_SCALES));
const WORD_SCALE = new RegExp(`[ -]?(${SCALE_WORDS})(?!\\p{L})`, 'uy');
// In `60 one-minute counts` the minute describes the counts.
const SIZES = 'half|one|two|three|four|five|six|seven|eight|nine|ten|per';
// `core-seconds` are seconds, since a word before the hyphen is a count, but
// `GB-months` are GB × months.
const UNIT_NAMES = oneOf(UNITS.keys());
const COMPOUND = `(?:(${UNIT_NAMES})-|(?!(?:${SIZES})-)\\p{L}+-)?`;
const UNIT = new RegExp(`[ -]?${COMPOUND}(${UNIT_NAMES})(?![\\p{L}\\p{N}])`, 'uy');
const PERCENT = / ?(?:%|per ?cent(?!\p{L}))/uy;
// What a rate is per: `/s`, `a day`, `per million`, `per 1,000`, `a GPU-hour`.
const PER_UNIT = `${COMPOUND}(${UNIT_NAMES}|${SCALE_WORDS})(?![\\p{L}\\p{N}])`;
const PER =
  '(?<!\\p{L})(?<!\\b(?:in|for|of|within|after|over|until|than|once|with|about|under|almost|nearly) )(?:an?|per|each|every) ';
// Words may come before it, but not another number, operator or clause; `in a
// second` and `for a day` aren't rates.
const RATE = new RegExp(`[^\\d=≈×÷*+−–;,.()]*?(?:/ ?|${PER})${PER_UNIT}`, 'uy');
const NEXT_RATE = new RegExp(` ?(?:/ ?|${PER})${PER_UNIT}`, 'uy'); // `per GB per month`
const RATE_OF_NUMBER = new RegExp(
  '[^\\d=≈×÷*+−–;,.()/]*?(?<!\\p{L})(?:per|every) (\\d{1,3}(?:,\\d{3})+|\\d+)(?![\\d.,]*\\d)' +
    `(?:([KkM])(?![\\p{L}\\p{N}])| (${SCALE_WORDS}))?(?: (${UNIT_NAMES})(?![\\p{L}\\p{N}]))?`,
  'uy',
);

const STOP = /[.!?]["'”’)]*(?= |$)/y;

/** The match of a sticky regex at `at`, or null. */
function matchAt(regex, text, at) {
  regex.lastIndex = at;
  return regex.exec(text);
}

/** The place value of a written number's last digit: 100 for `16,700`. */
function lastDigit(whole, decimals) {
  if (decimals) return 10 ** -(decimals.length - 1);
  return 10 ** /0*$/.exec(whole.replaceAll(',', '').replace(/^0+/, ''))[0].length;
}

/** `kind` with `other` multiplied in (`sign` 1) or divided out (-1). */
const combine = (kind, other, sign) => ({
  time: kind.time + sign * other.time,
  data: kind.data + sign * other.data,
  money: kind.money + sign * other.money,
});

/** The same for units as written, whose names aren't fixed. */
const combineWritten = (units, other, sign) => {
  const total = { ...units };
  for (const [name, power] of Object.entries(other)) {
    total[name] = (total[name] ?? 0) + sign * power;
  }
  return total;
};

/** The quantity at `at`, or null: its `value` and `step` (what its last written
 * digit is worth) in base units, its `kind`, and `size`, what one of the page's
 * own unit is worth. */
function quantityAt(text, at) {
  const match = matchAt(NUMBER, text, at);
  if (!match) return null;
  const [written, whole, decimals = '', fraction] = match;
  let end = at + written.length;
  const next = (regex) => {
    const found = matchAt(regex, text, end);
    if (found) end += found[0].length;
    return found?.at(-1);
  };
  let value = fraction
    ? FRACTIONS[fraction]
    : Number(whole.replaceAll(',', '') + decimals);
  let step = fraction ? 0 : lastDigit(whole, decimals);
  const power = matchAt(POWER, text, end);
  if (power) {
    end += power[0].length;
    const [, plain, minus, raised] = power;
    const exponent = plain ?? [...raised].map((c) => SUPERSCRIPTS.indexOf(c)).join('');
    value **= minus ? -exponent : Number(exponent);
    step = 0;
  }
  if (/^[-−–]/.test(written)) value = -value;
  const numberEnd = end;

  let size = 1;
  let kind = { ...NO_KIND, money: written.includes('$') ? 1 : 0 };
  let units = {}; // as written
  /** Multiplies in (`sign` 1) or divides by (-1) a unit or scale, by name. */
  const measure = (name, sign) => {
    if (!name) return;
    const unit = UNITS.get(name) ?? { size: SCALES[name], kind: NO_KIND, written: {} };
    size *= unit.size ** sign;
    kind = combine(kind, unit.kind, sign);
    units = combineWritten(units, unit.written, sign);
  };
  const sign = matchAt(PERCENT, text, end);
  const percent = sign !== null;
  if (percent) {
    end += sign[0].length;
    size = 0.01;
  } else {
    size *= LETTER_SCALES[next(LETTER_SCALE)] ?? 1;
    // `200 million GB`, `12,000 million`
    for (let word = next(WORD_SCALE); word; word = next(WORD_SCALE)) {
      size *= WORD_SCALES[word];
    }
    const unit = matchAt(UNIT, text, end);
    if (unit) {
      end += unit[0].length;
      measure(unit[1], 1);
      measure(unit[2], 1);
    }
  }
  // The rate's words stay out of `end`: `20,000 requests a second` ends at its number.
  let rateEnd = end;
  const ofNumber = matchAt(RATE_OF_NUMBER, text, end);
  if (ofNumber) {
    const [words, count, letter, scale, name] = ofNumber;
    size /= Number(count.replaceAll(',', ''));
    for (const part of [letter, scale, name]) measure(part, -1);
    rateEnd += words.length;
    end = rateEnd; // so the count isn't read again as a number
  }
  for (let per = RATE; ; per = NEXT_RATE) {
    const rate = matchAt(per, text, rateEnd);
    if (!rate) break;
    measure(rate[1], -1);
    measure(rate[2], -1);
    rateEnd += rate[0].length;
    if (rate[0].includes('/ ')) end = rateEnd; // so the slash isn't an operator
  }
  return {
    type: 'number',
    start: at,
    end,
    value: value * size,
    step: step * size,
    wholeStep: (decimals ? step : 1) * size, // a whole number's zeros counted too
    size,
    kind,
    units,
    percent,
    rate: text.slice(end, rateEnd),
    suffix: text.slice(numberEnd, rateEnd),
  };
}

// `20% of 500`, `20% of the 500`, `80% of its 10 GB`
const SHARE =
  /^ of (?:(?:the|its|their|our|all|those|these|about|around|roughly|nearly) )*$/;

/** Whether two neighbouring numbers are one duration: `1 minute 30 seconds`. */
function isRestOfDuration(first, second) {
  const isTime = ({ kind, rate }) => rate === '' && sameKind(kind, TIME);
  return isTime(first) && isTime(second) && second.size < first.size;
}

/** Whether the operator character at `at` is an operator, not part of a word. */
function isOperator(text, at, previous) {
  const char = text[at];
  const touchesLeft = at > 0 && text[at - 1] !== ' ';
  const spaceRight = text[at + 1] === ' ' || at + 1 === text.length;
  const numberRight = /^ ?[-−–]?[$(\d¼½¾]/.test(text.slice(at + 1, at + 5));
  // `4× faster`, `1,000+ users`
  if (touchesLeft && spaceRight && !numberRight) return false;
  if (!'-–/'.includes(char)) return true;
  if (touchesLeft) return previous?.end === at && numberRight;
  return spaceRight || numberRight;
}

/** Whether the `x` or `·` at `at` stands for ×: straight before a number, and
 * after one, touching (`24x20`, but not the hex `0x20`) or spaced (words may
 * come between). */
function isTimes(text, at, previous) {
  if (!'xX·'.includes(text[at])) return false;
  const after = text.slice(at + 1);
  if (previous?.type === 'number' && previous.end === at) {
    return /^ ?\d/.test(after) && text.slice(previous.start, at) !== '0';
  }
  const follows = ['number', ')'].includes(previous?.type) && text[at - 1] === ' ';
  return follows && /^ [$(\d¼½¾]/.test(after);
}

/**
 * The parts of a passage that matter to a sum: numbers, operators,
 * parentheses, `=` and `≈`, the ends of clauses (`stop`), and what looks like
 * a number but can't be calculated with (`unreadable`). Words are dropped.
 */
function tokenize(text) {
  const tokens = [];
  let at = 0;
  const push = (type, length = 1, more = {}) => {
    tokens.push({ type, start: at, end: at + length, ...more });
    at += length;
  };
  while (at < text.length) {
    const char = text[at];
    const previous = tokens.at(-1);
    const clock = matchAt(CLOCK, text, at);
    const stop = matchAt(STOP, text, at);
    const skipped = matchAt(SKIPPED, text, at);
    const afterOperand = ['number', ')', 'unreadable'].includes(previous?.type);
    const signed = /[-−–]/.test(char) && (afterOperand || /\S/.test(text[at - 1] ?? ''));
    const number = signed ? null : quantityAt(text, at);
    if (clock) push('unreadable', clock[0].length);
    else if (stop) push('stop', stop[0].length);
    else if (isTimes(text, at, previous)) push('operator', 1, { operator: '*' });
    else if (skipped) at += skipped[0].length;
    else if (number) {
      const between = previous?.type === 'number' ? text.slice(previous.end, at) : '';
      if (previous?.percent && SHARE.test(between)) {
        tokens.push({ type: 'operator', start: at, end: at, operator: '*' });
      }
      if (/^ (?:and )?$/.test(between) && isRestOfDuration(previous, number)) {
        previous.value += number.value;
        previous.step = number.step;
        previous.end = number.end;
        previous.suffix = text.slice(previous.start, number.end).replace(/^[\d,.]+/, '');
      } else tokens.push(number);
      at = number.end;
    } else if (char === '=' || char === '≈') push('equals');
    else if (char === '(' || char === ')') push(char);
    else if (char === ';') push('stop', 1, { soft: true });
    else if (char === '^') push('unreadable');
    else if (char === '…' && previous?.type === 'operator') push('unreadable');
    else if (char in OPERATORS && isOperator(text, at, previous)) {
      push('operator', 1, { operator: OPERATORS[char] });
    } else at++;
  }
  return tokens.filter((token, i) => {
    const next = tokens[i + 1];
    if (token.type !== 'stop' || !next) return true;
    // `a day; ÷ 24 hours` and `5 × 3 approx. = 15` carry on past the stop.
    if (token.soft) return next.type !== 'operator';
    return next.type !== 'equals' || text.slice(token.end, next.start).trim() !== '';
  });
}

// --- Sums -------------------------------------------------------------------

const isOperand = (token) => token.type === 'number' || token.type === 'unreadable';

/** `tokens` with each parenthesis marked as paired, and empty pairs (around
 * words only) dropped. */
function pairParentheses(tokens) {
  const open = [];
  const paired = new Set();
  const empty = new Set();
  tokens.forEach((token, i) => {
    if (token.type === '(') open.push(i);
    if (token.type !== ')' || open.length === 0) return;
    const from = open.pop();
    const holdsNumber = tokens.slice(from, i).some(isOperand);
    for (const index of [from, i]) (holdsNumber ? paired : empty).add(index);
  });
  return tokens
    .map((token, i) => ({ ...token, paired: paired.has(i) }))
    .filter((_token, i) => !empty.has(i));
}

/** Splits the tokens on one side of an equals sign wherever a new sum starts:
 * at an unpaired parenthesis, or between two values with no operator. */
function runs(tokens) {
  const found = [[]];
  let depth = 0;
  for (const token of pairParentheses(tokens)) {
    const run = found.at(-1);
    const last = run.at(-1);
    if ('()'.includes(token.type) && !token.paired) {
      found.push([]);
      continue;
    }
    const startsValue = isOperand(token) || token.type === '(';
    const endsValue = last && (isOperand(last) || last.type === ')');
    // Inside parentheses it stays in the run, which then can't be read.
    if (startsValue && endsValue && depth === 0) found.push([token]);
    else run.push(token);
    if (token.type === '(') depth++;
    if (token.type === ')') depth--;
  }
  return found.filter((run) => run.length > 0);
}

const isSum = (run) =>
  run.some((token) => token.type === 'operator') && run.filter(isOperand).length > 1;

/** Whether a run starts with an operator whose left side is missing, rather
 * than a word (`load × 2`). */
function lacksFirstValue(run, text) {
  if (run[0]?.type !== 'operator' || !run.some(isOperand)) return false;
  return !/[\p{L}\p{N}_] ?$/u.test(text.slice(0, run[0].start));
}

/**
 * Every sum in a passage: `{ start, end, run, result }`, where `run` is the
 * tokens to calculate and `result` the number the page gives. Both are missing
 * from a sum that can't be read.
 */
function sumsIn(text) {
  const tokens = tokenize(text);
  const sums = [];
  let side = []; // the tokens since the last equals sign or full stop
  tokens.forEach((token, i) => {
    if (token.type === 'stop') side = [];
    else if (token.type !== 'equals') side.push(token);
    else {
      const sides = runs(side);
      const run = sides.at(-1) ?? [];
      side = [];
      const readable = isSum(run) && !lacksFirstValue(run, text);
      // A sum followed by a stray number (`5 × 3, or 2 = 15`) can't be read.
      const from = readable ? run : (sides.find(isSum) ?? run);
      if (!isSum(from) && !lacksFirstValue(from, text)) return;
      const result = tokens.slice(i + 1).find((t) => t.type !== '(');
      const complete = result?.type === 'number';
      sums.push({
        start: from[0].start,
        end: complete || result?.type === 'unreadable' ? result.end : token.end,
        ...(readable && complete && { run, result }),
      });
    }
  });
  return sums;
}

const sameKind = (a, b) => a.time === b.time && a.data === b.data && a.money === b.money;

/** What a run comes to: `{ value, kind, parts }`, the value in base units
 * and `parts` the units as written of each part it adds; `{ mixed }`, the two
 * kinds, when it adds or subtracts unlike ones; or null when it isn't a
 * well-formed sum. */
function calculate(run) {
  let at = 0;
  let mixed = null;
  const nothing = { value: NaN, kind: NO_KIND, parts: [{}] };
  const operand = () => {
    const token = run[at++];
    if (token?.type === 'number') return { ...token, parts: [token.units] };
    if (token?.type !== '(') return nothing;
    const inner = terms();
    return run[at++]?.type === ')' ? inner : nothing;
  };
  const operation = (operators, next, apply) => () => {
    let total = next();
    while (operators.includes(run[at]?.operator)) {
      total = apply(run[at++].operator === operators[0] ? 1 : -1, total, next());
    }
    return total;
  };
  const factors = operation(['*', '/'], operand, (sign, a, b) => ({
    value: a.value * b.value ** sign,
    kind: combine(a.kind, b.kind, sign),
    parts: a.parts.flatMap((x) => b.parts.map((y) => combineWritten(x, y, sign))),
  }));
  const terms = operation(['+', '-'], factors, (sign, a, b) => {
    if (!sameKind(a.kind, b.kind)) mixed ??= [a.kind, b.kind];
    return {
      value: a.value + sign * b.value,
      kind: a.kind,
      parts: [...a.parts, ...b.parts],
    };
  });
  const total = terms();
  if (at !== run.length || !Number.isFinite(total.value)) return null;
  return mixed ? { mixed } : total;
}

/** Whether `value` rounds to the page's result. */
function isRounded(value, result) {
  const page = Math.abs(result.value);
  const difference = Math.abs(value - result.value);
  const atMost = (allowed) => difference <= allowed * (1 + 1e-9);
  if (result.percent && page >= 0.9 && page <= 1) return atMost(result.wholeStep / 2);
  const allowed = Math.max(page * 0.01, result.step / 2);
  return atMost(result.percent && page < 0.1 ? allowed : Math.min(allowed, page * 0.1));
}

/** A kind in words: `data per time`, `a plain number`. */
function nameKind(kind) {
  const names = (sign) =>
    Object.entries(kind).flatMap(([name, power]) =>
      Array(Math.max(0, sign * power)).fill(name),
    );
  const [over, under] = [names(1), names(-1)];
  if (over.length + under.length === 0) return 'a plain number';
  const top = over.length > 0 ? over.join(' × ') : 'a number';
  return under.length > 0 ? `${top} per ${under.join(' per ')}` : top;
}

const format = (value) =>
  value.toLocaleString(
    'en-US',
    Math.abs(value) >= 1000
      ? { maximumFractionDigits: 0 }
      : { maximumSignificantDigits: 4 },
  );

// Numbers that convert one unit to another: 60 seconds, 24 hours, 8 bits.
const CONVERSIONS = [7, 8, 12, 24, 30, 52, 60, 365, 1000, 1440, 3600, 86400];

// Seconds in an hour and a day, and minutes in a day. Nobody writes these for
// another reason, so they need their units, and units that make them worth 1.
const TELLTALE = [1440, 3600, 86400];

/** What is wrong with a telltale number in a run, or null. */
function telltaleProblem(run, text) {
  for (const token of run.filter(
    (t) => t.type === 'number' && sameKind(t.kind, NO_KIND),
  )) {
    const written = token.value / token.size;
    if (!TELLTALE.some((n) => Math.abs(written - n) < 1e-6)) continue;
    const number = text.slice(token.start, token.end) + token.rate;
    if (token.rate && token.size !== 1) {
      if (Math.abs(token.value - 1) > 0.01)
        return `${number} is not a true conversion of units`;
    } else if (written !== 1440 && !/^ \p{L}/u.test(text.slice(token.end))) {
      return `the ${number} has no unit`;
    }
  }
  return null;
}

/** The bare conversion numbers that explain a wrong amount, if any do: the 60 of
 * `10 minutes × 60 = 600 seconds` converts the minutes a second time. */
function bareConversions(run, total, result) {
  const bare = run.filter(
    (token) => CONVERSIONS.includes(token.value) && sameKind(token.kind, NO_KIND),
  );
  const explains = (tokens) => {
    const factor = tokens.reduce((product, token) => product * token.value, 1);
    return [total.value / factor, total.value * factor].some((value) =>
      isRounded(value, result),
    );
  };
  return [...bare.map((token) => [token]), bare].find(
    (tokens) => tokens.length > 0 && explains(tokens),
  );
}

/** Whether a number is a written conversion, such as `8 bits a byte`: worth 1, or
 * nearly (`12 months a year`, `28 days a month`), and made of different units. */
const isConversion = (token) =>
  token.type === 'number' &&
  sameKind(token.kind, NO_KIND) &&
  Math.abs(token.value - 1) < 0.07 &&
  Object.values(token.units).some((power) => power !== 0);

/** The conversions of a run that go the wrong way: turning them round (× for ÷)
 * brings its units closer to the result's, or leaving them out makes the units
 * match. The amount can't show it, since × 1 and ÷ 1 come to the same. */
function wrongWay(run, result) {
  const distance = (tokens) =>
    calculate(tokens)
      .parts.flatMap((units) => Object.values(combineWritten(units, result.units, -1)))
      .reduce((total, power) => total + Math.abs(power), 0);
  let best = { changed: [], distance: distance(run) };
  const attempt = (tokens, changed, leftOut, [next, ...rest]) => {
    if (!next) {
      const found = distance(tokens);
      const closer = found < best.distance && (!leftOut || found === 0);
      const simpler = found === best.distance && changed.length < best.changed.length;
      if (closer || simpler) best = { changed, distance: found };
      return;
    }
    const change = (sign) => {
      const units = combineWritten({}, next.units, sign);
      const altered = tokens.map((token) =>
        token === next ? { ...token, units } : token,
      );
      attempt(altered, [...changed, next], leftOut || sign === 0, rest);
    };
    attempt(tokens, changed, leftOut, rest);
    change(-1);
    change(0);
  };
  const conversions = run.filter(isConversion).slice(0, 6); // 3^6 ways to try
  if (conversions.length > 0) attempt(run, [], false, conversions);
  return best.changed;
}

/** What is wrong with a sum, or null. */
function sumProblem({ start, end, run, result }, text) {
  const quoted = `"${text.slice(start, end)}"`;
  const total = run && calculate(run);
  if (!total) {
    return `${quoted} can't be read as a sum. Rewrite it, or if it isn't arithmetic add it to EXCEPTIONS`;
  }
  const missing = 'Name the unit of every number (86,400 seconds a day)';
  const telltale = telltaleProblem(run, text);
  if (telltale) return `${quoted} has a unit problem: ${telltale}. ${missing}`;
  if (total.mixed) {
    const [a, b] = total.mixed.map(nameKind);
    return `${quoted} has units that don't match: it adds or subtracts ${a} and ${b}. ${missing}`;
  }
  if (!sameKind(total.kind, result.kind)) {
    return `${quoted} has units that don't match: the left comes to ${nameKind(total.kind)}, the result is ${nameKind(result.kind)}. ${missing}`;
  }
  const turned = wrongWay(run, result).map(({ start: from, end: to, rate }) =>
    text.slice(from, to).concat(rate),
  );
  if (turned.length > 0) {
    return `${quoted} has a unit conversion that goes the wrong way: with ${turned.join(' and ')}, the units don't cancel to the result's. Swap × and ÷ there, or leave it out`;
  }
  if (isRounded(total.value, result)) return null;
  const bare = !sameKind(result.kind, NO_KIND) && bareConversions(run, total, result);
  if (bare) {
    const numbers = bare.map(({ start: from, end: to }) => text.slice(from, to));
    return `${quoted} has a number with no unit: ${numbers.join(' and ')} looks like a conversion. ${missing}`;
  }
  const page = text.slice(result.start, result.end);
  const dollar = result.kind.money > 0 ? '$' : '';
  return `${quoted} is wrong: it comes to ${dollar}${format(total.value / result.size)}${result.suffix}, not ${page}`;
}

// --- The check --------------------------------------------------------------

/** The exceptions' `[start, end, exception]` stretches of a passage. */
function excusedStretches(text, exceptions) {
  return exceptions.flatMap((exception) => {
    const wanted = exception.text.replace(/\s+/g, ' ').trim();
    const found = [];
    for (let at = text.indexOf(wanted); at !== -1; at = text.indexOf(wanted, at + 1)) {
      found.push([at, at + wanted.length, exception]);
    }
    return found;
  });
}

/** `{ checked, problems }` for the pages under `root`; `checked` leaves out
 * the excused sums. */
function checkSums(root, exceptions) {
  const problems = [];
  let checked = 0;
  const present = new Set(); // exceptions whose text is on their page
  const needed = new Set(); // exceptions that excuse a failing sum
  for (const full of listFiles({ root, under: 'src', ext: '.md' })) {
    const file = relative(root, full).split('\\').join('/');
    if (!PAGES.test(file)) continue;
    const own = exceptions.filter((exception) => exception.file === file);
    for (const { text, lines } of passages(readFileSync(full, 'utf8'))) {
      const stretches = excusedStretches(text, own);
      for (const [, , exception] of stretches) present.add(exception);
      for (const sum of sumsIn(text)) {
        const problem = sumProblem(sum, text);
        const excuses = stretches.filter(([s, e]) => s <= sum.start && sum.end <= e);
        if (problem && excuses.length > 0) {
          for (const [, , exception] of excuses) needed.add(exception);
          continue;
        }
        checked++;
        if (problem) problems.push(`${file}:${lines[sum.start]}: ${problem}`);
      }
    }
  }
  for (const exception of exceptions) {
    if (needed.has(exception)) continue;
    const why = present.has(exception)
      ? 'excuses no failing sum, so it is not needed'
      : 'names text that is not on the page';
    problems.push(`${exception.file}: the exception "${exception.text}" ${why}`);
  }
  return { checked, problems };
}

/** The problems with the sums in `root`'s pages (default: the repository),
 * each naming its file and line; `[]` when there are none. */
export function sumProblems(root = ROOT, exceptions = EXCEPTIONS) {
  return checkSums(root, exceptions).problems;
}

if (isMain(import.meta.url)) {
  const { checked, problems } = checkSums(ROOT, EXCEPTIONS);
  if (problems.length > 0) {
    console.error('Sums on the published pages that are wrong or unreadable:\n');
    for (const problem of problems) console.error(`  ${problem}`);
    console.error("\nHow sums are read is in scripts/check-sums.mjs's header.");
    process.exit(1);
  }
  console.log(`${checked} sums on the published pages are right.`);
}
