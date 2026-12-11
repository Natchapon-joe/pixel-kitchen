import { desktop, mobile } from "@/lib/kitchen-layout";

function Herb({ x, y, scale = 1, id }: { x: number; y: number; scale?: number; id: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="6" rx="44" ry="10" fill="#683623" opacity=".16" />
      <g stroke="#647343" strokeWidth="2.4" fill="none" strokeLinecap="round">
        <path d="M0-45Q-3-85-24-105M1-48Q13-84 34-100M0-47Q-7-75-2-124M-4-44Q-17-68-44-76M5-44Q21-65 42-64" />
      </g>
      <path fill="#657748" d="M-16-91q-27-1-23-27 23 2 23 27ZM-5-108q-15-19 1-32 15 14-1 32ZM13-77q-1-25 24-29-3 22-24 29ZM-22-68q-24 5-32-14 21-6 32 14ZM24-59q8-18 30-8-11 14-30 8Z" />
      <path fill="#859359" d="M-5-90q0-23 16-27 7 18-16 27ZM-9-66q-22-6-23-26 22 2 23 26ZM11-66q7-19 30-17-8 18-30 17ZM-24-105l-10-10 5 13Z" />
      <path d="M-33-46h66L25-5Q23 1 14 2h-28Q-23 1-25-5Z" fill={`url(#${id}-pot)`} stroke="#ad623f" />
      <path d="M-22-38l6 32m11-32 2 34m13-34L7-4m15-34L17-7" stroke="#a85b3d" strokeOpacity=".32" strokeWidth="2" strokeLinecap="round" />
      <ellipse cy="-47" rx="34" ry="9" fill="#d18c62" stroke="#9f5c40" />
      <ellipse cy="-48" rx="28" ry="6" fill="#78503b" />
      <path d="M-4-48l-4-18M4-48l7-18" stroke="#647343" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

function Towel({ x, y, rotation, id }: { x: number; y: number; rotation: number; id: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation})`}>
      <path d="M6 12h106l-4 102H-1Z" fill="#723c20" opacity=".19" filter={`url(#${id}-shadow)`} />
      <path d="M3 0h104l-2 77 4 21-37-3-76 3L1 65Z" fill={`url(#${id}-cloth)`} stroke="#bf6748" />
      <path d="M3 0h104l-2 77 4 21-37-3-76 3L1 65Z" fill={`url(#${id}-gingham)`} opacity=".59" />
      <path d="M8 5h94l-2 71 3 17-30-3-71 3 4-28Z" fill="none" stroke="#fff0d6" strokeOpacity=".58" strokeDasharray="2 2" />
      <path d="M49 0q-5 48 3 94M92 3q-7 38 0 90" stroke="#ac4e32" strokeOpacity=".32" fill="none" />
    </g>
  );
}

export function KitchenArt({ compact = false }: { compact?: boolean }) {
  const layout = compact ? mobile : desktop;
  const { width, height, wall, board } = layout;
  const id = compact ? "m" : "d";
  const woodGrain = Array.from({ length: 23 }, (_, i) => {
    const x = ((i * 193) % (width + 150)) - 50;
    const y = wall + 18 + ((i * 57) % (height - wall - 12));
    const len = 39 + ((i * 29) % 170);
    return <path key={i} d={`M${x} ${y}q${len / 2} ${i % 2 ? -5 : 4} ${len} 0`} />;
  });

  return (
    <svg className={compact ? "scene-art scene-art-mobile" : "scene-art scene-art-desktop"}
      viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-wall`} x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#fbefdb" /><stop offset="1" stopColor="#ecd2ae" />
        </linearGradient>
        <linearGradient id={`${id}-counter`} x1="0" y1="0" x2=".48" y2="1">
          <stop stopColor="#edc292" /><stop offset=".57" stopColor="#e5b582" /><stop offset="1" stopColor="#dba674" />
        </linearGradient>
        <linearGradient id={`${id}-board`} x1="0" y1="0" x2=".75" y2="1">
          <stop stopColor="#ce8c54" /><stop offset=".48" stopColor="#bd7744" /><stop offset="1" stopColor="#a86035" />
        </linearGradient>
        <linearGradient id={`${id}-pot`}><stop stopColor="#d78d64" /><stop offset="1" stopColor="#b86c4d" /></linearGradient>
        <linearGradient id={`${id}-cloth`} x2=".25" y2="1"><stop stopColor="#e59b78" /><stop offset="1" stopColor="#d37c58" /></linearGradient>
        <radialGradient id={`${id}-light`}><stop stopColor="#fff8dc" stopOpacity=".63" /><stop offset="1" stopColor="#fff7dc" stopOpacity="0" /></radialGradient>
        <pattern id={`${id}-tile`} width="94" height="48" patternUnits="userSpaceOnUse">
          <path d="M0 47.5h94m-47-48v48" fill="none" stroke="#b78c64" strokeOpacity=".28" />
          <path d="M0 1h94M48 0v48" stroke="#fff9e9" strokeOpacity=".63" />
        </pattern>
        <pattern id={`${id}-gingham`} width="23" height="23" patternUnits="userSpaceOnUse">
          <path d="M6 0v23M0 6h23" stroke="#fff2df" strokeOpacity=".49" strokeWidth="10" />
          <path d="M6 0v23M0 6h23" stroke="#fff4df" strokeOpacity=".22" strokeWidth="3" />
        </pattern>
        <filter id={`${id}-shadow`} x="-.3" y="-.4" width="1.6" height="2"><feGaussianBlur stdDeviation="8" /></filter>
      </defs>

      <path d={`M0 0h${width}v${wall + 2}H0Z`} fill={`url(#${id}-wall)`} />
      <path d={`M0 0h${width}v${wall}H0Z`} fill={`url(#${id}-tile)`} />
      <ellipse cx={width * .42} cy="1" rx={width * .5} ry={wall * 1.4} fill={`url(#${id}-light)`} />
      <path d={`M0 ${wall}h${width}v${height - wall}H0Z`} fill={`url(#${id}-counter)`} />
      <path d={`M0 ${wall}h${width}m-${width} 4h${width}`} stroke="#9b6742" strokeWidth="2" opacity=".35" />
      <path d={`M0 ${wall + 50}h${width}m-${width} 63h${width}m-${width} 73h${width}m-${width} 83h${width}m-${width} 79h${width}m-${width} 77h${width}`} stroke="#a77246" strokeOpacity=".27" />
      <g fill="none" stroke="#9f673f" strokeOpacity=".21" strokeWidth="1.15">{woodGrain}</g>

      <g transform={compact ? "translate(19 -4) scale(.62)" : "translate(72 11)"}>
        <path d="M0 82h179v12H0Z" fill="#bd8456" opacity=".28" filter={`url(#${id}-shadow)`} />
        <path d="M11 79v10l10-1 8-9m118 0v10l10-1 8-9" fill="#a06640" opacity=".64" />
        <rect x="-4" y="72" width="184" height="11" rx="3" fill="#9a5e3b" />
        <rect x="-4" y="70" width="184" height="8" rx="3" fill="#d29a69" stroke="#b98256" />
        <rect x="17" y="36" width="39" height="34" rx="7" fill="#bd7852" stroke="#a96342" />
        <path d="M19 44h35v19H19" fill="#e5bc8b" />
        <path d="M27 52h19m-14 5h9" stroke="#ab7652" strokeLinecap="round" />
        <rect x="16" y="31" width="41" height="8" rx="3" fill="#8b573c" />
        <rect x="63" y="25" width="42" height="45" rx="7" fill="#e3bb7f" stroke="#c4935c" />
        <path d="M66 36h36v26H66Z" fill="#f5e3bc" />
        <path d="M76 48h16m-14 5h12" stroke="#aa8156" strokeLinecap="round" />
        <rect x="62" y="21" width="44" height="8" rx="3" fill="#a66f45" />
        <path d="M129 45h29v16q-2 9-14 9-13 0-15-9Z" fill="#798756" stroke="#5f6d46" />
        <path d="M157 47h6q10 1 4 10-3 4-9 3" fill="none" stroke="#65754c" strokeWidth="3" />
        <ellipse cx="143.5" cy="45" rx="14.5" ry="3" fill="#a6aa72" />
      </g>

      <g transform={compact ? "translate(215 17) scale(.46)" : "translate(593 28)"} fill="none" strokeLinecap="round">
        <path d="M0 6h125" stroke="#ba8f63" strokeWidth="4" />
        <circle cx="1" cy="6" r="4" fill="#c3986e" /><circle cx="124" cy="6" r="4" fill="#c3986e" />
        <path d="M24 8q-6 2-4 8l4 5v14" stroke="#a67855" strokeWidth="3" />
        <path d="M24 24v29" stroke="#a67855" strokeWidth="7" />
        <path d="M24 52c-6 9-17 18-17 29s9 15 17 15 17-4 17-15-11-20-17-29Zm0 0c-4 13-8 21-8 29s3 15 8 15 8-7 8-15-4-16-8-29Z" stroke="#a0836c" strokeWidth="1.7" />
        <path d="M75 8q-6 2-4 8l4 5v30" stroke="#a67855" strokeWidth="3" />
        <path d="M75 23v41" stroke="#9c6e4c" strokeWidth="7" />
        <path d="M75 57c-8 0-13 8-13 18s5 18 13 18 13-8 13-18-5-18-13-18Z" fill="#bc895f" stroke="#a57551" />
        <path d="M73 65q-6 5-5 12" stroke="#d9a77d" strokeWidth="2" />
      </g>

      <Towel x={compact ? 352 : 1001} y={compact ? 312 : 228} rotation={compact ? 17 : 19} id={id} />
      <Herb x={compact ? 33 : 137} y={compact ? 353 : 302} scale={compact ? .42 : 1.15} id={id} />

      <g transform={`translate(${board.x} ${board.y})`}>
        <rect x="-3" y="16" width={board.w + 6} height={board.h + 2} rx="26" fill="#7c422d" opacity=".34" filter={`url(#${id}-shadow)`} />
        <rect y="8" width={board.w} height={board.h} rx="23" fill="#8f4f30" stroke="#87482a" />
        <rect width={board.w} height={board.h} rx="23" fill={`url(#${id}-board)`} stroke="#9c5d35" />
        <rect x="12" y="11" width={board.w - 24} height={board.h - 23} rx="16" fill="none" stroke="#8f4e2e" strokeOpacity=".67" />
        <rect x="12" y="12.5" width={board.w - 24} height={board.h - 23} rx="16" fill="none" stroke="#f4b981" strokeOpacity=".4" />
        <g fill="none" stroke="#794429" strokeOpacity=".25" strokeLinecap="round">
          <path d={`M27 23Q${board.w * .43} 13 ${board.w - 42} 24M23 133q79-6 128-2t${board.w - 194} -5M43 51q59-13 104-7t${board.w - 197} 1M32 70q52 3 94-2t84-3M${board.w - 120} 110q44-4 94-1M${board.w - 143} 113q50 3 109-1`} />
          <path d="M29 106h51m-43 4h31M41 56h48m-36 4h27" />
        </g>
        <rect x={board.w - 40} y="59" width="13" height="42" rx="6.5" fill="#7c432a" />
        <rect x={board.w - 39} y="63" width="11" height="35" rx="5.5" fill="#dda676" />
      </g>

    </svg>
  );
}
