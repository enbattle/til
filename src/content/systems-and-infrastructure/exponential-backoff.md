---
title: Exponential Backoff and Jitter
summary: After a failure, wait longer before each retry and make the wait random, so that a struggling service isn't hit by everyone at once.
date: 2026-09-14
---

## The essentials

A thousand of your workers send email through one provider. It gets overloaded and starts refusing requests. If every worker retries at once, the provider gets even more traffic at the moment it can least handle it.

Two changes make retries safe for it:

- **Wait longer each time**, usually doubling: 1 second, then 2, 4, 8. A short hiccup is over quickly, and a long outage gets less and less traffic. That's **exponential backoff**.
- **Make the wait random.** All the workers failed at the same moment, so with the same waits they'd all come back at the same moment too. The randomness is called **jitter**.

**Rule of thumb.** Before each retry, wait a random time between zero and a limit that doubles, up to a maximum. Stop after a fixed number of tries. Retry only if the error could go away and repeating the action is safe.

## A simple example

```python
def wait_before_retry(failures, base=1, longest=30):
    limit = min(longest, base * 2 ** (failures - 1))
    return random.uniform(0, limit)
```

```text
failures so far   1    2    3    4    5    6 or more
limit             1 s  2 s  4 s  8 s  16 s 30 s
```

Suppose all 1,000 workers have now failed four times. Without the random part, all 1,000 come back in the same instant, 8 seconds later. With it, they spread over those 8 seconds, which is 1,000 workers ÷ 8 seconds = 125 a second.

## A harder example

One of the errors isn't a refusal. The request timed out, so the provider may have sent the email and only its reply was lost. If you retry, the customer may get it twice. For an email that's annoying. For a payment it's serious.

Waiting longer doesn't help here, because the question isn't when to retry but whether it's safe to. Send an ID with each message that stays the same on every try, so that the provider can spot the repeat (see [Idempotency](/systems-and-infrastructure/idempotency)).

Another message fails because the address is misspelled. It'll fail every time, so don't retry it at all. Sort the errors first:

```text
overloaded (503), too many requests (429)   retry with backoff
timed out                                   retry, if repeating is safe
bad request, address refused                don't retry, report it
```

## Watch out for

- **Retrying forever.** It hides an outage inside a growing pile of work. Set a limit, then put the message aside for someone to look at (see [Message Queues](/systems-and-infrastructure/message-queues)). Make it outlast a normal outage: with the waits above, eight tries end within 1 s + 2 s + 4 s + 8 s + 16 s + 30 s + 30 s = 91 seconds.
- **Ignoring the server's advice.** A `Retry-After` header says how long to wait. Use it in place of your own guess.
- **Retries at every level.** If three services in a row each try 3 times, one failure can become 3 × 3 × 3 = 27 calls. Retry in one place.
- **A long outage.** Backoff slows each worker down, but they all keep trying. A [circuit breaker](/systems-and-infrastructure/circuit-breaker) stops the calls altogether for a while.
