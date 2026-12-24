---
title: OAuth 2.0 and OpenID Connect
summary: OAuth lets an app use some of your data on another service without your password, and OpenID Connect adds a trustworthy answer to who you are.
date: 2026-09-15
---

## The essentials

A scheduling app called Meetly wants to read your calendar. You could give it your password, but then it could read your email too, and the only way to stop it would be to change the password.

Instead, the calendar service asks you directly: "Let Meetly read your calendar?" If you agree, it gives Meetly a separate key that opens only that, for a limited time, and that you can cancel. The key is an **access token**, and what it allows is its **scope**.

The standard way of handing over such a key is **OAuth 2.0**. It says what an app may do. It doesn't tell the app who you are. **OpenID Connect (OIDC)** adds that, and is what "Log in with Google" uses.

**Rule of thumb.** Use OAuth when an app needs limited access to data it doesn't own. Add OIDC when it also needs to know who the user is. For your own app and your own server, a plain [login session](/security/jwt) is simpler.

## A simple example

```text
1. Meetly sends your browser to the calendar service, asking for
   the scope "read calendar".
2. You log in there and agree. Meetly never sees your password.
3. The service sends your browser back to Meetly with a one-time code.
4. Meetly's server swaps the code for an access token.
5. Meetly calls the calendar service with the token.
```

Why the code, and not the token itself? Step 3 passes through your browser, where the address can end up in its history and in logs. The code is short-lived and works once.

Access tokens often last about an hour. To avoid asking you again, the service can also give Meetly a **refresh token**, used only to get new access tokens.

## A harder example

Meetly releases a phone app. Now the code comes back to the phone, where a malicious app might grab it and swap it first. Meetly's server could prove itself with a password, but a phone app can't hide one, since anyone can take the app apart.

So the app makes up a random secret for each login. In step 1 it sends only a [hash](/computing-fundamentals/encoding-hashing-and-encryption) of the secret, a fingerprint that can't be reversed. In step 4 it sends the secret itself, and the service checks that they match. A stolen code is useless without it. This is **PKCE** (said "pixy"), and it's now advised for every app, not only on phones.

Then Meetly adds "Log in with…". It must not treat an access token as proof of who you are, because that token could have been issued to another app. With OIDC it also gets a signed statement of who you are and which app it's for, called an **ID token**, and checks that it names Meetly.

## Watch out for

- **Skipping the `state` value.** Send a random value in step 1, and check that the same one comes back in step 3. Otherwise an attacker can slip their own login into your user's browser, a form of [CSRF](/security/csrf).
- **Asking for more than you need.** A leaked token can do whatever its scope allows.
- **Matching accounts by email.** Addresses change, and may not be verified. Use the ID token's issuer and user ID (`iss` and `sub`) together.
- **Writing it yourself.** The details are easy to get wrong. Use a well-tested library.
