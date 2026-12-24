---
title: Backpressure
summary: When work arrives faster than it can be handled, make the sender wait or drop some of it on purpose, because an unlimited queue only delays the crash.
date: 2026-09-15
---

## The essentials

Your service exports a customer's order history. It reads rows from a database, which can supply 1,000,000 a second, and sends them to a browser on hotel Wi-Fi, which can take 10,000. The rest wait in memory. Nothing looks broken, but the pile grows every second until the process runs out of memory.

The missing piece is a way for the slow side to tell the fast side to wait. That signal is **backpressure**. It starts with a limit on how much may pile up, called a **bounded buffer**. When the buffer is full, you have two choices: make the sender wait, or drop something.

Having no limit isn't a third choice. It lets the machine decide for you, at the worst moment.

**Rule of thumb.** Put a limit on every buffer between a fast step and a slow one. When it fills, make the sender wait if the work is still worth doing late, and drop work if it isn't.

## A simple example

Without a limit, at 200 bytes a row:

```text
piling up     1,000,000 a second − 10,000 a second = 990,000 rows a second
memory        990,000 a second × 200 bytes         ≈ 200 MB a second
8 GB is full  8,000 MB ÷ 200 MB a second           = 40 seconds
```

A limit of 1,000 rows fixes it:

```python
buffer = Queue(maxsize=1_000)

def read_rows():
    for row in db.stream("SELECT * FROM orders"):
        buffer.put(row)  # waits while the buffer is full

def send_rows():
    while True:
        browser.send(buffer.get())
```

Now the reading slows down to the speed of the Wi-Fi. The buffer never holds more than 1,000 × 200 bytes = 200 KB, and no row is lost.

## A harder example

Next you build a page of live stock prices. The exchange sends 500 updates a second, and one customer's phone can take only 50. You reuse the same buffer, limited to 1,000 updates.

It fills, and now waiting is the wrong answer. The exchange won't pause for one phone. And the phone is always showing old prices, because each update has to get through a full buffer first:

```text
1,000 updates waiting ÷ 50 a second = 20 seconds old
```

An old price is worthless once a new one exists. So keep only the latest price for each stock, and overwrite it when a newer one arrives. The phone skips most updates, and what it shows is nearly current.

## Watch out for

- **One step without a limit.** If any step copies rows into an unlimited list, or starts a background task for each one, the signal stops there and the pile grows there.
- **Ignoring the signal.** Many streaming tools tell you when to stop. In Node.js, `write()` returns `false` when its buffer is full, but it still accepts more if you carry on.
- **One slow receiver holding up everyone.** Give each customer their own buffer, and disconnect one that stays full for too long.
- **Forgetting the callers.** Between services, a full [queue](/systems-and-infrastructure/message-queues) means rejecting new work. Callers need to know that they should slow down and try later, or they'll make it worse by retrying at once.
