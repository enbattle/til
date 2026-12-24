---
title: Self-Healing Systems
summary: A platform can restart or replace broken copies of your service on its own, as long as its checks look at the right thing and it knows when to slow down.
date: 2026-09-21
---

## The essentials

Your checkout runs as four identical copies. At 3 a.m. one of them freezes. It's still running, but it answers nobody. You'd rather not be woken for that, because the cure is simple: restart it.

The platform that runs your copies, such as Kubernetes, can do it for you. That makes it a **self-healing system**. Every few seconds it asks each copy a small question, called a **health check**, and acts when the answers stop. There are two questions, with different cures:

- **Is it stuck?** If so, restart it. This is a **liveness check**.
- **Can it take requests right now?** If not, stop sending it any, but leave it running. This is a **readiness check**.

**Rule of thumb.** Let the platform fix common failures, but restart a copy only for a problem that a restart can cure. Make repeated repairs slow down, and treat a rising number of restarts as a bug.

## A simple example

```text
liveness    every 10 s, restart after 3 failures in a row
readiness   every 5 s, stop sending requests after 2 failures in a row
```

The frozen copy fails its liveness check three times, so it's restarted after about 3 × 10 seconds = 30 seconds. Its readiness check fails sooner, after about 2 × 5 seconds = 10 seconds, and from then on the other three copies take its requests. You read about it in the morning.

The restarted copy needs 40 seconds to load its data. It's alive but not ready, so nobody is sent to it yet. It also needs to be left alone. If the liveness check counted against it during those 40 seconds, it would be restarted at 30, again and again. Kubernetes has a separate check for this, called a **startup probe**.

## A harder example

Someone improves the liveness check, so that it also tests the database connection. That sounds more thorough.

Then the database has a bad minute. All four copies fail the check together, and all four are restarted. Now nothing is running, and when they come back they all reconnect at once to a database that was already struggling. A slow minute has become an outage.

Restarting the copies could never have fixed the database. So the liveness check should look only at the copy itself. For a database that's slow or down, let the copies stay up and give a clear error, or use a [circuit breaker](/systems-and-infrastructure/circuit-breaker).

The database can heal itself too, by promoting a standby copy, which is called **failover**. That needs more care. If the old one was only cut off and not dead, there are now two databases accepting orders. Make sure the old one is shut out before the new one takes over (see [Read Replicas](/systems-and-infrastructure/read-replicas)).

## Watch out for

- **Restarting forever.** A bad setting crashes every new copy as it starts. The platform should wait longer each time, and tell someone.
- **Acting on one slow answer.** A copy can bounce in and out of service all day. Require several failures in a row, and several successes before trusting it again.
- **Restarts that hide a bug.** A memory leak that's "fixed" by a restart every few hours gets worse as traffic grows. Count restarts, and alert when the number climbs.
- **Losing work in progress.** A restart cuts off requests halfway, so callers need [retries that are safe to repeat](/systems-and-infrastructure/idempotency).
