---
title: Cross-Site Scripting (XSS)
summary: If your page shows a visitor's text as HTML, that text can run as code in everyone else's browser, so let your framework turn it into plain text.
date: 2026-09-14
---

## The essentials

Your blog has a comment box. A visitor posts a comment that is really a piece of HTML with JavaScript in it. Your page inserts it as it is, and the code runs in the browser of everyone who reads the post.

It runs as part of your site. So it can do what your own scripts can: act as the logged-in reader, read what's on the page or show a fake login form. This is **cross-site scripting (XSS)**.

The cause is the same as in [SQL injection](/security/sql-injection): text that should be data gets treated as code. The fix is to convert it for the place where it lands, so that `<` is shown as a character and doesn't start a tag. That's **escaping**, and most modern frameworks do it for you.

**Rule of thumb.** Treat any text you didn't write as hostile. Let your framework escape it, check any link it supplies, and when you have to allow some HTML, clean it with a well-known library.

## A simple example

```js
// Dangerous: the comment is read as HTML
box.innerHTML = comment;

// Safe: the comment is shown as text
box.textContent = comment;
```

Now someone posts this:

```html
<img src="x" onerror="fetch('/account/delete', { method: 'POST' })" />
```

With the first version, the image fails to load and the attacker's code runs. With the second, readers see the odd text and nothing happens. In React, `<p>{comment}</p>` is safe in the same way.

Notice that there's no `<script>` tag in it. Removing those tags wouldn't have helped, because there are many other ways to run code.

## A harder example

Next, you want to allow bold and links in comments. You can't escape everything any more, because some of the HTML has to work.

Don't write your own filter. Use a maintained **sanitizer**, such as DOMPurify, which keeps a list of safe tags and attributes and drops the rest, `onerror` included.

You also let commenters add a link to their website. You escape it, and it's still dangerous:

```html
<a href="javascript:stealAccount()">My website</a>
```

There was nothing to escape, but clicking it runs code. So check that each link starts with `https://` or `http://`.

Then add a safety net for the day you miss one. A response header can tell the browser which scripts may run, and a strict setting blocks code written inside the page, including both examples here. That header is a **Content Security Policy**.

## Watch out for

- **Ways around the protection.** `innerHTML`, `dangerouslySetInnerHTML`, `eval` and `document.write` skip it. Search your code for them.
- **Text that isn't from a form.** A search page that prints "No results for …" from the web address can be attacked with a crafted link. Names, file names and error messages count too.
- **Login tokens that scripts can read.** Put the session in a cookie marked `HttpOnly`, so injected code can't copy it. The code can still act as the user while the page is open.
