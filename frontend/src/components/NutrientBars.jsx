import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { NUTRIENTS, rate } from '../lib/farm.js';

// Each band (low, medium, high) takes a third of the bar, so phosphorus at 22 is as readable as potassium at 310.
function position(key, value) {
  const limits = NUTRIENTS[key].limits;
  const v = Math.min(Math.max(value, limits[0]), limits[3]);
  const band = v < limits[1] ? 0 : v < limits[2] ? 1 : 2;
  return ((band + (v - limits[band]) / (limits[band + 1] - limits[band])) / 3) * 100;
}

/** Soil test values against the Soil Health Card rating bands. `dark` is for use on the soil scene. */
export default function NutrientBars({ soil, dark = false }) {
  const { lang, tr } = useLanguage();
  const keys = Object.keys(NUTRIENTS).filter((k) => soil?.[k] != null);
  return (
    <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
      {keys.map((key) => {
        const n = NUTRIENTS[key];
        const r = rate(key, soil[key]);
        const good = r.i === 1 || (r.i === 2 && key !== 'soil_ph');
        return (
          <div key={key}>
            <dt className={`font-semibold ${dark ? 'text-soil-300' : 'text-ink-soft'}`}>{tr(n.hi, n.en)}{key !== 'soil_ph' && ` (${n.symbol})`}</dt>
            <dd>
              <p className="flex items-baseline gap-2">
                <span className="num font-display text-3xl font-bold">{soil[key]}</span>
                {key !== 'soil_ph' && <span className={dark ? 'text-soil-300' : 'text-ink-soft'}>{tr('किग्रा/हे.', 'kg/ha')}</span>}
                <span className={`ml-auto font-semibold ${good ? (dark ? 'text-leaf-300' : 'text-leaf-700') : dark ? 'text-sarson-300' : 'text-sarson-700'}`}>{r[lang]}</span>
              </p>
              <div className="relative mt-2 flex gap-[2px]" aria-hidden="true" title={`${tr(n.hi, n.en)}: ${soil[key]} (${r[lang]})`}>
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`h-2 flex-1 first:rounded-l-full last:rounded-r-full ${i === r.i ? (good ? 'bg-leaf-500' : 'bg-sarson-400') : dark ? 'bg-soil-600' : 'bg-line'}`} />
                ))}
                <span className={`absolute -top-1 h-4 w-1.5 -translate-x-1/2 rounded-full ring-2 ${dark ? 'bg-white ring-soil-900' : 'bg-ink ring-white'}`} style={{ left: `${position(key, soil[key])}%` }} />
              </div>
              <div className={`num relative mt-1 h-5 text-sm ${dark ? 'text-soil-300' : 'text-ink-soft'}`} aria-hidden="true">
                <span className="absolute left-1/3 -translate-x-1/2">{n.limits[1]}</span>
                <span className="absolute left-2/3 -translate-x-1/2">{n.limits[2]}</span>
              </div>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
