export function wrapText(text: string, maxWidth: number,
  measure: (line: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.replace(/\r/g, "").split("\n")) {
    if (!paragraph) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && measure(candidate) > maxWidth) {
        lines.push(line);
        line = "";
      }
      if (measure(word) > maxWidth) {
        const parts = splitWord(word, maxWidth, measure);
        lines.push(...parts.slice(0, -1));
        line = parts[parts.length - 1];
      } else line = line ? `${line} ${word}` : word;
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [""];
}

function splitWord(word: string, maxWidth: number, measure: (line: string) => number): string[] {
  const parts: string[] = [];
  let part = "";
  for (const character of word) {
    if (part && measure(part + character) > maxWidth) {
      parts.push(part);
      part = "";
    }
    part += character;
  }
  if (part) parts.push(part);
  return parts;
}
