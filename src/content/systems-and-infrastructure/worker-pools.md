---
title: Worker Pools
summary: A fixed number of workers take jobs from a queue, so that a burst waits its turn and doesn't bring the server down.
date: 2026-09-21
---

## The essentials

Your photo site makes a small version of every upload, starting a new thread for each. On a quiet day that works. Then a concert ends, and 1,000 photos arrive within seconds. A thousand threads compete for 8 CPU cores, each with a photo open in memory. Nothing finishes quickly, and the server may run out of memory.

Instead, start a fixed number of workers and let the photos wait in line. Each worker takes one, finishes it and comes back for the next. That's a **worker pool**. The work takes just as long in total, but only a few photos are open at a time, and the first ones are ready almost at once.

How many workers? It depends on what a job spends its time on.

**Rule of thumb.** For jobs that keep the CPU busy, use about one worker for each core. For jobs that mostly wait, use more, but no more than the services they call can take. Watch how long jobs wait in line.

## A simple example

Resizing a photo keeps a core busy for 0.2 seconds:

```text
total work   1,000 photos × 0.2 s = 200 s
8 cores      200 s ÷ 8 = 25 s
```

With 8 workers, every core is busy, and at most 8 photos are in memory. A ninth worker would add nothing, because there's no core free to run it. The last photo is done after about 25 seconds, and the first after 0.2.

## A harder example

Later, all 1,000 small photos have to be copied to a new storage service, with nothing else running on the machine. Each upload takes 0.5 seconds, but uses the CPU for only 0.05. The rest is waiting for the network.

With 8 workers, the cores would sit idle most of the time. While one job waits, a core could run others:

```text
0.5 s ÷ 0.05 s = 10 jobs can share a core
8 cores × 10   = 80 workers

8 workers       1,000 × 0.5 s ÷ 8  ≈ 63 s
80 workers      1,000 × 0.5 s ÷ 80 ≈ 6 s
```

So the answer changes from 8 to 80, on the same machine. Treat that as a starting guess, and measure.

Then you add a step that saves each upload in the database, and it hardly gets any faster than with 20 workers. The server has only 20 [database connections](/systems-and-infrastructure/database-connection-pooling), so if each job holds one throughout, 60 of the 80 workers are waiting for one. The tightest limit along the way sets the real size of the pool. Hold a connection only while saving, or use fewer workers.

## Watch out for

- **A line that keeps growing.** If 50 jobs arrive each second and you finish 40, there are 10 a second × 60 seconds = 600 waiting after a minute. Add workers if they're the limit. If not, slow the senders down (see [Backpressure](/systems-and-infrastructure/backpressure)).
- **Slow jobs blocking quick ones.** Eight ten-minute exports would hold up every photo. Give slow jobs their own pool and a time limit.
- **Workers stopped halfway.** A new release can kill a worker in the middle of a job. Let it finish first, or have the job go back in line, and make sure running it twice does no harm (see [Idempotency](/systems-and-infrastructure/idempotency)).
- **Watching only the CPU.** Workers that mostly wait can be far behind while the CPU looks idle. Watch the age of the oldest job.
