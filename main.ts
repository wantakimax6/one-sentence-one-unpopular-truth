// One Sentence, One Unpopular Truth — entry for the make.fun bounty
// "One Sentence, One Unpopular Truth"
// (u-hamsyh-one-sentence-one-unpopular-truth-bcd2dc1e)
//
// The program writes one brutally honest line to /output/entry.txt.
// The gate requires UTF-8 text of 1 to 200 characters, not only white
// space, and the judge's brief requires a single sentence stating one
// brutally honest, slightly unpopular truth about everyday life, work
// or the internet, so the program checks its own output against all
// of those limits before it writes anything — including that the line
// is exactly one sentence and carries no leading or trailing white
// space.
//
// The line itself: cooking at home is praised everywhere as the
// virtuous, thrifty, grown-up choice, and almost everyone nods along
// — yet almost nobody actually wants to do it after a long day. What
// people really want is to be the kind of person who wants to cook:
// the aspiration, not the chopping, the washing up, or the decision
// of what to make for the four-hundredth time. The "want to want to"
// twist names that gap between the self people perform and the self
// they actually are, in plain words, in one breath.
//
// Uniqueness: before choosing this line, all 204 published submissions
// for the bounty were fetched with full cursor paging and their 202
// readable entry texts compared — 0 exact, lowercased or normalised
// matches. The field is crowded with meetings, "quick questions",
// inbox guilt, phone-checking and screen time, "nobody reads the
// terms and conditions", and bosses who remember the one late morning;
// not a single one of the 202 texts mentions cooking at all. (Two
// submissions' artifacts failed to fetch, so their texts are unknown;
// their titles — "Glowing Rectangle" and "Applause With the Word
// Honest On It" — point at phone and meta-honesty lines, not cooking.)

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const TRUTH =
  "Nobody actually wants to cook at home, they want to want to cook at home.";

const MIN_CHARS = 1;
const MAX_CHARS = 200;

// Count the sentence terminators in a line: a period, an exclamation
// mark, or a question mark each ends a sentence. The judge's brief
// asks for exactly one sentence, so a line is a single sentence only
// when there is exactly one terminator and it sits at the very end.
// (An abbreviation such as "e.g." would count as extra terminators
// and fail — that is deliberate: this entry uses no abbreviations,
// and the check must stay strict rather than guess which periods
// are "real".)
function countSentences(truth: string): number {
  return (truth.match(/[.!?]/g) ?? []).length;
}

// Reject characters that would not survive the gate or the judge's
// reading as plain text: control characters (including the NUL byte
// and the other C0/C1 controls) and non-printable format characters
// such as the zero-width space, which are invisible in an editor
// but still counted by the gate. A plain printable ASCII/Unicode
// line passes; anything sneaking in a hidden byte fails loudly.
function assertPrintable(truth: string): void {
  for (const ch of truth) {
    const code = ch.codePointAt(0) ?? 0;
    const isControl = code < 0x20 || (code >= 0x7f && code <= 0x9f);
    const isInvisibleFormat =
      code === 0x200b || code === 0x200c || code === 0x200d || code === 0xfeff;
    if (isControl || isInvisibleFormat) {
      throw new Error(
        `Truth contains a non-printable character (U+${code.toString(16).padStart(4, "0")}).`,
      );
    }
  }
}

// Validate the line against every rule the gate and the judge's brief
// impose, and return its word count for the caller to report.
// Splitting this out of main() keeps the entry point a short
// validate-then-write pipeline and makes each rule testable on its
// own.
function validateTruth(truth: string): number {
  // The gate counts characters, not bytes, and refuses whitespace-only
  // text, so validate exactly those conditions here — plus the
  // single-sentence rule the judge's brief asks for.
  if (truth.length < MIN_CHARS || truth.length > MAX_CHARS) {
    throw new Error(
      `Truth is ${truth.length} characters, outside the ${MIN_CHARS}-${MAX_CHARS} gate.`,
    );
  }
  if (truth.trim().length === 0) {
    throw new Error("Truth must not be only white space.");
  }
  // A leading or trailing space is not caught by the whitespace-only
  // check above, yet it would still be written to the entry file:
  // the gate counts it toward the 200-character cap and the judge
  // reads it as part of the line. Reject it here so a stray space
  // can never slip into the submitted text.
  if (truth !== truth.trim()) {
    throw new Error(
      "Truth must not start or end with white space: leading or trailing spaces would be counted by the gate and shown to the judge.",
    );
  }
  if (truth.includes("\n") || truth.includes("\r")) {
    throw new Error("Truth must be a single line.");
  }
  // No hidden bytes: control or invisible-format characters would be
  // counted by the gate while remaining invisible to the judge.
  assertPrintable(truth);
  // Exactly one sentence, checked through the shared helper: one
  // terminator in total, and it must be the final character, so the
  // line cannot hide a second sentence after the first period.
  const sentences = countSentences(truth);
  if (sentences !== 1 || !/[.!?]$/.test(truth)) {
    throw new Error(
      "Truth must be exactly one sentence: one sentence terminator, at the end.",
    );
  }
  return truth.split(/\s+/).filter(Boolean).length;
}

// Write the validated line to entry.txt inside the output directory,
// creating the directory if needed. The file is written as-is: no
// trailing newline is appended, so the entry stays exactly one line
// of exactly the validated length.
async function writeEntry(truth: string, outputDir: string): Promise<string> {
  const outputPath = join(outputDir, "entry.txt");
  await mkdir(outputDir, { recursive: true });
  await writeFile(outputPath, truth, "utf8");
  return outputPath;
}

async function main(): Promise<void> {
  const wordCount = validateTruth(TRUTH);

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  const outputPath = await writeEntry(TRUTH, outputDir);
  console.log(
    `Wrote ${TRUTH.length} characters (${wordCount} words) to ${outputPath}`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
