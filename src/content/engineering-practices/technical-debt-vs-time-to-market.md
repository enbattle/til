---
title: Technical Debt vs. Time to Market
summary: A shortcut that ships sooner is like a loan, worth taking when being early gains you something and manageable when you write down what you owe.
date: 2026-09-14
---

## The essentials

Your new online store needs shipping costs. The proper way asks carriers for live prices, and takes two weeks. Or you can type a table of flat prices for your four regions into the code and launch tomorrow.

How long it takes to reach real users is your **time to market**. The future cost of a shortcut is **technical debt**. It works like a loan: you get something now, and you pay interest, because every later change near the shortcut takes longer.

Neither "always do it properly" nor "always ship fast" is right. It depends on what being early gets you.

**Rule of thumb.** Take a shortcut when shipping sooner teaches you something or wins something that a later date would lose. Write down what you skipped, and what should make you go back to it.

## A simple example

You don't yet know if anyone will buy from this store, so the table is a good loan:

- **Nobody buys.** You throw the store away, and you never spent the two weeks.
- **People buy.** You've had two extra weeks of real sales, and now you know the proper version is worth building.

Record it where the next person will see it:

```text
# SHORTCUT: flat shipping rates for our 4 launch regions.
# Replace with live carrier prices before adding a 5th region. Ticket #212
```

The last line matters most. "Clean this up someday" rarely happens. "Before adding a 5th region" tells someone exactly when to act.

## A harder example

The store takes off. Free shipping, tax and refunds have all been built on top of the table. A fifth region is due next week, and replacing the table now means changing all of them. The two weeks have become five.

You could add one more row. It would work, and it's tempting every time. But each new feature on top of the table raises the price of leaving it. And you know now that the store is here to stay, so the shortcut has nothing left to teach you.

So this time the choice flips. Pay the debt before you add the region, and tell the business why it will take five weeks. If the launch date itself is worth a lot, such as a signed contract, add the row and put a fixed start date on the replacement.

## Watch out for

- **Debt nobody wrote down.** The next person finds the table only when a customer is charged the wrong price. A comment and a ticket take two minutes.
- **Shortcuts in the wrong places.** Payments, security and stored data are expensive to fix later, and mistakes there hurt people. Do those properly the first time.
- **Calling all old code "debt".** Ugly code that nobody has to change costs almost nothing. Pay off what slows down the work you're doing now.
- **A rewrite of everything.** It can stop new features for months, and it often fails. Replace one piece at a time.
