---
title: Encoding, Hashing and Encryption
summary: Encoding changes a value's format and hides nothing, hashing makes a one-way fingerprint, and encryption can be undone only with a key.
date: 2026-10-07
---

## The essentials

Your sign-up service receives a profile photo, a password and a card number. Someone says "encrypt it all", but each one needs a different tool, because you need to do different things with it later.

- **The photo** has to fit in a text format such as JSON. Rewrite it with a public rule that anyone can reverse. That's **encoding**, and it protects nothing.
- **The password** never has to be read again, only checked. Turn it into a fixed-size fingerprint that can't be turned back. That's **hashing**.
- **The card number** has to be read again to charge it. Scramble it so that only someone with a secret **key** can recover it. That's **encryption**.

**Rule of thumb.** Ask what you'll do with the data later. Encode it to fit a format, hash it if you only need to check for a match, and encrypt it if you must read it back. Then protect the key as carefully as the data.

## A simple example

```text
encode   photo bytes        →  "iVBORw0KGgo…"       anyone can turn it back
hash     "hunter2"          →  "f52fbd32b2b3b86f…"  can't be turned back
encrypt  "4242 4242…" + key →  "x9Kf02…"            can be turned back with the key
```

The photo uses **Base64**, which writes any bytes as letters, digits and a few symbols, about a third longer.

At login, you hash the password that was typed and compare it with the stored hash. If your database leaks, the attacker gets hashes, not passwords.

## A harder example

But they can guess. An ordinary hash such as SHA-256 is built to be fast, so one graphics card can try billions of passwords a second. And two people who both chose "hunter2" have the same hash, so cracking one cracks both.

Password hashes fix both problems. **Argon2** and **bcrypt** are slow on purpose. They also mix in a random value for each user, called a **salt**, so equal passwords get different hashes.

The card number has another problem. A customer's browser must encrypt it before sending, but sending the key along would hand it to anyone listening. So use two matching keys. The **public key** can be given to anyone, and locks. The **private key** stays on your server, and unlocks.

The pair also works as proof. Only the private key can produce a **signature** for a piece of data, and anyone with the public key can check it.

HTTPS uses such a pair to prove who the server is, while both sides agree on a fresh shared key for the data itself (see [HTTP and HTTPS](/computing-fundamentals/http-and-https)).

## Watch out for

- **Mistaking Base64 for protection.** It looks scrambled, and anyone can undo it in one step.
- **Keeping the key beside the data.** Whoever steals the database gets both. Use a separate key service, or let a payment provider hold the cards.
- **Assuming encrypted means unchanged.** To detect tampering, attach a signature, or a hash mixed with a shared key, called an **HMAC**. A [JWT](/security/jwt) is signed this way, but anyone can still read it.
- **Old or homemade methods.** MD5 and SHA-1 can be fooled by two files with the same hash. Use current, well-tested libraries.
