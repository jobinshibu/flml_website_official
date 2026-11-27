"use client";

import { useEffect, useRef } from "react";

const animations = {
  pointing: { row: 0, durations: [1000] },
  idle: { row: 0, durations: [280, 110, 110, 140, 140, 320] },
  moving: { row: 1, durations: [180, 180, 180, 180, 180, 180, 180, 280] },
  movingLeft: { row: 2, durations: [180, 180, 180, 180, 180, 180, 180, 280] },
  backflipping: { row: 2, durations: [130, 150, 220, 220, 160, 220] },
  waving: { row: 3, durations: [140, 140, 140, 280] },
  happy: { row: 4, durations: [140, 140, 140, 140, 280] },
  listening: { row: 6, durations: [150, 150, 150, 150, 150, 260] },
  thinking: { row: 7, durations: [120, 120, 120, 120, 120, 220] },
  speaking: {
    row: 0,
    durations: [120, 160, 190, 145, 120, 160, 190, 145]
  }, review: { row: 8, durations: [150, 150, 150, 150, 150, 280] },
} as const;

export type BytePose = keyof typeof animations;

/** Byte's 8 × 11 sprite sheet uses 192 × 208 cells. */
export default function ByteSprite({ pose = "idle", speechBeat = 0 }: { pose?: BytePose; speechBeat?: number }) {
  const spriteRef = useRef<HTMLSpanElement>(null);
  const activeSpeechBeat = pose === "speaking" ? speechBeat : 0;

  useEffect(() => {
    for (const source of ["/byte/pointing.png", "/byte/talking.png"]) {
      const image = new window.Image();
      image.src = source;
    }
  }, []);

  useEffect(() => {
    const sprite = spriteRef.current;
    if (!sprite || pose === "pointing") return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animation = animations[pose];
    const cycleDuration = animation.durations.reduce<number>((sum, duration) => sum + duration, 0);
    let frameRequest = 0;
    let startedAt = performance.now();
    let lookDirection: number | null = null;
    let lastPointerMove = -Infinity;
    let lastCell = "";

    const paint = (column: number, row: number) => {
      const cell = `${column},${row}`;
      if (cell === lastCell) return;
      lastCell = cell;
      sprite.dataset.byteFrame = cell;
      sprite.style.backgroundPosition = pose === "speaking"
        ? `${column * 100}% ${row * 100}%`
        : `${(column / 7) * 100}% ${(row / 10) * 100}%`;
    };

    const animate = (now: number) => {
      if (pose === "idle" && lookDirection !== null && now - lastPointerMove < 1000) {
        // Rows 9 and 10 contain sixteen clockwise look directions, starting up.
        paint(lookDirection % 8, 9 + Math.floor(lookDirection / 8));
      } else {
        let elapsed = (now - startedAt) % cycleDuration;
        let column = 0;
        while (column < animation.durations.length - 1 && elapsed >= animation.durations[column]) {
          elapsed -= animation.durations[column];
          column++;
        }
        if (pose === "speaking") {
          const mouth = [0, 1, 2, 1, 0, 3, 2, 1][column];
          paint(mouth % 2, Math.floor(mouth / 2));
        } else if (pose === "backflipping") {
          // Side-facing frames tuck the legs during the jump and rotation.
          paint([0, 2, 3, 3, 4, 0][column], animation.row);
        } else {
          paint(column, animation.row);
        }
      }
      frameRequest = window.requestAnimationFrame(animate);
    };

    const restart = () => {
      window.cancelAnimationFrame(frameRequest);
      lookDirection = null;
      paint(0, animation.row);
      if (!document.hidden && !motionPreference.matches) {
        startedAt = performance.now();
        frameRequest = window.requestAnimationFrame(animate);
      }
    };

    const followPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || motionPreference.matches) return;
      const bounds = sprite.getBoundingClientRect();
      const dx = event.clientX - (bounds.left + bounds.width * 0.55);
      const dy = event.clientY - (bounds.top + bounds.height * 0.38);
      lookDirection = Math.hypot(dx, dy) < 24
        ? null
        : Math.round(((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360) / 22.5) % 16;
      lastPointerMove = performance.now();
    };
    const clearPointer = () => { lookDirection = null; };

    restart();
    document.addEventListener("visibilitychange", restart);
    motionPreference.addEventListener("change", restart);
    if (pose === "idle") {
      window.addEventListener("pointermove", followPointer, { passive: true });
      window.addEventListener("blur", clearPointer);
      document.addEventListener("pointerleave", clearPointer);
    }
    return () => {
      window.cancelAnimationFrame(frameRequest);
      document.removeEventListener("visibilitychange", restart);
      motionPreference.removeEventListener("change", restart);
      window.removeEventListener("pointermove", followPointer);
      window.removeEventListener("blur", clearPointer);
      document.removeEventListener("pointerleave", clearPointer);
    };
  }, [pose, activeSpeechBeat]);

  return (
    <span
      ref={spriteRef}
      aria-hidden="true"
      data-byte-pose={pose}
      className="block w-full pointer-events-none"
      style={{
        aspectRatio: "192 / 208",
        transform: pose === "speaking" ? "scale(0.9)" : undefined,
        transformOrigin: "bottom center",
        backgroundImage: pose === "pointing" ? 'url("/byte/pointing.png")' : pose === "speaking" ? 'url("/byte/talking.png")' : 'url("/byte/spritesheet.png")',
        backgroundSize: pose === "pointing" ? "100% 100%" : pose === "speaking" ? "200% 200%" : "800% 1100%",
        backgroundPosition: `0% ${animations[pose].row * 10}%`,
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}
