---
title: Numbers Every Engineer Should Know
summary: A few rough figures for speed, traffic and storage are enough to tell in a minute whether a design can work at all.
date: 2026-09-14
---

## The essentials

Someone sketches a photo-sharing app for 1 million users, and says each profile page will load in under 100 ms. Can it? You could build it and find out. Or you could multiply a few rough numbers.

The time one operation takes is its **latency**, and it depends mostly on where the data is:

| Where the data is                | Rough time |
| -------------------------------- | ---------- |
| The CPU's own cache              | 1 ns       |
| Main memory                      | 100 ns     |
| SSD                              | 100 µs     |
| Another server in the same place | 0.5 ms     |
| Across a continent and back      | 50–70 ms   |
| Across an ocean and back         | 70–150 ms  |

A µs is 1,000 ns, and a ms is 1,000 µs. Exact values vary by machine and year, but the big gaps between rows don't.

For traffic, a day has 86,400 seconds, and the busiest moments often reach about ten times the average.

**Rule of thumb.** Multiply before you build: steps by the time for each, and users by what each one does. If the answer is more than ten times over your limit, the design won't work. If it's closer than that, measure, unless physics already rules it out. If it's far under, go on, and check what you left out.

## A simple example

Each user opens the app 5 times a day, with one request each time:

```text
a day      1,000,000 users × 5 a day        = 5,000,000 requests a day
average    5,000,000 a day ÷ 86,400 s a day ≈ 58 a second
peak       58 a second × 10                 ≈ 580 a second
```

One server can often answer thousands of simple requests a second from a cache, but only hundreds to a few thousand if each needs real database work. 580 is close enough to those figures to measure.

For storage, one photo of 1 MB each makes 1,000,000 × 1 MB = 1 TB, which fits on one disk.

Ten times is only a starting guess. A service used evenly around the world may peak at 2 to 3 times its average, and a flash sale far higher.

## A harder example

Now the 100 ms page. It makes three database lookups, and each needs the result of the one before:

```text
database in the same place   3 × 0.5 ms = 1.5 ms, plus the query time
database across the country  3 × 50 ms  = 150 ms
```

The second is over the limit, but only by a little, and these figures are rough. Could tuning save it? Check it against something that can't be tuned. Light in a cable covers about 200,000 km a second, and the database is 4,000 km away:

```text
there and back   8,000 km ÷ 200,000 km a second = 40 ms
three lookups    3 × 40 ms                      = 120 ms
```

Even perfect hardware misses 100 ms. So move the data closer, or fetch everything in one trip.

## Watch out for

- **Sizing for the average.** Servers fail at the peak. Use your own traffic data as soon as you have some.
- **Round trips inside a loop.** 100 queries at 0.5 ms each add 100 × 0.5 ms = 50 ms. Fetch the rows together (see [The N+1 Query Problem](/systems-and-infrastructure/n-plus-one-queries)).
- **Trusting the digits.** These are good to about a factor of ten. They can rule a design out, but they can't prove it's fast enough.
