---
title: Time, Clocks and Time Zones
summary: When something happened, what time a person meant and how long something took are three different questions, and each needs its own kind of time.
date: 2026-10-07
---

## The essentials

Your service sends each user a reminder at 9:00 in the morning, their time. You also log when it was sent and how long sending took. That's three kinds of time, and mixing them up causes bugs that can stay hidden for months.

- **When it happened.** Store the moment in **UTC**, the world's reference time, which has no daylight saving. It means the same everywhere.
- **What the person meant.** Store the local time and a named zone, such as `9:00, America/New_York`. The gap to UTC changes through the year, so "UTC-5" isn't enough.
- **How long it took.** Use a **monotonic clock**, which only ever moves forward. The normal clock can be corrected while you're measuring.

**Rule of thumb.** Store past events in UTC, future appointments as local time plus a named zone, and measure durations with a monotonic clock. To put events from several machines in order, use a counter, not a timestamp.

## A simple example

The New York user's reminder, worked out by a date library:

```text
winter   9:00 in New York = 14:00 UTC   (5 hours behind)
summer   9:00 in New York = 13:00 UTC   (4 hours behind)
```

If you had stored "14:00 UTC", the reminder would arrive at 10:00 all summer. With the zone's name, the library applies the right rule for each date. It also picks up new rules when a government changes them, as long as you keep it updated.

## A harder example

A cleanup job runs at 2:30 every night, New York time. In spring, the clocks jump from 2:00 to 3:00, so that night has no 2:30. The job may be skipped. In the fall, 1:30 happens twice, so a job set for then may run twice.

Nobody minds which local hour a cleanup runs at, so schedule it in UTC, which never skips or repeats an hour. If a job must follow local time, have each run record its date to stop repeats, and check what your scheduler does with a missing hour.

Then you add a second machine, and its log disagrees with the first:

```text
machine A   14:00:00.004   sent
machine B   14:00:00.002   retried after the send failed
```

Was the retry really first? No. Each machine's clock is off by a little, often several milliseconds, which is called **clock skew**. Here the gap is only 2 ms, so the timestamps can't settle it.

A counter can. If a shared database numbers the events 41 and 42, then 41 was recorded first, whatever the clocks say.

## Watch out for

- **Subtracting normal clock times.** If the clock is set back 2 seconds during a 3-second job, you'll measure 1 second. Use `time.monotonic()` in Python or `performance.now()` in JavaScript.
- **Storing a future meeting only in UTC.** If the zone's rules change before then, the meeting moves. Keep the local time and the zone.
- **Timestamps without a zone.** "2026-03-08 02:30" could be many moments, or none. Always store or send the zone or the UTC offset with it.
- **Seconds in 32 bits.** Counting seconds from 1970, a signed 32-bit number runs out in January 2038. Use 64 bits.
