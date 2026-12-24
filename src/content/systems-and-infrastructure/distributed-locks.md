---
title: Distributed Locks
summary: A lock shared by several machines can expire while its holder is still working, so use it to avoid duplicate work and never as your only protection.
date: 2026-09-15
---

## The essentials

Your billing service runs on three machines, and invoice 42 must be refunded once. If two machines start on it at the same moment, both will send the money. An ordinary lock doesn't help, because it lives in one machine's memory.

So keep the lock somewhere that all three can reach, such as Redis. Whoever creates the entry first may do the work. That's a **distributed lock**.

But the holder could crash and never remove it. So the lock gets a time limit, which makes it a **lease**. And that brings a new problem: a machine that's only slow can lose the lock without knowing, and carry on.

**Rule of thumb.** If the machines share a database, let it decide who does the work. If they don't, use a distributed lock. Where doing the work twice would cause harm, also make the place you write to refuse the second attempt.

## A simple example

Each machine sends Redis the same command:

```text
SET lock:invoice-42 <random value> NX EX 30
```

`NX` means "only if it doesn't exist", and `EX 30` makes it disappear after 30 seconds. Redis handles commands one at a time, so only one machine succeeds. The others move on.

When the winner finishes, it deletes the entry, but only if the entry still holds its own random value. Otherwise it might delete a lock that has since passed to someone else. Checking and deleting must happen as one step, usually in a small script that Redis runs.

## A harder example

Machine A takes the lock, and then freezes for 45 seconds. A long [garbage collection](/computing-fundamentals/stack-heap-and-garbage-collection) pause or a stuck network can do that.

```text
 0 s   A takes the lock, then freezes
30 s   the lock expires
31 s   B takes the lock and sends the refund
45 s   A wakes up, still thinks it has the lock, and sends the refund again
```

A longer limit only makes this rarer, and a check just before sending can go out of date as soon as it's made. The thing being written to has to help. Give out a number with each lock, always higher than the last:

```text
B sends its write with 34   the storage remembers 34 and accepts it
A sends its write with 33   33 is lower than 34, so it's refused
```

That number is a **fencing token**. It works even though A is still confused.

But the refund goes to a payment company, which won't compare your numbers. Send it an [idempotency key](/systems-and-infrastructure/idempotency) instead, such as "refund-invoice-42". It recognizes the second request and doesn't pay again.

## Watch out for

- **Using one when you don't need it.** With a shared database, one guarded update can claim the work (see [Race Conditions and Locking](/systems-and-infrastructure/race-conditions)).
- **A time limit that's too long.** After a crash, nobody can do the work until it runs out. Choose one a little longer than the job normally takes.
- **Losing the lock when Redis fails over.** If the main Redis server dies before copying your lock to its backup, a second machine can take the same lock. This is one more reason not to rely on the lock alone.
