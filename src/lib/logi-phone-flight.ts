type Point = { x: number; y: number };

/** Extend the hand → tapped-point ray just beyond the viewport. */
export function getPhoneApproach(origin: Point, target: Point, viewport: { width: number; height: number }): Point {
  let dx = target.x - origin.x, dy = target.y - origin.y;
  const distance = Math.hypot(dx, dy);
  // Tapping exactly on the hand has no direction; summon vertically from above.
  if (distance < 1) { dx = 0; dy = -1; }
  else { dx /= distance; dy /= distance; }
  const margin = 60;
  const horizontal = dx > 0 ? (viewport.width + margin - origin.x) / dx
    : dx < 0 ? (-margin - origin.x) / dx : Infinity;
  const vertical = dy > 0 ? (viewport.height + margin - origin.y) / dy
    : dy < 0 ? (-margin - origin.y) / dy : Infinity;
  const travel = Math.max(0, Math.min(horizontal, vertical));
  return { x: origin.x + dx * travel, y: origin.y + dy * travel };
}
