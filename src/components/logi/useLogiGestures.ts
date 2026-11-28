"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";

export type LogiPower = "beam" | "phone";
export type ScreenPoint = { x: number; y: number };
const HOLD_MS = 600;
const DOUBLE_TAP_MS = 320;
const MOVE_TOLERANCE = 10;

/** Screen-wide pointer gestures; normal page clicks and scrolling retain their native behavior. */
export function useLogiGestures(onTap: () => void, onPower: (power: LogiPower, target: ScreenPoint) => void) {
  const [effect, setEffect] = useState<{ power: LogiPower; target: ScreenPoint; id: number } | null>(null);
  const [charging, setCharging] = useState(false);
  const busy = useRef(false);
  const callbacks = useRef({ onTap, onPower });
  callbacks.current = { onTap, onPower };
  const cancelRef = useRef<() => void>(() => {});
  const clickRef = useRef<(event: ReactMouseEvent<HTMLButtonElement>) => void>(() => {});

  useEffect(() => {
    let hold: ReturnType<typeof setTimeout> | undefined;
    let tap: ReturnType<typeof setTimeout> | undefined;
    let finish: ReturnType<typeof setTimeout> | undefined;
    let sequence = 0;
    let pointer: (ScreenPoint & { id: number; mascot: boolean; held: boolean }) | null = null;
    let lastTap: (ScreenPoint & { time: number }) | null = null;
    let suppressClick = false;
    const clearHold = () => { clearTimeout(hold); hold = undefined; setCharging(false); };
    const cancel = () => {
      clearHold(); clearTimeout(tap); tap = undefined;
      pointer = null; lastTap = null; suppressClick = true;
    };
    cancelRef.current = cancel;
    const play = (power: LogiPower, target: ScreenPoint) => {
      clearHold(); clearTimeout(tap); tap = undefined; clearTimeout(finish);
      lastTap = null; suppressClick = true; busy.current = true;
      callbacks.current.onPower(power, target);
      setEffect({ power, target, id: ++sequence });
      finish = setTimeout(() => { setEffect(null); busy.current = false; }, power === "beam" ? 2400 : 4200);
    };
    const down = (event: PointerEvent) => {
      // A second finger belongs to a pinch/scroll gesture, never a power gesture.
      if (!event.isPrimary) { cancel(); return; }
      if (event.button !== 0) return;
      clearHold(); suppressClick = false;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY,
        mascot: !!(event.target as Element | null)?.closest?.('[data-logi-trigger]'), held: false };
      setCharging(true);
      hold = setTimeout(() => {
        if (!pointer) return;
        pointer.held = true;
        play("beam", { x: pointer.x, y: pointer.y });
      }, HOLD_MS);
    };
    const move = (event: PointerEvent) => {
      if (pointer && pointer.id === event.pointerId && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > MOVE_TOLERANCE) cancel();
    };
    const up = (event: PointerEvent) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const press = pointer;
      pointer = null; clearHold();
      if (press.held) return;
      const now = performance.now();
      if (lastTap && now - lastTap.time <= DOUBLE_TAP_MS && Math.hypot(press.x - lastTap.x, press.y - lastTap.y) <= 36) {
        play("phone", { x: press.x, y: press.y });
      } else {
        lastTap = { x: press.x, y: press.y, time: now };
        if (press.mascot) {
          clearTimeout(tap);
          tap = setTimeout(() => { tap = undefined; callbacks.current.onTap(); }, DOUBLE_TAP_MS);
        }
      }
    };
    const click = (event: MouseEvent) => {
      if (suppressClick && event.detail !== 0) { event.preventDefault(); event.stopPropagation(); }
    };
    const contextMenu = (event: MouseEvent) => {
      if (pointer || suppressClick) event.preventDefault();
    };
    clickRef.current = (event) => {
      event.stopPropagation();
      // Pointer taps are resolved by the document listener. Enter/Space remains immediate.
      if (event.detail === 0) { clearTimeout(tap); callbacks.current.onTap(); }
    };
    const abort = () => { cancel(); clearTimeout(finish); busy.current = false; setEffect(null); };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointermove", move, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", cancel, true);
    document.addEventListener("click", click, true);
    document.addEventListener("contextmenu", contextMenu, true);
    window.addEventListener("scroll", cancel, true);
    window.addEventListener("resize", abort);
    window.addEventListener("blur", abort);
    document.addEventListener("visibilitychange", abort);
    return () => {
      clearTimeout(hold); clearTimeout(tap); clearTimeout(finish);
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("click", click, true);
      document.removeEventListener("contextmenu", contextMenu, true);
      window.removeEventListener("scroll", cancel, true);
      window.removeEventListener("resize", abort);
      window.removeEventListener("blur", abort);
      document.removeEventListener("visibilitychange", abort);
    };
  }, []);

  return { effect, power: effect?.power || null, charging, busy,
    cancel: () => cancelRef.current(),
    handlers: { onClick: (event: ReactMouseEvent<HTMLButtonElement>) => clickRef.current(event) } };
}
