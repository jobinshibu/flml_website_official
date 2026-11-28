"use client";

import { useId } from "react";
import { HAND_ROTATION, LOGI_RIG } from "@/lib/logi-aim";

/** Articulated suit sleeve with separate pointing and open-palm gloves. */
export default function LogiAimSprite({ angle, armScale, wrist, elbow, handPose }: {
  handPose: "pointing" | "open";
  angle: number; armScale: number; wrist: { x: number; y: number }; elbow: { x: number; y: number };
}) {
  const id = useId().replace(/:/g, '');
  const bodyOutline = 'M0 0H815V310Q831 390 822 485Q816 550 769 583Q743 601 710 616L718 647Q763 675 773 719L820 1305H0Z';
  return <svg aria-hidden="true" data-byte-pose="aiming" viewBox="0 0 1205 1305" preserveAspectRatio="none"
    className="block w-full pointer-events-none" style={{ aspectRatio: '192 / 208', overflow: 'visible' }}>
    <defs>
      <clipPath id={`${id}-body`}><path d={bodyOutline} /></clipPath>
      <clipPath id={`${id}-hand`}><rect x="825" y="120" width="162" height="261" /></clipPath>
      <linearGradient id={`${id}-sleeve`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#183a79" /><stop offset=".35" stopColor="#102c62" /><stop offset="1" stopColor="#06142f" />
      </linearGradient>
      <radialGradient id={`${id}-palm`} cx="40%" cy="35%" r="80%">
        <stop stopColor="#ffffff" /><stop offset=".6" stopColor="#e8edf4" /><stop offset="1" stopColor="#a5b2c4" />
      </radialGradient>
      <radialGradient id={`${id}-palm-pad`} cx="30%" cy="30%" r="85%">
        <stop stopColor="#fff" /><stop offset=".65" stopColor="#dce4ef" /><stop offset="1" stopColor="#a3b2c6" />
      </radialGradient>
      <radialGradient id={`${id}-palm-hollow`}>
        <stop stopColor="#bbc9db" /><stop offset="1" stopColor="#eef2f7" />
      </radialGradient>
      <linearGradient id={`${id}-cuff`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#fff" /><stop offset="1" stopColor="#aab9cc" />
      </linearGradient>
    </defs>
    <path d={`M${LOGI_RIG.shoulder.x} ${LOGI_RIG.shoulder.y} Q${elbow.x} ${elbow.y} ${wrist.x} ${wrist.y}`}
      fill="none" stroke={`url(#${id}-sleeve)`} strokeWidth="82" strokeLinecap="round" />
    <path d={`M${LOGI_RIG.shoulder.x} ${LOGI_RIG.shoulder.y - 24} Q${elbow.x - 8} ${elbow.y - 24} ${wrist.x - 12} ${wrist.y - 18}`}
      fill="none" stroke="#345282" strokeWidth="3" opacity=".5" />
    <image href="/byte/pointing.png" width="1205" height="1305" clipPath={`url(#${id}-body)`} />
    <g data-logi-arm="true" data-arm-angle={angle} transform={`translate(${wrist.x} ${wrist.y}) rotate(${angle}) scale(${armScale})`}>
      {handPose === "open" ? <g data-logi-hand="open" data-palm-facing="inside" transform="translate(0 16) scale(1 -1)">
        <path d="M-20-34 14-36 20 36-20 34Z" fill={`url(#${id}-cuff)`} stroke="#94a3b8" strokeWidth="2" />
        <path d="M8-31 24-35Q42-54 65-54L151-91Q165-97 173-85Q181-72 167-65L115-38 194-53Q211-55 214-40Q217-25 201-22L124-8 202 6Q217 9 215 25Q212 39 197 37L120 24 174 56Q187 64 180 78Q174 91 159 84L100 54Q84 66 72 68L89 100Q96 118 82 125Q68 133 57 118L29 80Q14 60 17 38L8 31Z"
          fill={`url(#${id}-palm)`} stroke="#95a3b7" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Palmar surface: cupped center, raised thumb pad and transverse finger folds. */}
        <ellipse cx="76" cy="0" rx="37" ry="43" fill={`url(#${id}-palm-hollow)`} />
        <path d="M27 18Q51 0 66 23Q83 49 66 80Q43 75 29 51Z" fill={`url(#${id}-palm-pad)`} />
        <path d="M38-27Q77-40 111-19M39-5Q80-15 108 18M29 17Q72 3 69 57Q67 69 59 77"
          fill="none" stroke="#8194ae" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M40-22Q76-34 106-15M41 0Q78-9 103 22M34 20Q65 12 63 54"
          fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".8" />
        <path d="M139-76 149-60M164-45 168-25M165 13 162 32M145 51 137 67M67 92 78 86"
          fill="none" stroke="#9aaec5" strokeWidth="4" strokeLinecap="round" />
        <path d="M110-47 118-33M126-17 128-5M123 17 120 29M105 44 99 56"
          fill="none" stroke="#a5b5ca" strokeWidth="4" strokeLinecap="round" />
      </g> : <g data-logi-hand="pointing" transform={`rotate(${HAND_ROTATION}) translate(${-LOGI_RIG.wrist.x} ${-LOGI_RIG.wrist.y})`}>
        <image href="/byte/pointing.png" width="1205" height="1305" clipPath={`url(#${id}-hand)`} />
      </g>}
    </g>
  </svg>;
}
