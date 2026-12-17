import React, { useMemo } from 'react';

const seeded = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };

function Wheat({ ripe }) {
  const ear = ripe ? '#E3A81C' : '#8DB646';
  return (
    <g>
      <path d="M0 0C1-22 0-44 2-62" stroke="#3E8A3F" strokeWidth="2.4" fill="none" />
      <path d="M0-12C-9-20-13-30-14-40M1-22C9-28 13-38 13-48" stroke="#3E8A3F" strokeWidth="3" fill="none" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} fill={ear}><ellipse cx={-1} cy={-60 - i * 6} rx="2.6" ry="4.6" transform={`rotate(-24 -1 ${-60 - i * 6})`} /><ellipse cx={5} cy={-60 - i * 6} rx="2.6" ry="4.6" transform={`rotate(24 5 ${-60 - i * 6})`} /></g>
      ))}
      <path d="M2-88V-100M-1-84L-6-97M5-84L10-97" stroke={ear} strokeWidth="1.2" />
    </g>
  );
}

function Pulse({ flower }) {
  const leaf = (x, y, r, s = 1) => <path d="M0 0C-9-5-9-17 0-24C9-17 9-5 0 0Z" transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />;
  return (
    <g>
      <path d="M0 0C0-18 1-34 0-52M0-16L-15-30M0-24L15-40" stroke="#2F6F35" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <g fill="#2E8B57">{leaf(-15, -28, -52)}{leaf(-13, -30, 4, 0.9)}{leaf(15, -38, 52)}{leaf(13, -40, -4, 0.9)}{leaf(0, -50, 0)}{leaf(0, -48, -50, 0.9)}{leaf(0, -48, 50, 0.9)}</g>
      {flower && <g fill="#F7BF1B"><circle cx="-5" cy="-60" r="3.4" /><circle cx="9" cy="-54" r="3" /></g>}
    </g>
  );
}

/** The crop line: plants standing on the soil surface. crops picks which plant is drawn on each half. */
function Crops({ crops }) {
  const plants = useMemo(() => {
    const rnd = seeded(7);
    const out = [];
    for (let row = 0; row < 2; row += 1) {
      for (let x = 8 + row * 13; x < 1600; x += 25 + rnd() * 9) {
        out.push({ x, row, s: (row ? 1.12 : 0.86) + rnd() * 0.24, kind: crops[Math.min(crops.length - 1, Math.floor((x / 1600) * crops.length))] });
      }
    }
    return out;
  }, [crops]);
  return plants.map((p, i) => (
    <g key={i} transform={`translate(${p.x} ${p.row ? 149 : 139}) scale(${p.s})`} opacity={p.row ? 1 : 0.72}>
      <g className="sprout" style={{ animationDelay: `${Math.round((p.x / 1600) * 450)}ms` }}>
        {/wheat|rice|corn/i.test(p.kind) ? <Wheat ripe={/ripe/.test(p.kind)} /> : <Pulse flower />}
      </g>
    </g>
  ));
}

/**
 * The farm seen from the side: sky (weather) above, the crop at ground level, black cotton soil (soil test) below.
 * `sky` and `children` are the content placed in the sky and in the soil.
 */
export default function FieldScene({ sky, children, crops = ['wheat ripe', 'gram'], overcast = false, className = '' }) {
  return (
    <section className={className}>
      <div className={`relative overflow-hidden ${overcast ? 'bg-[#D5DEE0]' : 'bg-sky-200'}`}>
        {!overcast && <div className="absolute -right-9 -top-9 h-28 w-28 rounded-full bg-sarson-300 sm:right-[8%] sm:top-10 sm:h-36 sm:w-36" aria-hidden="true" />}
        <div className="wrap relative z-10">{sky}</div>
        <svg viewBox="0 0 1600 150" preserveAspectRatio="xMidYMax slice" className="relative block h-32 w-full sm:h-40" aria-hidden="true">
          <path d="M0 92C180 60 330 84 520 70S900 48 1100 74S1450 62 1600 80V150H0Z" fill="#A9CFB0" />
          <path d="M0 112C260 92 480 112 760 100S1300 92 1600 108V150H0Z" fill="#7DB488" />
          <Crops crops={crops} />
          <path d="M0 146C200 140 420 149 700 144S1300 148 1600 143V150H0Z" fill="#463830" />
        </svg>
      </div>
      <div className="relative overflow-hidden bg-soil-900 text-white">
        {/* Topsoil, then the deep cracks black cotton soil is known for */}
        <svg viewBox="0 0 1600 360" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M0 0H1600V30C1350 42 1200 22 900 34S350 44 0 28Z" fill="#463830" />
          <path d="M0 28C350 44 600 46 900 34S1350 42 1600 30V250C1300 268 1000 240 700 258S250 246 0 262Z" fill="#332823" />
          <g fill="none" stroke="#1D1612" strokeWidth="4" strokeLinecap="round" opacity=".75">
            <path d="M180 34L172 80L190 120L180 178" /><path d="M172 80L150 104" /><path d="M560 42L572 92L556 134" /><path d="M572 92L598 112" />
            <path d="M985 34L974 96L992 150L984 214" /><path d="M974 96L950 118" /><path d="M1395 36L1408 84L1394 138L1406 186" /><path d="M1408 84L1430 102" />
          </g>
        </svg>
        <div className="wrap relative">{children}</div>
      </div>
    </section>
  );
}
