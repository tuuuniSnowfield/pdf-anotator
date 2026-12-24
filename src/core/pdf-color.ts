export function colorComponents(color: string): [number, number, number] {
  const hex = color.replace(/^#/, "");
  if (!/^(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex)) {
    throw new Error(`Unsupported ink color: ${color}`);
  }
  const full = hex.length === 3 ? [...hex].map((part) => part + part).join("") : hex;
  return [0, 2, 4].map((offset) => parseInt(full.slice(offset, offset + 2), 16) / 255) as [number, number, number];
}
