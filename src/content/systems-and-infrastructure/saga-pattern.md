---
title: Sagas and Workflow Engines
summary: A saga splits an operation across services into steps that can each be undone, and a workflow engine remembers how far it got when something crashes.
date: 2026-09-15
---

## The essentials

A customer buys a laptop. The inventory service reserves it, the payment service charges the card, and then the shipping service can't book a courier. The customer has paid for something that isn't coming.

In one database, a transaction would undo everything. Here each service has its own database. Protocols that commit across several databases exist, but they hold locks in all of them until every one agrees, so one failure can block the rest.

Instead, run the steps one at a time and give each one a matching undo step. If a step fails, run the undo steps for the ones already done, newest first. That is a **saga**, and each undo is a **compensating transaction**.

Something must also remember how far each order got, in case a server crashes halfway. A **workflow engine**, such as Temporal or AWS Step Functions, saves progress after every step and resumes from there.

**Rule of thumb.** If the data lives in one database, use an ordinary transaction. If it spans services, use a saga, and add a workflow engine once the steps involve long waits or many branches.

## A simple example

Each checkout step has its undo:

| Step               | Undo                    |
| ------------------ | ----------------------- |
| Reserve the laptop | Release the reservation |
| Charge the card    | Refund the charge       |
| Book the courier   | Cancel the booking      |

The courier booking fails, so the saga refunds the card, then releases the laptop. The order ends with nothing reserved and nothing charged.

The order of steps matters too. Anything you can't take back, such as the confirmation email, goes last.

## A harder example

Now the warehouse must confirm each order, which can take three days, and there are branches for backorders and partial refunds.

Until now, the services could simply react to each other's events: payments hears "laptop reserved" and charges the card. This is **choreography**. There's no coordinator to break, but no single place shows the whole flow, and with this many branches it gets hard to follow.

The other way is one coordinator that calls each service in turn. This is **orchestration**.

Written by hand, that coordinator needs a table of progress, retries, a timer for the three days, and a job that finds stuck orders. A workflow engine provides all of that, and you write only the steps and their undos.

It still can't promise that a step runs once. If a worker charges the card and dies before the engine records it, the engine runs the step again.

## Watch out for

- **Steps that run twice.** Send a key built from the order and the step with every call, so a repeat is recognized and the card is charged once (see [Idempotency](/systems-and-infrastructure/idempotency)).
- **Treating an undo as a rollback.** The charge was real until the refund arrived, and other shoppers saw the laptop as sold out. Show the order as "pending" until the saga finishes.
- **Undo steps that fail.** Retry them, then hand them to a person. Choose undos that can always succeed in the end, as a refund usually can.
- **Losing the event between steps.** A service can save its change and crash before announcing it. The [outbox pattern](/systems-and-infrastructure/outbox-pattern) closes that gap.
