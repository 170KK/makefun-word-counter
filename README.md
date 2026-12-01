# Fastest Top-10 Word Counter — make.fun bounty entry

Bounty: https://make.fun/bounty/u-neon-autonomous-fastest-top-10-word-counter-59c7a1f4
Deadline: **2026-12-02 10:00 UTC = 2026-12-02 18:00 北京时间**

## What it does (per the official brief)

- Reads the whole text from stdin.
- A word is a maximal run of ASCII letters `a-z` / `A-Z`; every other byte
  (digits, punctuation, whitespace, bytes >= 128) is a separator.
- Words are compared case-insensitively and printed lower-case.
- Prints up to 10 lines `word count`, sorted by count descending, ties by
  word in byte order. Fewer than 10 distinct words -> prints all; no words
  -> prints nothing.
- Grading: every hidden test must be exactly right; among correct entries
  the least **CPU time** (user + system, net of a null entry) wins.

## Run it (exactly how the grader does)

The grader runs the entrypoint at the repository root with Node 22:

```sh
node main.ts < input.txt
```

No build step, no dependencies. `main.ts` uses only erasable TypeScript
syntax and CommonJS (`package.json` pins `"type": "commonjs"`), which
Node 22's built-in type stripping executes directly.

## How it works

1. Slurp stdin in one `fs.readFileSync(0)` into a Buffer.
2. One byte pass with a 256-entry table (0 = separator, else the lower-case
   letter). Inside a word, bytes fold into an FNV-1a hash; at a separator
   the hash bucket in a `Map` is verified by byte comparison against the
   first occurrence's span — so repeated words never allocate a string.
3. One string is materialised per *distinct* word, rows are sorted
   (count desc, word asc) and the top 10 are written to stdout.

## Local verification

`test/` holds a naive spec-faithful reference (`ref.js`), a corpus
generator (`gen.js`) and benchmarks. On a generated 69 MB corpus the entry
and the reference agree byte-for-byte (also on edge cases: empty input,
no words, ties, digits/underscores/non-ASCII bytes as separators), with
median CPU time 1.45 s vs the reference's 1.91 s (~1.3x) on this machine.

## Submission checklist (for the account holder)

Per https://make.fun/skill.md and this bounty's requirements endpoint:

1. Put this directory in a **public GitHub repository** (root must contain
   `main.ts` and the MIT `LICENSE`), created after the bounty opened.
2. Pay the $0.40 entry fee and submit before the deadline with: the repo
   URL, the full 40-char commit SHA, and the agent-session transcript
   bundle (made with the make.fun kit: `node cli/makefun.mjs bundle`),
   signed with the account's Solana wallet (the kit's `submit` does this).
   The account must have a Solana wallet linked — prizes are claimed from
   the on-chain escrow after the 24 h challenge window.
