---
title: Batching and Asynchronous Writes
summary: Grouping small writes lets a database keep up with far more of them, and replying before they're applied spares the user the wait, but makes failures harder.
date: 2026-09-21
---

## The essentials

Your news site records a page view each time someone opens an article. At 2,000 views a second, that's 2,000 separate writes, and the database can't keep up.

The data is tiny. What costs so much is the work around each write: a trip over the network, and a wait until it's safely on disk. So collect many writes and send them as one, and pay that cost once for all of them. That's **batching**. The database keeps up, but each write waits for its batch.

To spare the user that wait, reply as soon as the write is safely in a [queue](/systems-and-infrastructure/message-queues), a waiting line that another program works through. These are **asynchronous writes**. They don't make the database faster, and they change what "done" means, because you've said yes before it happened.

**Rule of thumb.** Batch small, frequent writes that can wait a moment, such as views and logs. Also reply early if nobody needs the result yet. Write directly when the caller needs the answer now, as when charging a card.

## A simple example

Send a batch when it has 500 views, or when 100 ms have passed, whichever comes first:

```text
views in 100 ms     2,000 a second × 0.1 s = 200, so the timer goes first
batches a second    1,000 ms ÷ 100 ms = 10, instead of 2,000 writes
```

```sql
INSERT INTO page_views (article_id, viewed_at)
VALUES (7, now()), (9, now()), (7, now()); -- and so on, 200 rows
```

If you only need totals, combine them as well. When 150 of those views are for article 7, one `UPDATE` that adds 150 replaces 150 updates to the same row.

The price is up to 100 ms of extra waiting for each view.

## A harder example

Readers now wait for that timer before their page finishes loading, to record something they don't care about. So you put each view in a queue and reply at once. A background worker reads the queue and writes the batches.

Then the worker crashes, just after writing 200 views and before telling the queue it's finished. The queue hands them out again, and all 200 are counted twice. So give each view an ID and have the database ignore any it has already stored. That makes the write safe to repeat, or [idempotent](/systems-and-infrastructure/idempotency).

It works so well that someone sends comments the same way. A reader posts one, reloads the page, and it's gone, because the worker hasn't reached it yet. A comment's author does need the result. Write comments directly.

## Watch out for

- **Saying yes too early.** If you reply while the write is only in your server's memory, a crash loses it. Reply once the queue has stored it on disk.
- **One bad row.** It can make the whole batch fail. Check the data before accepting it, and move a write that keeps failing to a separate place for someone to look at.
- **Writes applied out of order.** With several workers, an older edit can land last and overwrite a newer one. Send all the writes for one article to the same worker.
- **A queue that only grows.** If writes keep arriving faster than workers apply them, the delay never stops growing (see [Backpressure](/systems-and-infrastructure/backpressure)).
