# Pilot drafts for the compact catalog format

Three drafts the user approved as examples of the format in
[compact-catalog-format.md](compact-catalog-format.md). They haven't had an
independent review and aren't published. Batch 1 publishes them through
`add-topic` and deletes this file.

## Race Conditions and Locking (replaces race-conditions, folds in optimistic-vs-pessimistic-locking)

````markdown
---
title: Race Conditions and Locking
summary: Two requests that are each correct alone can corrupt data when they overlap, and the fix is to leave no gap between checking a value and changing it.
date: 2026-09-26
---

## The essentials

Two buyers click "Buy" on the last ticket at the same moment. Both requests read a stock of 1, both write 0, and you've sold one ticket twice. That is a **race condition**: each request is correct alone, but the result depends on how their steps interleave. Nothing crashes or logs an error.

The cause is a gap between reading a value and writing it back, so every fix closes that gap:

- **One guarded statement.** Put the check inside the write, and the database does both as one step.
- **Pessimistic locking.** Lock the row before reading it, so others wait their turn.
- **Optimistic locking.** Lock nothing while you work, but save only if the row hasn't changed since you read it. If it has, start again.

**Rule of thumb.** Try one guarded statement first. If the logic won't fit, use optimistic locking when conflicts are rare and pessimistic locking when they're common or a retry is expensive.

## A simple example

Selling a ticket fits in one statement:

```sql
UPDATE tickets
SET stock = stock - 1
WHERE id = 42 AND stock > 0;
-- 1 row changed: sold.  0 rows changed: sold out.
```

At the usual default settings, the second buyer's update waits for the first to commit, checks `stock > 0` again, and changes nothing.

Creating something "if it doesn't exist yet", such as a username, has the same race. There, a unique constraint does the job: the second insert fails.

## A harder example

Now the price depends on how many tickets are left, and that rule lives in your application code. You have to read, compute, then write, so the gap is back.

```sql
-- Pessimistic: lock on read
BEGIN;
SELECT stock FROM tickets WHERE id = 42 FOR UPDATE;
-- compute the price, record the sale
UPDATE tickets SET stock = stock - 1 WHERE id = 42;
COMMIT;

-- Optimistic: check on write
SELECT stock, version FROM tickets WHERE id = 42;  -- version is 7
-- compute the price
UPDATE tickets SET stock = stock - 1, version = version + 1
WHERE id = 42 AND version = 7;
-- 0 rows changed: someone got there first, so read again and retry
```

On a normal day buyers rarely collide, so optimistic is cheaper: no one waits, and almost every write succeeds first time.

Then the event goes viral and thousands of buyers hit that one row. Each successful write invalidates everyone else's version, so most requests retry and lose again. Pessimistic now wins, because waiting in line wastes less than repeated failure.

Neither makes the row itself faster, since its sales still happen one at a time. To sell faster, make each transaction shorter.

## Watch out for

- **Locks in application memory.** A mutex protects one process. With several servers, use the database, or a [distributed lock](/systems-and-infrastructure/distributed-locks) if they share none.
- **Slow work while holding a lock.** A payment call inside the transaction makes every other buyer wait for it.
- **Trusting tests.** The gap often lasts under a millisecond, so one person clicking never hits it. Add a delay between the read and the write, then send two requests at once.
- **Charging before claiming.** A double-clicked "Pay" is this same race. Move the order from unpaid to processing with a guarded update first, and charge only if it changed a row.
````

## Caching

````markdown
---
title: Caching
summary: A cache keeps copies of slow-to-get data somewhere fast, and its value depends almost entirely on how often a lookup finds what it wants.
date: 2026-09-21
---

## The essentials

An online bookshop's product page needs a 50 ms database query, and the same few thousand bestsellers are requested all day. Running that query again for an answer you already had is wasted work. So the first time, keep a copy somewhere fast, and answer later requests from the copy. That fast store of copies is a **cache**.

A lookup that finds a copy is a **hit**; one that doesn't is a **miss** and pays for the slow query too. The share of lookups that hit, the **hit rate**, decides how much the cache helps.

A cache can sit in several places. The closer it is to the user, the more work it saves, but the harder it is to correct:

- **Browser**: no network request at all, but you can't reliably delete a copy from it.
- **[CDN](/computing-fundamentals/load-balancers-and-cdns)**: servers near the user, for responses that are the same for everyone.
- **Shared store** such as Redis: sits beside your application, for data many requests reuse.

**Rule of thumb.** Cache what is read often and changes rarely, as close to the user as the data allows, and judge the cache by its hit rate.

## A simple example

The bookshop puts product rows in Redis, where a lookup takes 1 ms. At 1,000 page views a second:

```text
average time = 1 ms + (miss rate × 50 ms)

hit rate   average time   database queries
90%        6 ms           100 a second
99%        1.5 ms         10 a second
```

Going from 90% to 99% looks like a small gain, but it cuts the database's work by ten. Misses are what cost you, so count those.

## A harder example

The shop has 2 million titles, but shoppers mostly want the same 50,000. That is the **working set**, and a cache with room for 60,000 rows holds it comfortably at a 99% hit rate.

When a cache is full, its **eviction policy** picks what to drop. A common one is **LRU** (least recently used): drop whatever has gone unread the longest.

Then someone adds a nightly report that reads all 2 million rows through the cache. Each row it touches is now the most recently used, so the bestsellers are pushed out by books nobody will ask for again. Say the hit rate falls to 40%:

```text
average time      1 ms + (0.60 × 50 ms) = 31 ms
database queries  1,000 × 0.60 = 600 a second, up from 10
```

A bigger cache won't fix this unless it holds all 2 million rows. Have the report read the database directly, or use **LFU** (least frequently used), which keeps rows by how often they're read, so a one-time scan can't displace the bestsellers as easily.

## Watch out for

- **Stale copies.** The cache doesn't know when a price changes. [Cache Invalidation](/systems-and-infrastructure/cache-invalidation) covers how to fix that.
- **Empty caches.** After a restart every lookup misses, and the database takes the full load at once (see [Thundering Herd Problem](/systems-and-infrastructure/thundering-herd-problem)).
- **Personal data in a shared cache.** If a CDN stores one customer's basket page, the next customer may see it. Mark such responses `Cache-Control: private`, or `no-store` if nothing should keep them.
- **Adding memory without measuring.** More room helps only if useful rows are being evicted. If little is evicted and the hit rate is still low, the data isn't reused enough or expires too soon.
````

## Procrastination

```markdown
---
title: Procrastination
summary: Putting off a task you care about is usually a way to escape how it makes you feel, so shrink the feeling or remove the escape.
date: 2026-10-18
---

## The essentials

You have an exam on Friday, you want to do well, and you've spent the evening scrolling. That isn't laziness, because a lazy person wouldn't mind. **Procrastination** is delaying something you intend to do even though you expect the delay to leave you worse off.

Psychologists Fuschia Sirois and Timothy Pychyl argue that it's mostly about mood, not time. Opening the book brings up dread, confusion or boredom, and the phone makes that go away in seconds. So a better calendar won't fix it on its own. You have two levers:

- **Shrink the feeling**, by making the next step too small to dread.
- **Remove the escape**, by putting the easy distraction out of reach.

**Rule of thumb.** When you can't start, commit to 10 minutes on the most important piece, with your phone in another room.

## A simple example

It's Monday night and you have 6 chapters to study. "Study 6 chapters" can't be done in one sitting, so it feels like a wall.

Pick chapter 1, since the others build on it, and work for 10 minutes. After that you're allowed to stop. You'll often keep going, because vague dread has turned into specific questions. If you do stop, you're still 10 minutes ahead.

This is a practical trick, not a lab-tested finding.

## A harder example

It's now Wednesday. You lost Monday and Tuesday, and when you finally sit down, chapter 3 makes no sense. Ten minutes no longer sounds small, because two new feelings have joined in.

**Fear of finding out.** A practice quiz might prove how far behind you are, so avoiding it feels safe. Compare the two outcomes, though. A bad quiz tonight shows you what to fix while you still have Thursday. The same quiz on Thursday night leaves no time to fix anything. Waiting is the riskier choice.

**Guilt about the lost days.** Being angry with yourself attaches one more bad feeling to the book. In a study of first-year students by Michael Wohl and colleagues, those who forgave themselves for procrastinating before one exam procrastinated less before the next. That's a link, not proof of cause, but it fits: less guilt means less to avoid.

So admit the two days are gone, take the quiz, and spend your 10 minutes on the weakest part it finds.

## Watch out for

- **Relying on willpower with the phone beside you.** Confusing work makes the phone more tempting, so move the phone before you start. [Focus and Distraction](/focus-and-attention/why-you-cant-focus-anymore) has more ways to do this.
- **Planning as a disguise.** Rewriting your study schedule feels productive, but it can be another way to avoid chapter 1.
- **"Dopamine reset" advice.** Sitting quietly for two minutes before you start may help an urge pass, but no study shows that it resets a "baseline".
- **Forgiveness as permission.** It means admitting the delay and starting now, not deciding that the delay was fine.
```
