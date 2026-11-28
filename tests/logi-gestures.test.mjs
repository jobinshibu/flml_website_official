import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function harness() {
  let now = 0, id = 0, taps = 0, powers = 0;
  const activations = [];
  const timers = new Map(), state = [], cleanups = [];
  const listeners = new Map();
  const host = { addEventListener: (name, cb) => listeners.set(name, cb), removeEventListener() {} };
  const react = {
    useRef: current => ({ current }),
    useState: initial => { const index = state.push(initial) - 1; return [initial, value => state[index] = value]; },
    useEffect: effect => cleanups.push(effect()),
  };
  const output = ts.transpileModule(readFileSync(new URL('../src/components/logi/useLogiGestures.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const context = { exports: {}, require: () => react, window: host, document: host, performance: { now: () => now },
    setTimeout: (fn, delay) => { const key = ++id; timers.set(key, { fn, at: now + delay }); return key; },
    clearTimeout: key => timers.delete(key),
  };
  vm.runInNewContext(output, context);
  const hook = context.exports.useLogiGestures(() => taps++, (power, target) => { powers++; activations.push({ power, target }); });
  const event = (extra = {}) => ({ isPrimary: true, button: 0, pointerId: 1, clientX: 50, clientY: 50,
    detail: 1, target: { closest: () => null }, stopPropagation() {}, preventDefault() {}, ...extra });
  function advance(ms) {
    const end = now + ms;
    while (true) {
      const next = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      timers.delete(next[0]); now = next[1].at; next[1].fn();
    }
    now = end;
  }
  const tap = (extra = {}) => {
    listeners.get('pointerdown')(event(extra));
    listeners.get('pointerup')(event(extra));
    listeners.get('click')(event(extra));
  };
  return { hook, event, advance, tap, state, timers, listeners, cleanups, activations, counts: () => ({ taps, powers }) };
}

const mascot = { target: { closest: () => ({}) } };

test('a single mascot tap opens chat once; double tap anywhere only summons a phone', () => {
  const h = harness(); h.tap(mascot); h.advance(321);
  assert.equal(h.counts().taps, 1);
  h.tap(); h.advance(100); h.tap(); h.advance(400);
  assert.equal(h.state[0].power, 'phone');
  assert.deepEqual(h.counts(), { taps: 1, powers: 1 });
  h.advance(4200); assert.equal(h.hook.busy.current, false); assert.equal(h.state[0], null);
});

test('holding anywhere preserves the exact viewport target and suppresses release click', () => {
  const h = harness();
  const point = { clientX: 611, clientY: 287 };
  h.listeners.get('pointerdown')(h.event(point)); h.advance(601);
  assert.equal(h.state[0].power, 'beam');
  assert.equal(h.state[0].target.x, 611); assert.equal(h.state[0].target.y, 287);
  h.listeners.get('pointerup')(h.event(point));
  let prevented = false;
  h.listeners.get('click')(h.event({ preventDefault: () => { prevented = true; } }));
  h.advance(4000);
  assert.equal(prevented, true);
  assert.deepEqual(h.counts(), { taps: 0, powers: 1 });
});

test('dragging, scrolling, pointer cancellation and multi-touch cancel the hold', () => {
  for (const action of ['move', 'cancel', 'scroll', 'multitouch']) {
    const h = harness(); h.listeners.get('pointerdown')(h.event());
    if (action === 'move') h.listeners.get('pointermove')(h.event({ clientX: 80 }));
    if (action === 'cancel') h.listeners.get('pointercancel')();
    if (action === 'scroll') h.listeners.get('scroll')();
    if (action === 'multitouch') h.listeners.get('pointerdown')(h.event({ isPrimary: false }));
    h.advance(700); h.listeners.get('pointerup')(h.event()); h.advance(400);
    assert.deepEqual(h.counts(), { taps: 0, powers: 0 });
    assert.equal(h.state[1], false);
  }
});

test('ordinary page clicks stay native and distant or slow taps are not double taps', () => {
  const h = harness(); let prevented = false;
  h.tap({ preventDefault: () => { prevented = true; } });
  h.advance(100); h.tap({ clientX: 200 }); h.advance(321); h.tap({ clientX: 200 }); h.advance(400);
  assert.equal(prevented, false); assert.deepEqual(h.counts(), { taps: 0, powers: 0 });
});

test('double tapping Logi cancels the pending chat; another hold restarts at the new target', () => {
  const h = harness(); h.tap(mascot); h.advance(90); h.tap(mascot); h.advance(400);
  assert.deepEqual(h.counts(), { taps: 0, powers: 1 });
  const id = h.state[0].id;
  h.listeners.get('pointerdown')(h.event({ clientX: 777 })); h.advance(601);
  assert.equal(h.state[0].power, 'beam'); assert.equal(h.state[0].target.x, 777);
  assert.ok(h.state[0].id > id);
});

test('keyboard activation is immediate; blur and unmount clear pending work', () => {
  const h = harness(); h.hook.cancel(); h.hook.handlers.onClick(h.event({ detail: 0 }));
  assert.equal(h.counts().taps, 1);
  h.tap(mascot); h.listeners.get('blur')(); h.advance(1000);
  assert.equal(h.counts().taps, 1);
  h.listeners.get('pointerdown')(h.event()); h.cleanups.forEach(cleanup => cleanup());
  assert.equal(h.timers.size, 0);
});
