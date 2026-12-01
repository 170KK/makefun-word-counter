// Fastest Top-10 Word Counter — make.fun bounty entry.
// Spec (from the bounty brief):
//   - A word is a maximal run of ASCII letters a-z / A-Z.
//   - Words are compared case-insensitively and printed in lower case.
//   - Every other byte (digits, punctuation, whitespace, >=128) separates words.
//   - Output: up to 10 lines "word count", sorted by count desc,
//     ties broken by word in byte order. Fewer than 10 distinct -> print all;
//     none -> print nothing.
// The grader runs this file directly with Node 22 ("node /bot/main.ts"),
// so it uses only erasable TypeScript syntax and CommonJS (pinned by
// package.json "type": "commonjs").
//
// Strategy (CPU time is what's scored):
//   1. Slurp all of stdin as one Buffer (fs.readFileSync(0)).
//   2. Single byte pass with a 256-entry table: 0 = separator, else the
//      lower-cased letter byte. While inside a word, fold bytes into an
//      FNV-1a hash; on a separator, look the (hash) bucket up in a Map and
//      verify by byte comparison against the first occurrence's span, so no
//      string is ever built for a repeated word. Only distinct words get a
//      string materialised, once, at the end.
//   3. Sort distinct words (count desc, word asc) and print the top 10.

const fs = require("node:fs");

const TABLE = new Uint8Array(256);
for (let i = 0; i < 26; i++) {
  TABLE[97 + i] = 97 + i; // a-z -> itself
  TABLE[65 + i] = 97 + i; // A-Z -> a-z
}

interface Entry {
  start: number; // offset of first occurrence in buf
  len: number; // word length in bytes
  count: number;
}

function main(): void {
  const buf: Buffer = fs.readFileSync(0);
  const n = buf.length;
  const table = TABLE;

  // hash -> bucket of entries (collisions resolved by byte compare)
  const buckets = new Map<number, Entry[]>();

  let wordStart = -1;
  let hash = 0;

  // Inline flush of the word spanning [wordStart, end).
  // Kept as a closure over locals; called once per token.
  function flush(end: number): void {
    const len = end - wordStart;
    const bucket = buckets.get(hash);
    if (bucket === undefined) {
      buckets.set(hash, [{ start: wordStart, len, count: 1 }]);
      return;
    }
    for (let k = 0; k < bucket.length; k++) {
      const e = bucket[k];
      if (e.len !== len) continue;
      let same = true;
      const s = e.start;
      for (let j = 0; j < len; j++) {
        if (table[buf[s + j]] !== table[buf[wordStart + j]]) {
          same = false;
          break;
        }
      }
      if (same) {
        e.count++;
        return;
      }
    }
    bucket.push({ start: wordStart, len, count: 1 });
  }

  for (let i = 0; i < n; i++) {
    const v = table[buf[i]];
    if (v !== 0) {
      if (wordStart < 0) {
        wordStart = i;
        hash = 0x811c9dc5;
      }
      hash = Math.imul(hash ^ v, 0x01000193);
    } else if (wordStart >= 0) {
      flush(i);
      wordStart = -1;
    }
  }
  if (wordStart >= 0) flush(n);

  if (buckets.size === 0) return;

  // Materialise one lower-case string per distinct word.
  const rows: { word: string; count: number }[] = [];
  for (const bucket of buckets.values()) {
    for (const e of bucket) {
      const bytes = new Uint8Array(e.len);
      for (let j = 0; j < e.len; j++) bytes[j] = table[buf[e.start + j]];
      rows.push({ word: Buffer.from(bytes).toString("latin1"), count: e.count });
    }
  }

  rows.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.word < b.word ? -1 : a.word > b.word ? 1 : 0;
  });

  const top = Math.min(10, rows.length);
  let out = "";
  for (let i = 0; i < top; i++) out += rows[i].word + " " + rows[i].count + "\n";
  fs.writeSync(1, out);
}

main();
