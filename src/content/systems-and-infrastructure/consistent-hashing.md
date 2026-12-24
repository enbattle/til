---
title: Consistent Hashing
summary: Place servers and keys on a ring, so that adding or removing a server moves only a small share of the keys and not nearly all of them.
date: 2026-09-15
---

## The essentials

You keep 1,000,000 short links in a [cache](/systems-and-infrastructure/caching) spread over 4 servers. To decide which server holds a link, you turn its code into a number with a hash function and take the remainder: `hash(key) % 4`. Every client gets the same answer with nothing to look up.

Then you add a fifth server, and the formula becomes `% 5`. Nearly every link now maps to a different server, which doesn't have it. All those requests go to the database at once.

The trouble is that every answer depends on the number of servers. So use fixed positions instead. Picture the hash numbers in a circle, and put each server at a point on it. A key belongs to the first server clockwise from its own position. A new server then takes over only the stretch just before it, and all other keys stay where they are. This is **consistent hashing**.

**Rule of thumb.** Use `hash % n` only if the number of servers never changes. Otherwise use a ring, with many points for each server.

## A simple example

With the remainder, a key stays put only if `% 4` and `% 5` agree. That happens for 4 of every 20 numbers (0 to 3), so 16 ÷ 20 = 80% of the links move: 800,000.

Now a ring with positions 0 to 99, and servers at 20, 45, 70 and 95:

```text
A at 20   owns 96–20 (past 99, back to 0)   25 positions
B at 45   owns 21–45                        25
C at 70   owns 46–70                        25
D at 95   owns 71–95                        25
```

A link at position 50 belongs to C. Add server E at position 57, and it takes 46–57 from C. That's 12 of 100 positions, so about 120,000 links move, and the rest don't notice.

## A harder example

Then D crashes. Its keys move on to the next server clockwise, which is A:

```text
A before   25% of the keys
A after    25% + 25% = 50%
```

A has twice the work and may crash as well, passing everything on to B. And E helped only C, while A and B stayed as busy as before.

The fix is to give each server many points, say 200, scattered around the ring. These are **virtual nodes**. Each server now owns hundreds of small stretches, so the shares come out close to equal, about 20% each for five servers. When D crashes, its stretches border on all the others:

```text
D's share, split four ways   20% ÷ 4 = 5%
each survivor                20% + 5% = 25%
```

A server with twice the memory can be given twice the points.

## Watch out for

- **Clients with different lists.** Every client needs the same servers, hash function and points. If one still has the old list, it looks in the wrong place.
- **Forgetting to move the data.** In a cache, a moved key is simply fetched again. In a database, the rows must be copied to the new server before it takes over (see [Partitioning vs. Sharding](/systems-and-infrastructure/partitioning-vs-sharding)).
- **Expecting it to fix one very popular key.** A key still lives on one server, however even the ring is. Keep extra copies of a key like that.
