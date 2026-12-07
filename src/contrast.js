const hexColour = /^#[0-9a-f]{6}$/i;

function parseHex(value) {
  if (typeof value !== 'string' || !hexColour.test(value)) throw new TypeError('colour must be a #rrggbb hex string');
  return [1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16) / 255);
}

function linearize(channel) {
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex) {
  const [red, green, blue] = parseHex(hex).map(linearize);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(hexA, hexB) {
  const first = relativeLuminance(hexA);
  const second = relativeLuminance(hexB);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}
