---
title: Compilers, Interpreters and JIT Compilation
summary: Code has to be translated for the CPU before a run, during it or both, and that choice decides startup time, speed and how soon mistakes show up.
date: 2026-10-07
---

## The essentials

You write a small function that adds up a shopping cart. A CPU can't run it. It understands only **machine code**, simple numbered instructions, so something has to translate. The question is when:

- **Before the program runs.** A **compiler** translates everything into a file of machine code. The program starts fast and runs fast, but every change needs a new build. C, Go and Rust usually work this way.
- **While it runs.** An **interpreter** reads the code and carries it out step by step. There's no build to wait for, but the translation work is repeated on every pass. Standard Python works this way.
- **Both.** The program starts out interpreted, and the parts that run most are compiled along the way. That's **just-in-time (JIT)** compilation, used by Java and JavaScript.

**Rule of thumb.** Choose by how long the program lives. Compile ahead for short runs and steady speed, and use a JIT for programs that run long enough for the extra compiling to pay off. An interpreter is fine when the program mostly waits.

## A simple example

The cart function in Python:

```python
def cart_total(prices):
    total = 0
    for price in prices:
        total += price
    return total
```

Each time round the loop, the interpreter works out what `+=` means for these values, then does it. A compiled C version did that work once, at build time, so its loop can be tens of times faster.

For a cart of 5 items, nobody can tell. Each takes far less than a millisecond, and a single database call takes longer. For a report over 100 million prices, the difference is seconds against a fraction of a second.

## A harder example

You move that report to a runtime with a JIT, and it gets fast. The JIT notices that the loop runs millions of times and compiles it to machine code.

Encouraged, you use the same runtime for a command-line tool that adds up one cart and exits. It feels slower than before. Starting the runtime takes time, and the program ends before anything has run often enough to be compiled. This **warm-up** cost pays off in a server that runs for weeks, but not in a tool that lives for 50 milliseconds.

For the tool, a compiled program wins, because all its translation is already done.

## Watch out for

- **Calling a language "compiled" or "interpreted".** That describes a tool, not a language. Python also has a version with a JIT (PyPy), and Java can be compiled ahead of time.
- **Mixing this up with type checking.** Checking types before the run is a separate choice. TypeScript does it, and what runs is still JavaScript. Without such a check, a text price like `"12.50"` goes unnoticed until that line runs, perhaps months later. Python then stops with an error, and JavaScript quietly gives a wrong total.
- **Benchmarking a cold JIT.** The first runs are the slowest. Measure after warm-up for a server, and from a fresh start for a tool.
- **Switching languages to fix slow waiting.** If the program spends its time waiting for a database, faster code changes almost nothing. Measure first.
