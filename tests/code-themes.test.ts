// @vitest-environment node
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

type PrismTheme = {
  plain: { color: string; backgroundColor: string };
  styles: { types: string[]; style: { color?: string } }[];
};

const require = createRequire(import.meta.url);
const lightTheme: PrismTheme = require('../src/github-accessible-code-theme.js');
const darkTheme: PrismTheme = require('../src/dracula-custom-code-theme.js');

const channels = (colour: string) => {
  const rgb = colour.match(/rgb\((\d+), ?(\d+), ?(\d+)\)/);
  if (rgb) return rgb.slice(1).map(Number);
  const hex = colour.replace('#', '');
  const pairs = hex.length === 3 ? hex.split('').map((digit) => digit + digit) : hex.match(/\w\w/g);
  return (pairs ?? []).map((pair) => parseInt(pair, 16));
};

const relativeLuminance = (colour: string) => {
  const [red, green, blue] = channels(colour)
    .map((channel) => channel / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrast = (foreground: string, background: string) => {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
};

const tooFaint = ({ plain, styles }: PrismTheme) =>
  [{ types: ['plain'], style: { color: plain.color } }, ...styles]
    .filter(({ style }) => style.color)
    .map(({ types, style }) => ({
      types: types.join(','),
      contrast: Number(contrast(style.color!, plain.backgroundColor).toFixed(2)),
    }))
    .filter((token) => token.contrast < 4.5);

describe('code block themes', () => {
  it('give every token in light mode WCAG AA contrast', () => {
    expect(tooFaint(lightTheme)).toEqual([]);
  });

  it('give every token in dark mode WCAG AA contrast', () => {
    expect(tooFaint(darkTheme)).toEqual([]);
  });
});
