// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function read(file: string): string {
  return readFileSync(path.join(ROOT, file), 'utf8');
}

describe('landing page preservation', () => {
  it('keeps the Discover landing composition', () => {
    const page = read('src/app/page.tsx');
    for (const section of [
      'DiscoverSvgSprite',
      'DiscoverPreloader',
      'DiscoverHeaderMenu',
      'DiscoverHero',
      'DiscoverHowShowcase',
      'DiscoverKollektivaTeam',
      'DiscoverSteps',
      'DiscoverFooter',
    ]) {
      expect(page).toContain(section);
    }
  });

  it('keeps the Discover visual identity tokens', () => {
    const css = read('src/app/globals.css');
    for (const token of ['--accent', '--fonts-100', '--secondbg', '--lines']) {
      expect(css).toContain(token);
    }
    const data = read('src/data/discoverData.ts');
    expect(data).toContain('images.unsplash.com');
  });

  it('keeps responsive breakpoints in the primary landing styles and pages', () => {
    const css = read('src/app/globals.css');
    expect(css).toMatch(/@media screen and \(max-width: 767px\)/);
    expect(css).toMatch(/@media screen and \(max-width: 991px\)/);

    const book = read('src/app/book/page.tsx');
    expect(book).toMatch(/\b(?:sm|md|lg|xl):/);

    const discoverFiles = [
      'src/components/discover/DiscoverHero.tsx',
      'src/components/discover/DiscoverSteps.tsx',
    ];
    for (const file of discoverFiles) {
      expect(read(file).length).toBeGreaterThan(0);
    }
  });

  it('does not replace the landing page with marketplace discovery', () => {
    const page = read('src/app/page.tsx');
    expect(page).not.toContain('marketplace');
    expect(page).not.toContain('Stripe');
  });
});
