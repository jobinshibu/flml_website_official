export const LOGI_RIG = {
  width: 1205, height: 1305,
  shoulder: { x: 716, y: 655 },
  wrist: { x: 885, y: 356 },
  fingertip: { x: 909, y: 144 },
  openPalm: { x: 78, y: 8 },
};
const fingerAngle = Math.atan2(LOGI_RIG.fingertip.y - LOGI_RIG.wrist.y, LOGI_RIG.fingertip.x - LOGI_RIG.wrist.x);
export const HAND_ROTATION = -fingerAngle * 180 / Math.PI;

function handPoint(point: { x: number; y: number }) {
  const x = point.x - LOGI_RIG.wrist.x, y = point.y - LOGI_RIG.wrist.y;
  return { x: x * Math.cos(-fingerAngle) - y * Math.sin(-fingerAngle),
    y: x * Math.sin(-fingerAngle) + y * Math.cos(-fingerAngle) };
}

/** One rig drives both the rendered arm and the screen-space effect attachment. */
export function getLogiAim(bounds: { left: number; top: number; width: number; height: number },
  target: { x: number; y: number }, power: 'beam' | 'phone') {
  const facesLeft = target.x < bounds.left + bounds.width / 2;
  const scaleX = bounds.width / LOGI_RIG.width, scaleY = bounds.height / LOGI_RIG.height;
  let targetX = (target.x - bounds.left) / scaleX;
  if (facesLeft) targetX = LOGI_RIG.width - targetX;
  const targetY = (target.y - bounds.top) / scaleY;
  const shoulderAngle = Math.atan2(targetY - LOGI_RIG.shoulder.y, targetX - LOGI_RIG.shoulder.x);
  // Keep the wrist outside the oversized head; bend the elbow, then aim the glove independently.
  const wrist = { x: LOGI_RIG.shoulder.x + Math.max(175, Math.cos(shoulderAngle) * 240),
    y: LOGI_RIG.shoulder.y + Math.sin(shoulderAngle) * 220 };
  const elbow = { x: LOGI_RIG.shoulder.x + 125,
    y: LOGI_RIG.shoulder.y + Math.max(0, (wrist.y - LOGI_RIG.shoulder.y) * .6) };
  const dx = targetX - wrist.x, dy = targetY - wrist.y;
  const distance = Math.hypot(dx, dy);
  const attachment = power === 'beam' ? handPoint(LOGI_RIG.fingertip) : LOGI_RIG.openPalm;
  const armScale = distance < .001 ? .35 : Math.min(1, distance / (Math.hypot(attachment.x, attachment.y) + 35));
  const angle = distance < .001 ? -Math.PI / 2
    : Math.atan2(dy, dx) - Math.asin(Math.max(-1, Math.min(1, attachment.y * armScale / distance)));
  const toScreen = (point: { x: number; y: number }) => {
    const x = wrist.x + armScale * (point.x * Math.cos(angle) - point.y * Math.sin(angle));
    const y = wrist.y + armScale * (point.x * Math.sin(angle) + point.y * Math.cos(angle));
    return { x: bounds.left + (facesLeft ? LOGI_RIG.width - x : x) * scaleX, y: bounds.top + y * scaleY };
  };
  return { facesLeft, angle: angle * 180 / Math.PI, armScale, wrist, elbow, origin: toScreen(attachment),
    fingertip: toScreen(handPoint(LOGI_RIG.fingertip)),
    direction: { x: Math.cos(angle) * scaleX * (facesLeft ? -1 : 1), y: Math.sin(angle) * scaleY } };
}
