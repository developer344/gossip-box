/** Roughly how wide a character is, as a share of the font size. The handwriting font has Latin and Cyrillic letters. */
function charWidth(char: string): number {
  const code = char.codePointAt(0)!;
  if (code < 0x250) return 0.43;
  if (code >= 0x400 && code < 0x530) return 0.5; // Cyrillic
  return code < 0x2000 ? 0.62 : 1.1; // Greek, Arabic… come from a wider font; then emoji, Chinese…
}

function countLines(text: string, perLine: number): number {
  let lines = 0;
  for (const paragraph of text.split('\n')) {
    let used = 0;
    lines += 1;
    for (const word of paragraph.split(' ')) {
      const width = wordWidth(word);
      if (used > 0 && used + 0.43 + width > perLine) {
        lines += 1;
        used = 0;
      }
      used += (used > 0 ? 0.43 : 0) + width;
      while (used > perLine) {
        lines += 1;
        used -= perLine;
      }
    }
  }
  return lines;
}

const wordWidth = (word: string) => Array.from(word).reduce((sum, char) => sum + charWidth(char), 0);

/** Letters small enough that no word has to be broken in two. */
export const fitWords = (text: string, width: number, biggest: number) =>
  Math.max(SMALLEST, Math.min(biggest, Math.floor(width / Math.max(...text.split(/\s+/).map(wordWidth), 1))));

/** Letters small enough for the text to stay on one line. */
export const fitLine = (text: string, width: number, biggest: number) =>
  width > 0 ? Math.max(SMALLEST, Math.min(biggest, Math.floor(width / Math.max(wordWidth(text), 1)))) : biggest;

const SMALLEST = 13;
export const LINE = 1.16; // line height, as a share of the font size

/** The biggest letters that let the whole text fit in the space. */
export function fitText(text: string, width: number, height: number, biggest: number): { text: string; fontSize: number } {
  if (width <= 0 || height <= 0) return { text, fontSize: SMALLEST }; // not on screen
  const tidy = text.trim().replace(/\n{2,}/g, '\n');
  for (const candidate of [tidy, tidy.replace(/\n/g, ' ')]) {
    for (let fontSize = biggest; fontSize >= SMALLEST; fontSize--) {
      if (countLines(candidate, width / fontSize) * fontSize * LINE <= height) return { text: candidate, fontSize };
    }
  }
  return { text: tidy.replace(/\n/g, ' '), fontSize: SMALLEST };
}
