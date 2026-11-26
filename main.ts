// Bounty: The Funniest Excuse for Skipping a Meeting
//
// Judging lens I used while picking this line:
// - The brief wants a funny excuse for dodging a meeting that feels pointless.
// - The twist has to land in one breath: "double-booked" normally means two
//   calendar invites collide, but here the clash is with the actual work the
//   meeting was supposed to discuss. That little turn is the joke.
// - It stays true to office life — most people have sat in a meeting about
//   work they could have finished during the meeting itself.
// - It is tight: one sentence, no setup, no filler.
// - Fresh angle on purpose: no wifi outage, no cat on the keyboard, no
//   dentist appointment. Those tropes are worn out; the productivity
//   collision is the sharper, more recognisable excuse.
//
// Gate contract enforced below: /output/entry.txt must be UTF-8 text,
// 1 to 200 characters, exactly one line, and not blank. I check harder
// than the minimum so a bad edit fails loudly instead of shipping quietly.

import { mkdirSync, readFileSync, renameSync, chmodSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const OUTPUT_PATH = "/output/entry.txt";
const TEMP_PATH = "/output/entry.txt.tmp";

// The single entry line. Keep it verbatim — punctuation and casing matter.
const ENTRY_LINE = "Can't attend, I'm double-booked with doing the work that meeting is about.";

function fail(reason: string): never {
  throw new Error(`gate check failed: ${reason}`);
}

function assertGate(text: string): void {
  const points = Array.from(text);

  if (points.length < 1 || points.length > 200) {
    fail(`length ${points.length} is outside 1..200 code points`);
  }
  if (text.trim().length === 0) {
    fail("text is blank");
  }
  if (text !== text.trim()) {
    fail("leading or trailing whitespace is not allowed");
  }
  if (/[\n\r\u2028\u2029]/.test(text)) {
    fail("text must be a single line");
  }
  // Reject C0/C1 controls and zero-width / invisible formatting characters.
  if (/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/.test(text)) {
    fail("control or invisible characters are not allowed");
  }
}

function main(): void {
  assertGate(ENTRY_LINE);

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });

  // Atomic publish: write beside the target, then rename over it, so a
  // reader never sees a half-written file.
  writeFileSync(TEMP_PATH, ENTRY_LINE, { encoding: "utf8" });
  chmodSync(TEMP_PATH, 0o644);
  renameSync(TEMP_PATH, OUTPUT_PATH);

  // Read back and demand a byte-exact match with what we intended.
  const expected = Buffer.from(ENTRY_LINE, "utf8");
  const actual = readFileSync(OUTPUT_PATH);
  if (!actual.equals(expected)) {
    fail("read-back bytes differ from the entry line");
  }
  // Belt and braces: the on-disk byte length must equal the UTF-8 length
  // of the entry line — catches any stray BOM or trailing newline.
  if (actual.length !== Buffer.byteLength(ENTRY_LINE, "utf8")) {
    fail(`byte length ${actual.length} does not match the entry line`);
  }

  console.log(`ok: wrote ${Array.from(ENTRY_LINE).length} chars to ${OUTPUT_PATH}`);
}

main();
