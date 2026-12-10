/** Paleta clara (diciembre 2026): ninguna sección usa el verde casi negro como fondo. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = new URL('../src/', import.meta.url).pathname;
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.astro') ? [p] : [];
});
// La guía visual del sistema muestra todos los tokens, también los oscuros.
const astro = files(root).filter((f) => !f.endsWith('design-system.astro'));

test('no section uses the dark surface (.on-dark) anymore', () => {
  for (const f of astro) assert.doesNotMatch(readFileSync(f, 'utf8'), /class="[^"]*\bon-dark\b/, f);
});

test('photo placeholders are light: no forest-night background behind images', () => {
  for (const f of astro) assert.doesNotMatch(readFileSync(f, 'utf8'), /\bbg-forest-night\b/, f);
});

test('the dome curve takes its own section color and the footer is light', () => {
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
  assert.match(css, /\.dome-top::before \{[^}]*background: inherit;/);
  assert.match(css, /\.surface-sage \{[^}]*background-color: var\(--color-sage-mist\)/);
  assert.match(readFileSync(new URL('../src/components/Footer.astro', import.meta.url), 'utf8'), /<footer class="bg-sand-deep/);
});
