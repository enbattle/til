---
title: Processes, Threads and Async I/O
summary: A server can handle many requests at once with separate processes, with threads or with one thread that never waits, and the right choice depends on whether the work waits or computes.
date: 2026-10-07
---

## The essentials

Your web server gets 1,000 requests at once, and each spends 200 ms waiting for a database. Handled one after another, the last user waits 200 seconds. There are three ways to overlap them:

- A **process** is a running program with its own private memory. It's the safest, because a crash in one can't damage another, and the heaviest.
- A **thread** is one of several lines of work inside a process. Threads are lighter, and share memory.
- With **async**, a single thread starts a request, and works on another whenever the first has to wait. The part that switches between them is the **event loop**.

**Rule of thumb.** If the work mostly waits, use async or threads. If it mostly computes, use about one worker for each CPU core. Use separate processes when one failure must not affect the rest.

## A simple example

Those 1,000 requests mostly wait. With typical sizes, and the processes and threads already started:

```text
                      memory                  finished after
one at a time         -                       200 s
1,000 processes       1,000 × 10 MB = 10 GB   a little over 0.2 s
1,000 threads         1,000 × 1 MB  = 1 GB    a little over 0.2 s
async, 1 thread       a few MB                a little over 0.2 s
```

All three overlap the waiting equally well. They differ in what a waiting request costs. Starting 1,000 processes on the spot would also add a second or more. The 1 MB a thread sets aside is mostly untouched, so 1,000 threads are often fine. At 100,000 connections, async's small cost for each one starts to matter.

## A harder example

Now each request resizes an image instead, which keeps the CPU busy for 50 ms and waits for nothing.

```text
async, 1 thread   1,000 × 50 ms = 50 s
8 cores           50 s ÷ 8      ≈ 6 s
```

Async can't help, because there's no waiting to overlap. It even makes things worse. While one image is being resized, the event loop can't answer anyone else. Only more cores make it faster, and using more workers than cores adds nothing.

Most servers have both kinds of work. Let the event loop handle the waiting, and hand the resizing to a [worker pool](/systems-and-infrastructure/worker-pools), a fixed group of processes or threads.

Which of the two depends on your language. In standard Python, a lock lets only one thread run Python code at a time, so Python code that computes needs processes. In Java or Go, threads use all the cores.

## Watch out for

- **Blocking the event loop.** One slow calculation, or one library call that waits in the ordinary way, freezes every request. Use async libraries, and move heavy work out.
- **Threads changing the same data.** Their steps can mix and corrupt it, which is a [race condition](/systems-and-infrastructure/race-conditions). Share as little as possible.
- **Starting a thread for every request.** A burst of traffic can use up the memory. Use a pool with a limit.
- **Overwhelming the database instead.** 1,000 requests at once can mean 1,000 queries at once. Limit those too.
