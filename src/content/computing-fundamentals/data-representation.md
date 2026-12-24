---
title: Data Representation
summary: Numbers and text are stored in fixed shapes with limits, which is why big IDs change, cents go missing and one emoji counts as several characters.
date: 2026-10-07
---

## The essentials

One line of an order reads: 3 cups of "Café 👍🏽" at $19.99, order number 9007199254740993. A computer stores all of it as **bytes**, groups of eight 0s and 1s. Each kind of value has its own agreed shape, and each shape has a limit that can quietly change your data:

- **Whole numbers** have a fixed size. A 32-bit integer stops at about 2.1 billion.
- **Decimals** are usually stored as **floating point**, which keeps a limited number of binary digits. Many simple fractions, such as 0.1, have no exact form.
- **Text** is a list of numbered characters, stored as bytes by an **encoding**. The usual one is **UTF-8**, which uses 1 to 4 bytes for each.

**Rule of thumb.** Choose a shape that fits the worst value it must hold: 64-bit integers for IDs, and whole cents or a decimal type for money. For text, say what you're counting. Whenever data moves to another system, check that both sides read it the same way.

## A simple example

The price goes wrong first. In most languages:

```text
0.1 + 0.2          = 0.30000000000000004
19.99 × 100        = 1998.9999999999998    (cut to a whole number: 1998)
```

Each error is tiny, but totals stop matching to the cent. So store the price as a whole number of cents. 3 × 1999 = 5997 is exact, and you add the decimal point only to display it.

## A harder example

The order now goes to a browser as JSON, and the order number comes out different:

```text
sent       9007199254740993
received   9007199254740992
```

It fit your database's 64-bit integer. But JavaScript reads every JSON number as floating point, which is exact for whole numbers only up to 9,007,199,254,740,992. So send large IDs as text.

Text has its own surprise. How long is "Café 👍🏽"?

| What you count                | Length |
| ----------------------------- | ------ |
| Symbols a person sees         | 6      |
| Numbered characters (Unicode) | 7      |
| JavaScript's `.length`        | 9      |
| Bytes in UTF-8                | 14     |

The thumb and its skin tone are two characters drawn as one. JavaScript counts each of those two as 2, so 5 + 2 + 2 = 9. In UTF-8, "é" takes 2 bytes and each of those two takes 4, so 4 + 2 + 4 + 4 = 14 with the space. Use bytes for storage limits, and visible symbols for a "40 characters max" box.

## Watch out for

- **Running out of IDs.** A 32-bit ID column fails after 2,147,483,647 rows. Changing it on a huge table is painful, so start with 64 bits.
- **Overflow without an error.** In many languages, going past the limit wraps around to a negative number and carries on. Check before adding values that could be large.
- **Cutting text by bytes.** You can slice a character in half and store garbage. Use a function that knows about characters.
- **Changing a binary format.** Formats such as Protocol Buffers save space by sending field numbers instead of names. Never reuse an old number, or older readers will take the new value for the old field.
