---
title: Thundering Herd Problem
summary: When one event sends many clients to the same place at once, let one of them do the work for everyone, or spread them out in time.
date: 2026-09-15
---

## The essentials

Your shop's most popular page takes a 2-second database query to build, so you keep a finished copy in a [cache](/systems-and-infrastructure/caching). A thousand people a second read the copy, and the database is quiet.

Then the copy expires. The next visitor finds nothing and starts the query. So does the one after, and everyone else who arrives before the first query finishes. The database suddenly has 2,000 identical queries, and it slows down, so even more pile up.

This is the **thundering herd problem**: one event makes many clients act at the same moment. When the event is a cached copy expiring, it's also called a **cache stampede**.

There are two cures. If they all want the same thing, let one do the work and share the result. If each needs its own, spread them out.

**Rule of thumb.** Wherever many clients wait for one event, ask what they'll all do in the next second. Then let one do it for everyone, or give each a different moment.

## A simple example

For the popular page, everyone wants the same thing:

```text
without a fix   1,000 a second × 2 seconds = 2,000 queries
with a fix      1 query
```

There are two ways to get down to one:

- **Make the others wait.** The first request marks the page as "being rebuilt", and the rest wait for its result. This is called **single flight**. Those visitors wait up to 2 seconds.
- **Give the others the old copy.** One request rebuilds the page in the background, while everyone else gets the old one a little longer. This is **stale-while-revalidate**. Nobody waits, but the data is briefly out of date.

For a product page, use the old copy. For an account balance, wait.

## A harder example

Your shop also has live chat, and one server holds 30,000 open connections. It restarts, and all 30,000 browsers reconnect at once. Setting up connections is slow work, and the server can manage only 1,000 a second. Most attempts time out and try again together, so it never catches up.

Sharing one result is no help here, because every browser needs its own connection. So spread them out. Each browser waits a random time of up to 60 seconds:

```text
30,000 ÷ 60 seconds = 500 a second, half of what the server can handle
```

If an attempt still fails, the browser waits longer before the next one, again at random (see [Exponential Backoff and Jitter](/systems-and-infrastructure/exponential-backoff)).

## Watch out for

- **Copies that all expire together.** If you fill the cache with a hundred pages at startup, all with the same 300 seconds, they expire together too. Add a few random seconds to each.
- **A rebuild that dies.** If the one request doing the work crashes, the others could wait forever. Give the "being rebuilt" mark a time limit.
- **Jobs set for exactly 9:00.** Every customer's report starts in the same second. Spread them over the hour.
- **An empty cache after a restart.** Every page is missing at once, so one rebuild for each page can still be too many. Fill the popular ones before letting traffic in.
