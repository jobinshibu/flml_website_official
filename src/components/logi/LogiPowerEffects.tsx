"use client";

import { useId, type CSSProperties } from "react";
import type { LogiPower, ScreenPoint } from "./useLogiGestures";
import styles from "./LogiPowerEffects.module.css";

export default function LogiPowerEffects({ effect, origin, phoneStart }: {
  effect: { power: LogiPower; target: ScreenPoint; id: number } | null;
  origin: ScreenPoint; phoneStart: ScreenPoint;
}) {
  const uid = useId().replace(/:/g, "");
  if (!effect) return null;
  const dx = phoneStart.x - origin.x, dy = phoneStart.y - origin.y;
  const direction = dx < 0 ? -1 : 1;
  const distance = Math.hypot(dx, dy) || 1;
  const phoneStyle = { left: origin.x, top: origin.y,
    "--start-x": `${dx}px`, "--start-y": `${dy}px`,
    "--mid-x": `${dx * .42}px`, "--mid-y": `${dy * .42}px`,
    "--settle-x": `${-dx / distance * 3}px`, "--settle-y": `${-dy / distance * 3}px`,
    "--spin": `${direction * 130}deg`, "--tilt": `${direction * 65}deg`,
  } as CSSProperties;
  return <div key={effect.id} aria-hidden="true" className={styles.stage} data-logi-effect={effect.power}>
    {effect.power === "beam" ? <>
      <svg className={styles.canvas}>
        <defs><radialGradient id={`${uid}-impact`}><stop stopColor="#fff" /><stop offset=".18" stopColor="#a5f3fc" /><stop offset="1" stopColor="#22d3ee" stopOpacity="0" /></radialGradient></defs>
        <g className={styles.beam}>
          <line className={styles.beamHalo} x1={origin.x} y1={origin.y} x2={effect.target.x} y2={effect.target.y} pathLength="1" />
          <line className={styles.beamEdge} x1={origin.x} y1={origin.y} x2={effect.target.x} y2={effect.target.y} pathLength="1" />
          <line data-logi-beam="core" className={styles.beamCore} x1={origin.x} y1={origin.y} x2={effect.target.x} y2={effect.target.y} pathLength="1" />
        </g>
        <circle className={styles.muzzle} cx={origin.x} cy={origin.y} r="16" fill={`url(#${uid}-impact)`} />
        <g className={styles.impact} style={{ transformOrigin: `${effect.target.x}px ${effect.target.y}px` }}>
          <circle cx={effect.target.x} cy={effect.target.y} r="32" fill={`url(#${uid}-impact)`} />
          <circle className={styles.impactRing} cx={effect.target.x} cy={effect.target.y} r="21" />
          {Array.from({ length: 8 }, (_, i) => {
            const angle = i * Math.PI / 4;
            return <line key={i} className={styles.spark} x1={effect.target.x + Math.cos(angle) * 23} y1={effect.target.y + Math.sin(angle) * 23}
              x2={effect.target.x + Math.cos(angle) * (i % 2 ? 32 : 43)} y2={effect.target.y + Math.sin(angle) * (i % 2 ? 32 : 43)} />;
          })}
        </g>
      </svg>
    </> : <>
      <svg className={styles.canvas}>
        <path data-logi-phone-axis="true" className={styles.wake} d={`M${phoneStart.x},${phoneStart.y} L${origin.x},${origin.y}`} pathLength="1" />
      </svg>
      <div className={styles.catchLight} style={{ left: origin.x, top: origin.y }} />
      <div className={styles.phoneFlight} style={phoneStyle}>
        <div className={styles.phone}>
          <svg viewBox="0 0 60 112" className={styles.device}>
            <defs>
              <linearGradient id={`${uid}-metal`} x2="1" y2="1"><stop stopColor="#f8fafc" /><stop offset=".2" stopColor="#64748b" /><stop offset=".45" stopColor="#cbd5e1" /><stop offset=".75" stopColor="#334155" /><stop offset="1" stopColor="#e2e8f0" /></linearGradient>
              <linearGradient id={`${uid}-glass`} x2=".8" y2="1"><stop stopColor="#020617" /><stop offset=".55" stopColor="#172554" /><stop offset="1" stopColor="#0891b2" /></linearGradient>
              <linearGradient id={`${uid}-shine`} x2="1" y2="1"><stop stopColor="white" stopOpacity=".6" /><stop offset=".5" stopColor="white" stopOpacity=".04" /><stop offset="1" stopColor="white" stopOpacity="0" /></linearGradient>
            </defs>
            <rect x="4" y="2" width="53" height="108" rx="10" fill={`url(#${uid}-metal)`} />
            <rect x="6" y="3" width="48" height="104" rx="9" fill="#020617" stroke="#94a3b8" strokeWidth=".8" />
            <rect x="8" y="6" width="44" height="98" rx="7" fill={`url(#${uid}-glass)`} />
            <path d="M8 75 Q22 43 52 55 V97 Q52 104 45 104 H15 Q8 104 8 97Z" fill="#22d3ee" opacity=".25" />
            <path d="M8 87 Q28 55 52 68" fill="none" stroke="#67e8f9" strokeWidth="1.2" opacity=".6" />
            <rect x="21" y="9" width="18" height="5" rx="3" fill="#020617" />
            <circle cx="36" cy="11.5" r="1" fill="#334155" />
            <text x="30" y="38" textAnchor="middle" fill="#f8fafc" fontFamily="system-ui" fontSize="12" fontWeight="300">09:41</text>
            <circle cx="30" cy="64" r="9" fill="#e0f2fe" opacity=".12" />
            <path d="M27 59v10h7" fill="none" stroke="#ecfeff" strokeWidth="2" strokeLinecap="round" />
            <rect x="22" y="99" width="16" height="1.5" rx="1" fill="#e2e8f0" />
            <path d="M8 13 Q8 6 15 6 H45 Q52 6 52 13 L8 80Z" fill={`url(#${uid}-shine)`} />
            <path d="M56 30v15M3 25v9M3 40v13" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </>}
  </div>;
}
