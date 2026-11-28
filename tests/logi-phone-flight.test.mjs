import test from 'node:test';
import assert from 'node:assert/strict';
import { getPhoneApproach } from '../src/lib/logi-phone-flight.ts';

test('phone approaches through the tapped point from every direction', () => {
  const origin = { x: 400, y: 300 }, viewport = { width: 1000, height: 700 };
  for (const target of [{ x: 50, y: 300 }, { x: 900, y: 300 }, { x: 400, y: 30 }, { x: 400, y: 650 },
    { x: 20, y: 20 }, { x: 950, y: 20 }, { x: 20, y: 650 }, { x: 950, y: 650 }]) {
    const start = getPhoneApproach(origin, target, viewport);
    const dx = target.x - origin.x, dy = target.y - origin.y;
    assert.ok(Math.abs((start.x - origin.x) * dy - (start.y - origin.y) * dx) < 1e-7, 'flight is collinear with tap');
    assert.ok((start.x - origin.x) * dx + (start.y - origin.y) * dy > 0, 'approaches from tapped side');
    assert.ok(start.x < 0 || start.x > viewport.width || start.y < 0 || start.y > viewport.height, 'starts offscreen');
  }
});

test('a tap directly on the hand has a finite upward fallback', () => {
  assert.deepEqual(getPhoneApproach({ x: 50, y: 60 }, { x: 50, y: 60 }, { width: 390, height: 844 }), { x: 50, y: -60 });
});
