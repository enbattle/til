---
title: Race Conditions and Locking
summary: Two requests that are each correct alone can corrupt data when they overlap, and the fix is to leave no gap between checking a value and changing it.
date: 2026-09-26
---

## The essentials

Two buyers click "Buy" on the last ticket at the same moment. Both requests read a stock of 1, both write 0, and you've sold one ticket twice. That is a **race condition**: each request is correct alone, but the result depends on how their steps interleave. Nothing crashes or logs an error.

The cause is a gap between reading a value and writing it back, so every fix closes that gap. If the check and the change fit in one SQL statement, the database does both as one step. If they don't, either lock the row before you read it, so others wait their turn (**pessimistic locking**), or lock nothing and save only if the row hasn't changed since you read it (**optimistic locking**).

**Rule of thumb.** Put the check inside the write if one statement can hold both. If it can't, use optimistic locking when conflicts are rare and pessimistic locking when they're common or a retry is expensive.

## A simple example

Selling a ticket fits in one statement:

```sql
UPDATE tickets
SET stock = stock - 1
WHERE id = 42 AND stock > 0;
-- 1 row changed: sold.  0 rows changed: sold out.
```

At the usual default settings, the second buyer's update waits for the first to commit, checks `stock > 0` again, and changes nothing.

Creating something "if it doesn't exist yet", such as a username, has the same gap between looking and acting, a bug often called **check-then-act**. There, a unique constraint does the job: the second insert fails.

## A harder example

Now the price depends on how many tickets are left, and that rule lives in your application code. You have to read, compute, then write, so the gap is back.

```sql
-- Pessimistic: lock on read
BEGIN;
SELECT stock FROM tickets WHERE id = 42 FOR UPDATE;
-- if stock is 0, stop; otherwise compute the price
UPDATE tickets SET stock = stock - 1 WHERE id = 42;
COMMIT;

-- Optimistic: check on write
SELECT stock, version FROM tickets WHERE id = 42;  -- version is 7
-- if stock is 0, stop; otherwise compute the price
UPDATE tickets SET stock = stock - 1, version = version + 1
WHERE id = 42 AND version = 7;
-- 0 rows changed: someone got there first, so read again and retry
```

On a normal day buyers rarely collide, so optimistic is cheaper: no one waits, and almost every write succeeds first time.

Then the event goes viral and thousands of buyers hit that one hot row. Each successful write invalidates everyone else's version, so most requests retry and lose again. Pessimistic now wins, because waiting in line wastes less than repeated failure. It also wins when a failed attempt throws away a lot of work, such as a transaction that updates many rows.

Neither makes the row itself faster, since its sales still happen one at a time. To sell faster, make each transaction shorter.

## Watch out for

- **Locks in application memory.** A mutex protects one process. With several servers, let the database do the locking, or use a [distributed lock](/systems-and-infrastructure/distributed-locks) if they don't share one.
- **Slow work while holding a lock.** A payment call inside the transaction makes every other buyer wait for it.
- **Trusting tests.** The gap often lasts under a millisecond, so one person clicking never hits it. Add a delay between the read and the write, then send two requests at once.
- **Charging before claiming.** A double-clicked "Pay" is this same race. First move the order from unpaid to processing, in an update that checks it is still unpaid, and charge only if it changed a row.
