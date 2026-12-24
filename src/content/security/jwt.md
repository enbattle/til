---
title: JSON Web Tokens (JWT)
summary: A signed token lets any server check who is calling without looking anything up, but it stays valid until it expires, even if you want to cancel it.
date: 2026-09-14
---

## The essentials

Priya logs in to your notes app, which runs on three servers. Her next request may reach any of them. How does that server know it's her?

The usual answer is a **session**: store "this is Priya" in a shared database, and give her browser a random ID in a cookie. Every request then needs a lookup.

To skip the lookup, let the token carry the facts itself: "user 42, valid until 3:00". So that nobody can edit it, the server adds a code that only the holder of a secret key can produce. That code is a **signature**, and any of your servers can check it. In a standard format, the whole thing is a **JSON Web Token (JWT)**.

The price is control. Nothing is stored, so there's nothing to delete. A stolen token works until it expires.

**Rule of thumb.** Use a session cookie for an ordinary web app. Use JWTs when several services or domains have to check who is calling, and make them expire within minutes.

## A simple example

A JWT has three parts, joined by dots:

```text
header      {"alg": "HS256", "typ": "JWT"}
payload     {"sub": "user_42", "role": "admin", "exp": 1735693200}
signature   made from both of those and the secret key
```

`sub` says who it's about, and `exp` says when it expires. If Priya changes "user_42" to "user_1", the signature no longer matches, and the server refuses it.

The first two parts are only [encoded, not encrypted](/computing-fundamentals/encoding-hashing-and-encryption). Anyone holding the token can read them, so put no secrets there.

If other services need to check tokens too, sign with a key pair. The private key makes signatures, and the public key can only check them.

## A harder example

Priya's laptop is stolen, and she clicks "log out everywhere". With sessions, you delete her records and it's done. With JWTs, the thief's token keeps working.

You could check a list of cancelled tokens on every request, but that's the lookup you were avoiding. The usual compromise uses two tokens:

```text
JWT             lasts 15 minutes   checked with no lookup
refresh token   lasts weeks        checked in the database, only to get a new JWT
```

Cancel the refresh token, and the thief is out within 15 minutes. If even that is too long, as it might be at a bank, use sessions.

## Watch out for

- **Letting the token choose how it's checked.** The header names the signing method, and an attacker can change it to `none`. Fix the method in your code and refuse any other.
- **Checking only the signature.** Also check that it hasn't expired, and that it was issued by who you expect (`iss`) and for your service (`aud`).
- **Keeping it where scripts can read it.** A token in `localStorage` can be copied by any [injected script](/security/xss). A cookie marked `HttpOnly` prevents that, but then other sites can trigger requests that carry it, so protect against [CSRF](/security/csrf).
- **Stale facts.** If Priya stops being an admin, her token says she is one until it expires. Look up important permissions fresh.
