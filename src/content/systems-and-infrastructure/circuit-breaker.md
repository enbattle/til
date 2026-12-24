---
title: Circuit Breaker
summary: When a service you depend on keeps failing, stop calling it for a while, so that you don't freeze along with it and it has room to recover.
date: 2026-09-14
---

## The essentials

Your checkout calls a payment provider for every order. One day the provider stops answering. Your calls don't fail, they wait, and each waiting call holds one of your server's threads. Soon every thread is waiting, and your whole site is down, even the pages that never needed the provider.

The fix is to stop calling when calls are clearly failing. A small wrapper around the call counts failures, and is always in one of three states:

- Calls go through as normal. It's **closed**, like a switch that lets power flow.
- After too many failures, every call fails at once without being sent. It's **open**.
- After a pause, one trial call is let through. It's **half-open**. If the call works, it closes. If not, it opens again.

The wrapper is a **circuit breaker**, named after the switch that cuts the power before a wire overheats.

**Rule of thumb.** Put a short timeout and a circuit breaker around each service that could hang. Count only failures that mean the service is unhealthy, and decide in advance what users see while the breaker is open.

## A simple example

Checkout takes 200 orders a second and has 200 threads. A normal payment takes 0.1 seconds:

```text
normal                     200 a second × 0.1 s = 20 threads busy
provider hangs, 10 s limit 200 a second × 10 s  = 2,000 needed, only 200 exist
                           all taken after 200 ÷ 200 a second = 1 second
```

Now shorten the limit to 0.5 seconds, and open the breaker after 5 failures in a row:

```text
before it opens   200 a second × 0.5 s = 100 threads busy, so the site keeps working
while it's open   calls fail at once, so almost no threads are held
after 30 s        one trial call decides whether to close it
```

In those 30 seconds the provider is spared 30 seconds × 200 a second = 6,000 calls, which helps if it was failing from overload.

## A harder example

A week later, the breaker opens while the provider is perfectly healthy. Someone was testing stolen cards, and five in a row were declined. Your breaker counted five failures and stopped payments for everyone.

A declined card is the provider doing its job. Count only what suggests it's in trouble: timeouts, failed connections and server errors.

Next comes a real outage, and you've signed up a second provider for exactly this. While the breaker is open, new orders go there. But what about the calls that timed out just before it opened? A timeout doesn't tell you whether the card was charged. Send one of those to the second provider, and the customer may pay twice. Mark them as uncertain, and check with the first provider when it's back.

## Watch out for

- **Relying on the breaker without a timeout.** A hanging call isn't a failure until it times out. With a 10-second limit, your threads are gone before the breaker notices.
- **Letting everyone through at half-open.** If all 200 orders a second go out as "trials", they can knock over a service that was just recovering. Allow one or a few.
- **One breaker for everything.** A broken email service shouldn't stop payments. Give each service its own.
- **Using it for brief blips.** For a single failed call, a retry with [exponential backoff](/systems-and-infrastructure/exponential-backoff) is enough, if repeating the call is safe (see [Idempotency](/systems-and-infrastructure/idempotency)). The breaker is for failures that last.
