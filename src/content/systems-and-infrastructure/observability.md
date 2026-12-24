---
title: Observability
summary: Metrics tell you that something is wrong, traces show where, and logs explain why, as long as you can connect the three.
date: 2026-09-14
---

## The essentials

At 2:10 p.m. a customer writes that paying takes forever. It works on your laptop, and you can't pause the live system to look inside. All you have is what the system reports about itself. How well you can work out what's happening from that is its **observability**.

There are three main kinds of report, and each answers one question:

- **Is something wrong?** Numbers measured over time, such as requests a second or the share that fail. These are **metrics**.
- **Where?** The path of one request through every service, with the time each step took. That's a **trace**.
- **Why?** A line written by the program about one event, such as an error and what caused it. These lines are **logs**.

**Rule of thumb.** Let metrics raise the alarm, use a trace to find the place, and read the logs for the reason. If only some users are affected, start by grouping the logs. For that to work, give each request an ID, and put it and a few useful details on every log line.

## A simple example

Your checkout's slowest 1% of requests normally take 0.8 seconds. At 2:10 that jumps to 5 seconds, and an alert goes off. You open the trace of one slow request:

```text
prices                      0.1 s
stock                       0.2 s
payment provider, 3 tries   4.2 s
everything else             0.5 s
total                       5.0 s
```

So it's the payment call. You search the logs for that request's ID, and find three lines that say "timed out: card network degraded". The problem is the provider's.

Had you started with the logs, you'd have been searching millions of lines, most of them about requests that were fine.

## A harder example

A week later, customers complain that payments fail, but no alert has gone off:

```text
10,000 payments an hour, 50 failed = 0.5%
the alert is set at 2%
```

The metric adds everyone together, so a small group in real trouble disappears in it. And a trace shows one failed payment, not what the failures have in common.

This time the logs come first. Each line records the app version, country and card type as separate fields, so you can compare the failures for each:

```text
app version 5.2      48 failed of   400 payments = 12%
all other versions    2 failed of 9,600 payments ≈ 0.02%
```

Version 5.2 went out this morning. You could find that only because someone had put the version on every line. Compare shares, not counts, or you'll blame whichever version most people use.

## Watch out for

- **Splitting a metric by customer.** Most tools store a separate series for each value, so a million customers means a million series and a large bill. Put customer IDs in logs and traces.
- **Keeping every trace.** At high traffic that costs a lot. Keep a small share of normal requests, and all the slow and failed ones.
- **Private data in logs.** Card numbers and passwords end up copied to many places. Remove them before the line is written.
- **Alerts nobody acts on.** Alert on what users feel, such as slow or failed payments. A busy CPU by itself may be fine.
