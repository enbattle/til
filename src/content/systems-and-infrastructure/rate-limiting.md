---
title: Rate Limiting
summary: Cap how many requests each client may make, so that one can't use up everything, and keep the count where all your servers can see it.
date: 2026-09-14
---

## The essentials

Anyone with an account can create short links through your service. One customer's faulty script calls it in a loop, thousands of times a second, and everyone else gets errors.

So limit each customer to, say, 60 requests a minute, and refuse the rest. The usual answer is the status code `429 Too Many Requests`, with a `Retry-After` header that says when to try again. This is **rate limiting**. A well-behaved client then waits before retrying, using [exponential backoff](/systems-and-infrastructure/exponential-backoff).

You need a way to count that's fair to normal use, which comes in bursts. A common one gives each customer a bucket of tokens. Every request takes a token, and new ones drip in at a steady rate. When the bucket is empty, requests are refused. That's a **token bucket**: its size sets the largest burst, and the drip sets the average.

**Rule of thumb.** Limit each client with a token bucket. Keep the count in one store that all your servers share, and change it in a single step.

## A simple example

Why not just count requests in each clock minute? Because of the edge between two minutes:

```text
12:00:59   60 requests   allowed, the last second of one minute
12:01:00   60 requests   allowed, the counter has just been reset
           120 requests within two seconds
```

Now a bucket that holds 10 tokens and gains 1 a second, which is 60 a minute:

```text
quiet for a while    the bucket is full, with 10
10 requests at once  all allowed, 0 left
an 11th              refused
1 second later       one more is allowed
```

A person clicking quickly never notices the limit. The script gets its 10, and then one a second.

## A harder example

The service now runs on ten servers, each with its own buckets. The script's requests are spread across all of them:

```text
10 servers × 60 a minute = 600 a minute
```

So keep the buckets in a shared store such as Redis. This costs one short network trip for each request.

Then the limit still leaks a little. Two servers read "1 token left" at the same moment, both allow a request, and both write 0. That's a [race condition](/systems-and-infrastructure/race-conditions). Do the reading, checking and writing as one step inside Redis, in a small script.

And if Redis is down? Decide now. For creating links, let requests through. For password attempts, refusing them is safer, because the limit is what stops someone from guessing.

## Watch out for

- **Expecting an exact limit.** A full bucket plus a minute of new tokens allows 10 + 60 = 70 in one minute. If 60 must never be passed, use 10 tokens and 50 new ones a minute.
- **Trusting an estimate.** A cheap way to smooth the edge between minutes is a **sliding window counter**, which adds this minute's count to part of the last one's. Fifteen seconds in, with 40 last minute and 30 so far, that's 40 × 0.75 + 30 = 60. But it assumes that last minute's requests were spread evenly. If they all came at the end, it can briefly let through nearly double.
- **Counting by network address.** A whole office can share one address, and an attacker can use thousands. Count by account where you can.
- **One limit for everything.** Reading a link is cheap, and creating one isn't. Give expensive actions a lower limit.
