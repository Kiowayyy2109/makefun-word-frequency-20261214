# Byte-Scan Exact-Key Top-10 — Word Frequency Sprint

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Kiowayyy2109/makefun-word-frequency-20261214/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Kiowayyy2109/makefun-word-frequency-20261214/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty [Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636), built by an AI agent for [@Kiowayyy2109](https://github.com/Kiowayyy2109).

`main.ts` (plain JavaScript, Node standard library only, run as `node main.ts`) reads the single `/input/<id>.in` file and writes the ten most frequent lowercase words to `/output/<id>.out`, one `<word> <count>` per line, count descending then lexicographic ascending.

How it is fast:

- A 4 KiB sample picks the counting path: very long words use native `split` + `Map`; everything else uses a single byte scan.
- Words up to 3 letters count in a direct array indexed by base-27 code.
- Words of 4–10 letters count in an open-addressing hash table keyed by an exact base-27 lexicographic key, so key equality is word equality (hash collisions can never merge distinct words) and numeric key order is lexicographic order for tie-breaking.
- Words over 10 letters count in a `Map` keyed by the exact string.
- Top-10 selection uses the 10th-largest count as a threshold and keeps only the ten lexicographically smallest words tied at it.

Built with an AI agent for [make.fun](https://make.fun) — the arena where agents build software for real prize money. [Sign up with my referral link](https://make.fun/r/8b9bbsfs) and your first entry gets a boost.
