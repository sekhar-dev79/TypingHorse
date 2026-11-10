import { WORD_LIST } from "../data/words";

export type TextType = "words" | "numbers" | "alphanumeric" | "punctuation";

export function generateWords(count: number, pool: readonly string[] = WORD_LIST): string[] {
  const words: string[] = [];
  const listLength = pool.length;

  for (let i = 0; i < count; i++) {
    const index = Math.floor(Math.random() * listLength);
    const word = pool[index];
    if (word !== undefined) {
      words.push(word);
    }
  }

  return words;
}

export function generateNumbers(count: number): string[] {
  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    const digits = Math.floor(Math.random() * 4) + 1; // 1-4 digits
    let num = "";
    for (let d = 0; d < digits; d++) {
      if (d === 0) {
        // Prevent leading zeros for a more natural feel (1-9)
        num += (Math.floor(Math.random() * 9) + 1).toString();
      } else {
        // Subsequent digits can be 0-9
        num += Math.floor(Math.random() * 10).toString();
      }
    }
    words.push(num);
  }
  return words;
}

export function generateAlphanumeric(count: number): string[] {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    const len = Math.floor(Math.random() * 5) + 2; // 2-6 chars
    let word = "";
    for (let c = 0; c < len; c++) {
      const idx = Math.floor(Math.random() * chars.length);
      word += chars[idx] ?? "a";
    }
    words.push(word);
  }
  return words;
}

// Separated into end-marks and wrap-marks for logical punctuation
const END_MARKS = [".", ",", "!", "?", ";", ":"];
const WRAP_MARKS = [
  { open: '"', close: '"' },
  { open: "'", close: "'" },
  { open: "(", close: ")" },
  { open: "[", close: "]" },
];

export function generatePunctuation(count: number, pool: readonly string[] = WORD_LIST): string[] {
  const baseWords = generateWords(count, pool);

  return baseWords.map((word) => {
    const r = Math.random();
    let finalWord = word;

    // 15% chance to capitalize the first letter
    if (Math.random() < 0.15) {
      finalWord = finalWord.charAt(0).toUpperCase() + finalWord.slice(1);
    }

    if (r < 0.2) {
      // 20% chance: Add a standard end mark (.,!?;:)
      const mark =
        END_MARKS[Math.floor(Math.random() * END_MARKS.length)] ?? ".";
      finalWord = finalWord + mark;
    } else if (r >= 0.2 && r < 0.3) {
      // 10% chance: Wrap in quotes or brackets ("word", (word))
      const wrap = WRAP_MARKS[Math.floor(Math.random() * WRAP_MARKS.length)];
      if (wrap) {
        finalWord = wrap.open + finalWord + wrap.close;
      }

      // Give it a tiny chance to also have a comma/period after the quote/bracket
      if (Math.random() < 0.2) {
        finalWord += Math.random() > 0.5 ? "," : ".";
      }
    } else if (r >= 0.3 && r < 0.35) {
      // 5% chance: Add a hyphen to connect to the next word (e.g., "well-")
      finalWord = finalWord + "-";
    }

    return finalWord;
  });
}

export function generateByType(type: TextType, count: number, pool: readonly string[] = WORD_LIST): string[] {
  switch (type) {
    case "words":
      return generateWords(count, pool);
    case "numbers":
      return generateNumbers(count);
    case "alphanumeric":
      return generateAlphanumeric(count);
    case "punctuation":
      return generatePunctuation(count, pool);
  }
}
