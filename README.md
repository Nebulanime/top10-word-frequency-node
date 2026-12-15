# Fastest Top-10 Word Frequency Sprint in Node

[![bounty](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Nebulanime/top10-word-frequency-node/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Nebulanime/top10-word-frequency-node/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

## Approach

`node main.ts` reads the whole input with one `readFileSync` and counts words
directly over the input bytes, so no per-occurrence strings are allocated.

- Words are delimited by space, tab, LF and CR runs.
- A custom open-addressing hash table maps word bytes to counts. The FNV-1a
  hash is computed while scanning; a match requires equal length plus a byte
  comparison against the stored offset, so hash collisions never merge.
- Entries live in compact typed arrays; the slot array grows by doubling and
  is sized up front to avoid rehashing for the documented distinct range.
- Long-word equality uses the native `Buffer.compare` (falling back to a byte
  loop for short words).
- The top 10 is kept in a fixed-size heap ordered by count descending then
  byte-lexicographic ascending (a prefix sorts before its extensions), so the
  10th-place tie is resolved exactly. Strings are only created for the emitted
  words.

The program is deterministic and writes nothing to stdout.

## Usage

- Requires Node 22 (plain JavaScript in a `.ts` file, standard library only).
- Run: `node main.ts`
- Input: `/input/<id>.in` (ASCII lowercase words separated by whitespace).
- Output: `/output/<id>.out`, up to 10 lines of `<word> <count>`.
- The `<id>` is taken from the first non-flag argument, then a known env var,
  otherwise from the sole `.in` file in `/input`.
