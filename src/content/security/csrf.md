---
title: Cross-Site Request Forgery (CSRF)
summary: Another site can make your browser send a request to a site you're logged in to, so the server has to check that the request came from its own page.
date: 2026-09-14
---

## The essentials

You're logged in to your bank. In another tab you open a harmless-looking page, and it quietly submits a hidden form to `bank.com/transfer`. Your browser may attach your bank's login cookie, and then the bank sees a normal request from you. The money goes.

The bank asked "is this person logged in?" It should also have asked "did this come from my own page?" Tricking a browser into sending a request like this is **cross-site request forgery (CSRF)**.

It can happen whenever the browser attaches the login by itself and the request changes something.

**Rule of thumb.** If you use cookies for login, mark them `SameSite`, which stops the browser from attaching them to most requests from other sites. Also require a secret value from your own page on every request that changes something. Never change anything on a `GET`.

## A simple example

This is all the attacker's page needs:

```html
<form action="https://bank.com/transfer" method="POST">
  <input type="hidden" name="to" value="attacker" />
  <input type="hidden" name="amount" value="5000" />
</form>
<script>
  document.forms[0].submit();
</script>
```

The first defense is one setting on the cookie:

```text
Set-Cookie: session=abc123; SameSite=Lax; Secure; HttpOnly
```

With `SameSite=Lax`, the browser leaves the cookie off a `POST` that comes from another site. The forged transfer arrives with no login and fails. Following an ordinary link to the bank still works. Some browsers do this by default, but not all, so set it yourself.

## A harder example

Is `Lax` enough? The bank also has an old link, `GET /transfer?to=…&amount=…`. The attacker sends your browser to it. That looks like following a link, so the cookie goes along and the money moves. That's why a `GET` must never change anything.

There's another gap. `SameSite` looks at the whole site, so a hacked `blog.bank.com` counts as the same site as `bank.com`.

So add a check of your own. The bank puts a random secret in each of its forms, and stores it with your session. A request without the right value is refused. This is a **CSRF token**. The attacker can't copy it from the bank's page, because a page can't read pages from another host. That rule is stricter than `SameSite`, so it stops `blog.bank.com` too (see [Same-Origin Policy and CORS](/security/same-origin-policy-and-cors)).

## Watch out for

- **Expecting CORS to stop it.** CORS settings decide who may read a response. The forged request does its damage without reading anything.
- **Skipping the check when the token is missing.** Some code compares the token only if one was sent. No token has to mean no.
- **Scripts injected into your own page.** They can read the token and send it, so [cross-site scripting](/security/xss) defeats these defenses. Fix that as well.
- **Adding tokens where they aren't needed.** If your own code puts the login in a header, not a cookie, the browser never sends it by itself, and this attack doesn't work (see [JWT](/security/jwt) for the trade-offs).
