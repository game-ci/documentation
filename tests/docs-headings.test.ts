// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const docsFolder = new URL('../docs/', import.meta.url).pathname;

const markdownFiles = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return /\.mdx?$/.test(entry.name) ? [path] : [];
  });

const skippedHeadingLevels = (markdown: string) => {
  const skips: string[] = [];
  let inCodeBlock = false;
  let previousLevel = 1;

  markdown.split('\n').forEach((line, index) => {
    if (/^\s*```/.test(line)) inCodeBlock = !inCodeBlock;
    if (inCodeBlock) return;
    const heading = line.match(/^(#{1,6}) /);
    if (!heading) return;
    const level = heading[1].length;
    if (level > previousLevel + 1) skips.push(`line ${index + 1}: h${previousLevel} to h${level}`);
    previousLevel = level;
  });

  return skips;
};

describe('documentation headings', () => {
  it('never skip a level, so screen reader users can follow the outline', () => {
    const skips = markdownFiles(docsFolder).flatMap((file) =>
      skippedHeadingLevels(readFileSync(file, 'utf8')).map(
        (skip) => `${file.slice(docsFolder.length)} ${skip}`,
      ),
    );

    expect(skips).toEqual([]);
  });
});
