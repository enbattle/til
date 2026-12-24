---
title: Message Queues and Dead Letter Queues
summary: A queue holds work until something is ready to do it, tries again when that fails, and sets aside the work that can never succeed.
date: 2026-09-21
---

## The essentials

Someone signs up, and your server has to send a welcome email. If it sends the email right away, the sign-up is as slow as the email provider, and fails whenever the provider is down.

So the server writes a small note, "email user 42", to a separate service, and answers the user at once. Another program picks up the note and sends the email when it can. The service holding the notes is a **message queue**.

If the program fails partway, the queue hands out the note again. The price is that a note may be handled twice. And one that fails every time would go round forever, so after several tries it's moved to a second queue for a person to look at, called a **dead letter queue**.

**Rule of thumb.** Use a queue for work the caller doesn't need the result of. Make the work safe to repeat, and set an alert on the dead letter queue.

## A simple example

```text
sign-up server   →   queue   →   email worker   →   email provider
adds a message       keeps it    takes it, sends
in a few ms                      the email, confirms
```

The provider goes down for ten minutes, with 5 sign-ups a second. The messages wait: 5 a second × 600 seconds = 3,000 of them. No sign-up fails. When the provider returns, a worker that sends 20 a second gains 15 on the line each second, and clears it in 3,000 ÷ 15 a second = 200 seconds.

If you need to catch up faster, add workers. Each message goes to one of them.

## A harder example

A worker sends user 42's email, and crashes before telling the queue. The queue can't know whether the email went out. It deletes a message only when the worker confirms, so after a set time it hands this one to another worker, and the user gets two emails.

This is **at-least-once delivery**, and it's what most queues promise. So send the message's ID to the provider too, if it can ignore repeats. When the work is a change in your own database, save the ID in the same transaction, and skip any you already have (see [Idempotency](/systems-and-infrastructure/idempotency)).

Then user 43 mistypes their address, and the provider refuses it. No retry will help. Set a limit of, say, five tries:

```text
try 1 to 5   refused each time
then         moved to the dead letter queue, and an alert is sent
```

Someone fixes the address and puts the message back. Meanwhile, everyone else's email has kept moving.

Don't let the ten-minute outage use up those tries as well. When the provider is down, pause the workers or wait longer between tries, so that good messages don't end up in the dead letter queue.

## Watch out for

- **Work that depends on order.** With two workers, a later message can finish first. Many queues can keep order within a group, such as all the messages for one user.
- **A time limit shorter than the job.** If the queue waits 30 seconds for a confirmation and the job takes 60, every job is handed out twice.
- **A line that never shrinks.** A queue smooths out bursts. If work always arrives faster than it's done, the delay only grows (see [Backpressure](/systems-and-infrastructure/backpressure)).
- **Putting a queue where the user needs an answer.** Someone watching a payment spinner needs a yes or no. Call the service directly.
