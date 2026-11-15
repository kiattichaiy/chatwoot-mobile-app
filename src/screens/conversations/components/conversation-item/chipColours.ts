const hexToRgb = (hex: string) => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const value = parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

// Label colour mixed over the row surface into a solid colour.
export const mixOver = (colour: string, base: string, amount: number) => {
  const fg = hexToRgb(colour);
  const bg = hexToRgb(base);
  if (!fg || !bg) return null;
  const mixed = fg.map((c, i) => Math.round(c * amount + bg[i] * (1 - amount)));
  return `rgb(${mixed.join(', ')})`;
};
