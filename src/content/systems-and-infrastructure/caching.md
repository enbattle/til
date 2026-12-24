---
title: Caching
summary: A cache keeps copies of slow-to-get data somewhere fast, and its value depends almost entirely on how often a lookup finds what it wants.
date: 2026-09-21
---

## The essentials

An online bookshop's product page needs a 50 ms database query, and the same bestsellers, 50,000 of its 2 million titles, are requested all day. Running that query again for an answer you already had is wasted work. So the first time, keep a copy somewhere fast, and answer later requests from the copy. That fast store of copies is a **cache**.

A lookup that finds a copy is a **hit**; one that doesn't is a **miss** and pays for the slow query too.

How much the cache helps depends on the share of lookups that hit, its **hit rate**.

A cache can sit in several places. The closer it is to the user, the more work it saves, but the harder it is to correct:

- **In the browser.** No network request at all, but you can't reliably delete a copy from it.
- **On servers in many cities, near the user** (a **CDN**, or content delivery network). Good for responses that are the same for everyone, such as images.
- **Beside your application**, in a shared store such as Redis. Good for data many requests reuse.

**Rule of thumb.** Cache what is read often and changes rarely, as close to the user as the data allows, and judge the cache by its hit rate.

## A simple example

The bookshop puts product rows in Redis, where a lookup takes 1 ms. At 1,000 page views a second:

```text
average time = 1 ms + (miss rate × 50 ms)

hit rate   average time   database queries
90%        6 ms           100 a second
99%        1.5 ms         10 a second
```

Going from 90% to 99% looks like a small gain, but it cuts the database's work tenfold. Misses are what cost you, so count those.

## A harder example

Those 50,000 bestsellers are the data shoppers keep asking for, the **working set**. A cache with room for 60,000 rows holds it comfortably at a 99% hit rate.

When a cache is full, its **eviction policy** picks what to drop. A common one drops whatever has gone unread the longest, called **LRU** (least recently used).

Then someone adds a nightly report that reads all 2 million rows through the cache. Each row it touches is now the most recently used, so the bestsellers are pushed out by books nobody will ask for again. Say the hit rate falls to 40%:

```text
average time      1 ms + (0.60 × 50 ms) = 31 ms
database queries  1,000 a second × 0.60 = 600 a second, up from 10
```

A bigger cache softens this, but you'd be paying for memory to hold rows nobody rereads. Better to have the report read the database directly. Or keep rows by how often they're read, a policy called **LFU** (least frequently used), so a one-time scan can't push out the bestsellers as easily. Redis supports both.

## Watch out for

- **Stale copies.** The cache doesn't know when a price changes. An expiry time on each copy (its TTL, or time to live) limits how long it can be wrong, and [Cache Invalidation](/systems-and-infrastructure/cache-invalidation) covers the rest.
- **Empty caches.** After a restart every lookup misses, and the database takes the full load at once (see [Thundering Herd Problem](/systems-and-infrastructure/thundering-herd-problem)).
- **Personal data in a shared cache.** If a CDN stores one customer's basket page, the next customer may see it. Mark such responses `Cache-Control: private`, or `no-store` if nothing should keep them.
- **Adding memory without measuring.** More room helps only if useful rows are being evicted. If little is evicted and the hit rate is still low, the data isn't reused enough or expires too soon.
