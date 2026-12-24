---
title: Read Replicas and Replication Lag
summary: Read-only copies of a database spread out the reads, at the price of slightly old answers, and do nothing for a database that is short of write capacity.
date: 2026-09-21
---

## The essentials

A photo app's database handles 20,000 photo views and 200 uploads a second, and it's struggling. Most of that load is reading, and a read can be answered from any copy that's recent enough. So add copies.

A copy that follows the original and serves only reads is a **read replica**. The original, which takes every write, is the **primary**.

Changes reach a replica a moment late, usually milliseconds but sometimes seconds. That delay is **replication lag**.

Replicas don't help with writes, because every replica has to apply every write too. For those, you either split the data across machines ([sharding](/systems-and-infrastructure/partitioning-vs-sharding)) or combine many small writes into fewer ([batching](/systems-and-infrastructure/batching-and-asynchronous-writes)).

**Rule of thumb.** Find out whether reads or writes are the problem first. For reads, add replicas or a [cache](/systems-and-infrastructure/caching), and decide for each read whether a slightly old answer is fine. For writes, shard or batch.

## A simple example

The photo app adds five replicas and sends all photo views to them:

```text
                 reads                                   writes
primary          0                                       200 a second
each replica     20,000 a second ÷ 5 = 4,000 a second    200 a second
```

The database doesn't do this routing for you. Typically the application keeps two connections, one to the primary and one to the replicas, and picks one for each query.

## A harder example

A user renames a photo and the page reloads. The write went to the primary, but the reload read from a replica that hasn't caught up, so the old name appears and the save looks lost. The app has failed to let the user **read their own writes**.

One fix is to send a user's reads to the primary for a few seconds after they save something. Everyone else can see the old name a moment longer.

Then the app adds a view counter, and every view becomes a write. Now 20,000 extra writes a second hit the primary, and more replicas won't help.

Batching will. Each of the 10 app servers counts views in memory and saves its totals once a second. However popular a photo gets, it costs at most 10 writes a second, so 500 photos being watched cost at most 5,000 instead of 20,000. It helps most when the views pile onto the same photos.

The price is that a crash loses up to a second of that server's counts, which is fine for views but not for payments.

## Watch out for

- **Losing writes when the primary dies.** A replica can be promoted to take over. But most copying is **asynchronous**: the primary confirms a write before any replica has it, so the newest writes can vanish. With **synchronous** copying it waits for a replica first, which is safer but slows every write.
- **Two primaries at once.** If the old primary was only unreachable, both may accept writes and their data drifts apart. Cut the old one off before promoting (see [Self-Healing Systems](/systems-and-infrastructure/self-healing-systems)).
- **Decisions based on old data.** Check a balance or remaining stock on the primary, not on a replica.
- **Lag that grows unnoticed.** A burst of writes or one huge query can put a replica far behind. Monitor lag, and stop sending reads to a replica that's too old.
