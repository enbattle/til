---
title: Virtual Memory
summary: Every program sees a private memory of its own, mapped onto the machine's shared RAM, and the trouble starts when the programs together need more than there is.
date: 2026-10-14
---

## The essentials

Two programs on one machine both store an array at memory address 4,000,000. Neither overwrites the other. How?

The addresses aren't real. The operating system gives each running program its own private numbering of memory, with a table that says where each part of it really is in RAM. The CPU uses that table to translate every address as the program runs. This is **virtual memory**. Translation works in fixed blocks, usually 4 KB, called **pages**.

This keeps programs apart, since no address in one leads to another's data. It also lets the system move pages that nobody is using out to disk. When a program needs one back, it has to wait for it.

**Rule of thumb.** Make sure the memory your programs actively use fits in RAM, with room to spare. When it doesn't, the machine slows to a crawl, or programs get killed.

## A simple example

Each program has an array of 80 MB:

```text
80 MB ÷ 4 KB = about 20,000 pages
address 4,000,000 bytes ÷ 4,096 bytes a page = 976.6, so it is on page 976

               program A's page 976  →  RAM block 52,117
               program B's page 976  →  RAM block 8,340
```

The page number is the same in both programs, but each has its own table, so it leads to a different place. The blocks can be scattered anywhere in RAM, and the program still sees one unbroken array.

If a program uses an address that isn't in its table, the system stops it. That's a **segmentation fault**.

## A harder example

The machine has 400 MB free, so five of these programs fit exactly. You start a sixth, and now they need 480 MB.

The system moves some pages to disk, which is called **swapping**. When a program touches one of those pages, it stops until the page has been read back:

```text
80 MB that doesn't fit = 20,000 pages
20,000 pages × 100 µs from an SSD = 2 seconds of waiting
```

Reading the whole array from RAM would take a small fraction of a second. Worse, each page brought in pushes out another that will be needed soon, so the waiting never ends. A machine that spends most of its time moving pages is **thrashing**.

Would turning swap off help? Then the system has to kill a program when RAM runs out. For a server that restarts quickly, with others to take over, that can be better than being slow for everyone. For your laptop, slow is usually better than losing your work.

## Watch out for

- **Alarm at a large "virtual" size.** It counts addresses a program has reserved, including pages it has never touched. Look at resident memory, which is what's in RAM.
- **Programs that vanish.** On Linux, a process that disappears without an error of its own was often killed for lack of memory. Check the system log for "out of memory".
- **Memory limits on containers.** A container can be killed at its own limit while the machine has plenty free. Set the limit above the real peak.
- **Blaming the CPU for a slow machine.** When it's swapping, the CPU may look idle, because everything is waiting for the disk. Check swap activity too.
