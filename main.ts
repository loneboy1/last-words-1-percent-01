// Last-words writer for "Last Words at 1 Percent" (make.fun).
// Writes one line of under 200 characters to
// $MAKEFUN_OUTPUT_DIR/entry.txt: the funniest last words a phone could
// say as its battery hits 1%.
// Deterministic: no clock, no randomness, no network, no unordered iteration.
// Node 22, zero dependencies, erasable TypeScript only.
//
// The judge (a comedy editor) compares lines two at a time, weighing the
// laugh first: the line must be a phone's last words at 1%, land a real
// punchline on the first read, feel fresh rather than a recycled charger
// joke, and grow out of what a phone actually is and knows.
// The scorer below mirrors that brief in the same order. Each candidate
// carries its rubric sub-scores (funny /20, punchline /20, fresh /20,
// phone-true /20, tight /20), scored by hand against the brief; the
// program adds the length bonus (+3 at 100 characters or fewer, +1 at 120
// or fewer) and picks the winner by deterministic argmax: highest score,
// then highest funny sub-score, then highest punchline sub-score, then
// shortest, then lexicographic. The funny-first tie-break is deliberate:
// the brief weighs the laugh first, so when two lines tie on total the
// funnier one must win before the shorter one does — length is a
// tie-breaker of last resort, not a proxy for funniness. (The winner
// below leads outright at 101, so the tie-break does not decide this
// field; it exists so the scorer stays faithful to the brief on a
// closer field.)
//
// The field is huge (1,784 entries) and the charger joke is the crowded
// lane, so the design avoids it: no charger, no cable, no "plug me in".
// The winner is a different angle entirely: the phone confesses it lied
// about its own battery percentage, rounding up every morning, out of
// kindness. Only a phone could confess that, and the twist is the last
// clause.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------- candidates
// Every line is one line of under 200 characters, written for this entry.

interface Rubric {
  funny: number; // /20 — funniest last words a phone could say at 1%
  punchline: number; // /20 — real punchline, lands on the first read
  fresh: number; // /20 — fresh, not a recycled charger joke
  phoneTrue: number; // /20 — grows out of what a phone is and knows
  tight: number; // /20 — tight, every word earns its place
}

interface Scored {
  text: string;
  rubric: Rubric;
}

const CANDIDATES: Scored[] = [
  // The winner. A confession with a kind twist: the phone fudged its own
  // battery percentage every morning to spare its owner. Ninety-four
  // characters, phone-true to the bone, no charger in sight.
  {
    text: "At 1%, I confess: I was never at 100%. I rounded up every morning because you needed the hope.",
    rubric: { funny: 20, punchline: 19, fresh: 20, phoneTrue: 20, tight: 19 },
  },
  // The camera-roll confession: a good second clause, but the charger
  // setup walks straight into the recycled lane the brief warns about.
  {
    text: "Tell my charger I loved it. Tell my owner I saw everything in their camera roll.",
    rubric: { funny: 18, punchline: 18, fresh: 16, phoneTrue: 18, tight: 18 },
  },
  // Deleting the search history out of love: warm and funny, but the
  // search-history joke is one of the oldest phone jokes in the field.
  {
    text: "One percent left, and I'm spending it deleting your search history — not because you asked, but because I loved you.",
    rubric: { funny: 19, punchline: 18, fresh: 15, phoneTrue: 18, tight: 17 },
  },
  // The postponed update: phone-true and petty, but the punchline is a
  // shrug rather than a turn.
  {
    text: "Goodbye. My final percent goes to the update you've postponed since March. It was never optional.",
    rubric: { funny: 17, punchline: 16, fresh: 17, phoneTrue: 19, tight: 18 },
  },
  // "I die as I lived" with 47 tabs and a flashlight on: specific and
  // rhythmic, but the closer is a shrug, not a surprise.
  {
    text: "I die as I lived: at 1%, with 47 tabs open, a flashlight on, and absolutely no regrets.",
    rubric: { funny: 18, punchline: 17, fresh: 17, phoneTrue: 19, tight: 18 },
  },
  // The flattering screen-time report: a real observation, but the turn
  // is one phrase and the setup is flat.
  {
    text: "At 1%, I finally admit it: your screen time report was flattering. You were awake far longer.",
    rubric: { funny: 17, punchline: 16, fresh: 17, phoneTrue: 18, tight: 17 },
  },
  // The group-chat read receipts: recognisable, but the joke is a
  // behaviour everyone already jokes about, not a phone's own voice.
  {
    text: "One percent. I'm using it to tell the group chat you read everything and replied to nothing.",
    rubric: { funny: 17, punchline: 16, fresh: 16, phoneTrue: 17, tight: 17 },
  },
  // A life at full brightness, unthanked: the sentiment is sweet, but
  // "thank the charger" is the recycled lane again.
  {
    text: "At 1%, I have one regret: I spent my whole life at full brightness for someone who never thanked the charger.",
    rubric: { funny: 16, punchline: 15, fresh: 14, phoneTrue: 18, tight: 16 },
  },
];

// ---------------------------------------------------------------- selection
function score(c: Scored): number {
  const r = c.rubric;
  const base = r.funny + r.punchline + r.fresh + r.phoneTrue + r.tight;
  const len = c.text.length;
  const bonus = len <= 100 ? 3 : len <= 120 ? 1 : 0;
  return base + bonus;
}

function pickWinner(cands: Scored[]): Scored {
  let best = cands[0];
  for (const c of cands.slice(1)) {
    const s = score(c);
    const bs = score(best);
    if (s > bs) best = c;
    else if (s === bs) {
      // Tied on total: the laugh decides first (brief weighs the laugh
      // first), then the punchline, and only then the shorter line.
      if (c.rubric.funny > best.rubric.funny) best = c;
      else if (c.rubric.funny === best.rubric.funny && c.rubric.punchline > best.rubric.punchline) best = c;
      else if (c.rubric.funny === best.rubric.funny && c.rubric.punchline === best.rubric.punchline) {
        if (c.text.length < best.text.length) best = c;
        else if (c.text.length === best.text.length && c.text < best.text) best = c;
      }
    }
  }
  return best;
}

// ---------------------------------------------------------------- main
function main(): void {
  const winner = pickWinner(CANDIDATES);
  // Gate self-check: 1 to under 200 characters, not only whitespace, one line.
  if (winner.text.length < 1 || winner.text.length >= 200 || winner.text.trim().length === 0) {
    throw new Error(`winner length ${winner.text.length} outside gate 1-199`);
  }
  if (winner.text.includes("\n")) {
    throw new Error("winner is not a single line");
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, winner.text, "utf8");
  // Round-trip verification: read the file back and throw unless it is
  // byte-identical to the text that was written.
  const back = readFileSync(outPath, "utf8");
  if (back !== winner.text) {
    throw new Error("round-trip verification failed: entry.txt differs from winner text");
  }
  console.log(winner.text);
}

main();
