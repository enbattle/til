---
title: Software Design Principles
summary: SoC, SOLID, KISS, DRY, YAGNI and TDD are shorthand for habits that keep code easy to change, and each does harm when followed blindly.
date: 2026-10-14
---

## The essentials

Your shop's checkout is one function. It adds up the prices, charges the card and emails the receipt. To change the wording of the receipt, you have to edit the code that charges cards, and a slip there costs money.

The principles you'll hear about in code reviews are shorthand for habits that prevent this kind of trouble. They answer four questions:

- **Where should I split the code?** Keep each job in its own place. That's **SoC** (separation of concerns). **SOLID** is five rules for arranging classes so that they're easy to change.
- **What should I share?** Keep each piece of knowledge in one place: **DRY** (don't repeat yourself).
- **What should I leave out?** Choose the simplest design that does the job: **KISS** (keep it simple, stupid). Don't build for needs you only imagine: **YAGNI** (you aren't gonna need it).
- **In what order?** Write a small failing test, then the code that passes it. That's **TDD** (test-driven development).

**Rule of thumb.** Write the simplest code that meets today's need, starting with its test. Add a split or a shared helper only when you can name the change or the test it will make easier.

## A simple example

Here's that checkout:

```python
def checkout(cart, card, email):
    total = sum(item.price for item in cart)
    stripe.charge(card, total)
    smtp.send(email, f"Thanks! You paid {total}")
```

Give each job its own function (SoC). And if the cart page adds up prices too, both should call one `price(cart)`, or a new discount may reach only one of them (DRY).

Start with a test, such as `assert price(cart_of(20, 5)) == 25`. It fails, because `price` doesn't exist yet. Write `price`, and it passes (TDD). Then the rest:

```python
def checkout(cart, payment, email):
    total = price(cart)
    payment.charge(total)
    send_receipt(email, total)
```

Payment is now passed in. A test can hand over a fake one, and PayPal can be added without editing `checkout`. Much of SOLID is about arrangements like this. You could also build a plug-in system for payment providers, but one extra argument does the job (KISS).

## A harder example

The receipt email and the order page both show the total as "$19.99", with the same three lines of code. DRY seems to say "share them", so you do.

Then the email needs plain text, and the page needs each visitor's local style. The helper gains one option, then three more. Soon it's harder to change than two copies were.

The two pieces of code looked the same, but they weren't the same knowledge. The price has to match everywhere. The way a page and an email display it doesn't. So DRY was right for `price`, and wrong here.

When you can't tell, leave the copies alone and wait for a third. By then it's easier to see what they really share.

## Watch out for

- **Building for an imagined switch.** An extra layer "in case we change providers" is what YAGNI warns about. A second provider, or a test that needs a fake, is a real reason.
- **Splitting until nothing is readable.** Ten three-line functions across five files can be harder to follow than one of thirty lines.
- **Quoting an acronym as an argument.** "It isn't SOLID" convinces nobody. Say what will be hard to change, and why that change is likely.
- **Memorizing SOLID before you need it.** Its five rules are single responsibility, open/closed, Liskov substitution, interface segregation and dependency inversion. Look each one up when a class becomes hard to change or test.
