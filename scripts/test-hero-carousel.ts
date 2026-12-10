import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// Exercise the shipped component controller, not a duplicate implementation.
const source = readFileSync(new URL('../src/components/HeroBanner.astro', import.meta.url), 'utf8');
const script = source.match(/<script>([\s\S]*?)<\/script>/)![1];
class Element {
  listeners = new Map<string, Set<(e: any) => void>>();
  attrs = new Map<string, string>();
  inert = false;
  dataset = { interval: '6000' };
  offsetHeight = 500;
  style = { setProperty() {} };
  classList = { toggle() {} };
  addEventListener(name: string, fn: (e: any) => void) { if (!this.listeners.has(name)) this.listeners.set(name, new Set()); this.listeners.get(name)!.add(fn); }
  removeEventListener(name: string, fn: (e: any) => void) { this.listeners.get(name)?.delete(fn); }
  emit(name: string, event: any = {}) { this.listeners.get(name)?.forEach(fn => fn(event)); }
  setAttribute(name: string, value: string) { this.attrs.set(name, value); }
  contains(target: unknown) { return target === this; }
  closest() { return null; }
  getBoundingClientRect() { return { top: 93 }; }
}
function fixture() {
  const slides = Array.from({ length: 4 }, (_, i) => { const slide = new Element(); slide.setAttribute('aria-hidden', i === 0 ? 'false' : 'true'); return slide; });
  const dots = Array.from({ length: 4 }, () => new Element());
  const prev = new Element(), next = new Element(), el = new Element();
  const toggle = Object.assign(new Element(), {
    dataset: { labelPause: 'Pausar', labelPlay: 'Reanudar' },
    querySelector: () => ({ classList: { toggle() {} } }),
  });
  Object.assign(el, {
    querySelectorAll: (selector: string) => selector.includes('slide') ? slides : dots,
    querySelector: (selector: string) => selector.includes('prev') ? prev : selector.includes('toggle') ? toggle : next,
  });
  const document = Object.assign(new Element(), { hidden: false, activeElement: null, querySelector: () => null, querySelectorAll: () => [el] });
  const reduced = Object.assign(new Element(), { matches: false });
  const window = Object.assign(new Element(), { matchMedia: () => reduced });
  const timers = new Map<number, () => void>(); let id = 0;
  const observer = class { observe() {} disconnect() {} };
  const context: any = { document, window, ResizeObserver: observer, IntersectionObserver: observer,
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}, getComputedStyle: () => ({ top: '93px' }),
    setInterval: (fn: () => void) => { timers.set(++id, fn); return id; }, clearInterval: (n: number) => timers.delete(n),
  };
  runInNewContext(ts.transpile(script, { target: ts.ScriptTarget.ES2022 }), context);
  document.emit('astro:page-load');
  const current = () => slides.findIndex(s => s.attrs.get('aria-hidden') === 'false');
  const start = (x = 250, y = 500) => el.emit('touchstart', { touches: [{ identifier: 1, clientX: x, clientY: y }] });
  const end = (x: number, y: number) => el.emit('touchend', { touches: [], changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
  return { el, slides, dots, next, prev, toggle, document, reduced, timers, current, start, end };
}
test('initial and changed inactive slides are inert', () => {
  const f = fixture(); assert.equal(f.current(), 0);
  assert.deepEqual(f.slides.map(s => s.inert), [false, true, true, true]);
  f.next.emit('click'); assert.deepEqual(f.slides.map(s => s.inert), [true, false, true, true]);
});
test('vertical diagonal touch scroll does not advance slides', () => {
  const f = fixture(); f.start(); f.end(160, 300); assert.equal(f.current(), 0);
});
test('horizontal touch advances once; vertical axis remains locked', () => {
  const f = fixture(); f.start(); f.end(150, 505); assert.equal(f.current(), 1);
  f.start(); f.el.emit('touchmove', { touches: [{ identifier: 1, clientX: 245, clientY: 470 }] });
  f.end(100, 450); assert.equal(f.current(), 1);
});
test('cancelled touch clears gesture and releases only touch pause', () => {
  const f = fixture(); f.start(); assert.equal(f.timers.size, 0);
  f.el.emit('touchcancel'); assert.equal(f.timers.size, 1);
  f.end(100, 500); assert.equal(f.current(), 0);
});
test('focus pause survives touch release and moving focus inside hero', () => {
  const f = fixture(); f.el.emit('focusin'); f.start(); f.end(150, 500);
  assert.equal(f.timers.size, 0);
  f.el.emit('focusout', { relatedTarget: f.el }); assert.equal(f.timers.size, 0);
  f.el.emit('focusout', { relatedTarget: null }); assert.equal(f.timers.size, 1);
});
test('reduced-motion preference changes stop and restart autoplay', () => {
  const f = fixture(); assert.equal(f.timers.size, 1);
  f.reduced.matches = true; f.reduced.emit('change'); assert.equal(f.timers.size, 0);
  f.reduced.matches = false; f.reduced.emit('change'); assert.equal(f.timers.size, 1);
});
test('arrows, dots, timer and router cleanup do not duplicate listeners', () => {
  const f = fixture(); f.prev.emit('click'); assert.equal(f.current(), 3);
  f.dots[2].emit('click'); assert.equal(f.current(), 2);
  [...f.timers.values()][0](); assert.equal(f.current(), 3);
  f.document.emit('astro:before-swap'); assert.equal(f.timers.size, 0);
  f.next.emit('click'); assert.equal(f.current(), 3);
  f.document.emit('astro:page-load'); assert.equal(f.timers.size, 1);
  f.next.emit('click'); assert.equal(f.current(), 1);
});

test('the pause button stops autoplay until pressed again (WCAG 2.2.2), with its state announced', () => {
  const f = fixture(); assert.equal(f.timers.size, 1);
  f.toggle.emit('click');
  assert.equal(f.timers.size, 0); assert.equal(f.toggle.attrs.get('aria-pressed'), 'true'); assert.equal(f.toggle.attrs.get('aria-label'), 'Reanudar');
  f.el.emit('pointerleave', { pointerType: 'mouse' }); assert.equal(f.timers.size, 0, 'leaving the hero must not resume a user pause');
  f.toggle.emit('click');
  assert.equal(f.timers.size, 1); assert.equal(f.toggle.attrs.get('aria-pressed'), 'false'); assert.equal(f.toggle.attrs.get('aria-label'), 'Pausar');
});

test('scroll mode: desktop with mouse only, never with reduced motion, with skip and cleanup', () => {
  assert.match(source, /matchMedia\('\(min-width: 1024px\) and \(pointer: fine\) and \(prefers-reduced-motion: no-preference\)'\)/);
  assert.match(source, /data-hero-skip/);
  assert.match(source, /data-hero-progress/);
  assert.match(source, /pause\('scroll'\)/);
  assert.match(source, /window\.removeEventListener\('scroll', onScroll\)/);
  assert.match(source, /position: sticky;\s*top: var\(--hh/);
  // «Visita nuestro Yoga Planetario» abre siempre, antes que los destacados.
  assert.match(source, /const allItems = \[openingSlide, \.\.\.dynamicSlides, \.\.\.staticSlides\]/);
  assert.match(source, /openingSlide[\s\S]*?hero\.slides\.templo\.title/);
});

test('no dark flash or jump on load: light stage, pre-paint sizing and first photo fade-in', () => {
  const css = source.match(/<style>([\s\S]*?)<\/style>/)![1];
  assert.doesNotMatch(css.match(/\.hero__stage\s*\{[^}]*\}/)![0], /forest-night/);
  assert.doesNotMatch(css.match(/\.hero-banner\s*\{[^}]*\}/)![0], /forest-night/);
  const inline = source.match(/<script is:inline>([\s\S]*?)<\/script>/)![1];
  assert.match(inline, /--hero-offset/);
  assert.match(inline, /hero--scroll/);
  assert.match(inline, /is-ready/);
  // Solo se oculta la foto si hay JS (html.js); sin JS se ve como siempre.
  assert.match(css, /:global\(html\.js\) \.hero:not\(\.is-ready\) \.hero-banner__image/);
});
