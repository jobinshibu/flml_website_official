import test from 'node:test';
import assert from 'node:assert/strict';
import { getLogiAim } from '../src/lib/logi-aim.ts';

test('glove direction and effect origin align with targets in every quadrant at both mascot sizes', () => {
  for (const width of [96, 120]) {
    const bounds = { left: 500, top: 300, width, height: width * 208 / 192 };
    for (const power of ['beam', 'phone']) for (const target of [
      {x:100,y:100}, {x:1000,y:100}, {x:100,y:650}, {x:1000,y:650},
      {x:560,y:20}, {x:560,y:700}, {x:20,y:350}, {x:1200,y:350},
    ]) {
      const aim = getLogiAim(bounds, target, power);
      const ray = { x: target.x - aim.origin.x, y: target.y - aim.origin.y };
      assert.ok(Math.abs(ray.x * aim.direction.y - ray.y * aim.direction.x) < 1e-8, 'finger and effect share the target line');
      assert.ok(ray.x * aim.direction.x + ray.y * aim.direction.y > 0, 'finger faces toward target');
      assert.equal(aim.facesLeft, target.x < bounds.left + width / 2);
      assert.ok(aim.wrist.x >= 891, 'bent arm stays outside the head');
      if (power === 'beam') assert.deepEqual(aim.origin, aim.fingertip);
    }
  }
});

test('nearby taps produce finite, shortened hand poses', () => {
  const bounds = { left: 10, top: 10, width: 120, height: 130 };
  for (let x = 10; x <= 130; x += 5) for (let y = 10; y <= 140; y += 5) {
    const aim = getLogiAim(bounds, {x,y}, 'phone');
    assert.ok([aim.angle, aim.armScale, aim.origin.x, aim.origin.y].every(Number.isFinite));
    assert.ok(aim.armScale > 0 && aim.armScale <= 1);
  }
});
