---
title: Latency vs. Throughput
summary: Latency is how long one request takes, and throughput is how many get done each second, and improving one often makes the other worse.
date: 2026-09-14
---

## The essentials

Your service saves a database row for each click on your site. Two questions decide if it's fast enough. How long until one click is saved? That's **latency**. How many clicks can it save each second? That's **throughput**.

They sound alike, but they pull against each other. The usual way to raise throughput is to handle work in groups, and then each item has to wait for its group. A bus carries more people an hour than a taxi, but you have to wait for it to leave.

So the right choice depends on who is waiting.

**Rule of thumb.** If a person is waiting, protect latency, and group work only up to a short time limit. If nobody is, use large groups and go for throughput. Measure both whenever you change either.

## A simple example

Each write to the database costs 10 ms, plus 0.1 ms for every row in it:

```text
one at a time   10 ms + 0.1 ms = 10.1 ms for 1 row        ≈ 99 clicks a second
100 together    10 ms + 100 × 0.1 ms = 20 ms for 100 rows = 5,000 clicks a second
```

At 1,000 clicks a second, the first way can't keep up, so grouping, or [batching](/systems-and-infrastructure/batching-and-asynchronous-writes), is the only one of the two that works. But look at what one click now goes through:

```text
100 clicks arrive in   100 ÷ 1,000 a second = 0.1 s = 100 ms
the first click        waits 100 ms + 20 ms to write = 120 ms
```

It was about 10 ms alone. Nobody is watching for a click to be saved, so that's a good trade.

## A harder example

At night, traffic drops to 10 clicks a second. A batch of 100 now takes 100 clicks ÷ 10 a second = 10 seconds to fill, and there's no need for it, because even one at a time could keep up. Then your team adds a live dashboard, so somebody is waiting after all.

Send the batch when it has 100 clicks, or when 50 ms have passed, whichever comes first:

```text
day     1,000 a second × 0.05 s = 50 clicks a batch
        10 ms + 50 × 0.1 ms = 15 ms to write, so it easily keeps up
night   usually 1 click a batch, saved within about 50 ms + 10 ms = 60 ms
```

By day, no click normally waits longer than 50 ms + 15 ms = 65 ms, down from 120. The price is more, smaller writes. If traffic more than doubles, batches reach 100 again before the time is up, so the service can still save 5,000 a second. The time limit protects latency when it's quiet, and the size limit takes over when it's busy.

## Watch out for

- **Looking only at the average.** An average of 70 ms can hide one request in a hundred that takes 3 seconds. Watch the **p99** too, the time that 99% of requests beat.
- **Running close to full.** As work arrives nearly as fast as you can finish it, waiting lines grow and latency shoots up. Leave some room, and limit the line (see [Backpressure](/systems-and-infrastructure/backpressure)).
- **Adding workers without end.** More workers raise throughput until they compete for the same database or CPU. After that, each one mostly adds waiting.
- **Mixing urgent and bulk work.** A password email shouldn't wait behind a million newsletters. Give each its own queue.
