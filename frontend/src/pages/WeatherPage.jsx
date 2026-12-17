import React, { useEffect, useState } from 'react';
import { Droplets, SprayCan } from 'lucide-react';
import WeatherIcon from '../components/WeatherIcon.jsx';
import { ErrorBox, Loading, PageHead, Select } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { DISTRICTS, shortDate } from '../lib/farm.js';
import { useLoad } from '../lib/useLoad.js';
import { api } from '../services/api.js';

function Week({ days }) {
  const { lang, tr } = useLanguage();
  const lo = Math.min(...days.map((d) => d.temp_min)), hi = Math.max(...days.map((d) => d.temp_max));
  const span = hi - lo || 1;
  return (
    <ul className="mt-4 border-t border-line">
      {days.map((d, i) => (
        <li key={d.date} className="num grid grid-cols-[5.5rem_1.75rem_1fr_4.25rem] items-center gap-3 border-b border-line py-3 sm:grid-cols-[7rem_11rem_1fr_11rem]">
          <span className="font-semibold">{i === 0 ? tr('आज', 'Today') : shortDate(d.date, lang, { weekday: 'short', day: 'numeric' })}</span>
          <span className="flex items-center gap-2"><WeatherIcon name={d.icon} className="h-6 w-6 shrink-0 text-sky-700" /><span className="hidden truncate sm:inline">{tr(d.condition_hi, d.condition)}</span></span>
          <span className="flex items-center gap-2">
            <span className="w-9 text-right text-ink-soft">{d.temp_min}°</span>
            <span className="relative h-2.5 flex-1 rounded-full bg-line" aria-hidden="true"><span className="absolute inset-y-0 rounded-full bg-sarson-400" style={{ left: `${((d.temp_min - lo) / span) * 100}%`, right: `${((hi - d.temp_max) / span) * 100}%` }} /></span>
            <span className="w-9 font-semibold">{d.temp_max}°</span>
          </span>
          <span className="flex items-center justify-end gap-2" title={tr(`बारिश की संभावना ${d.rain_probability}%`, `${d.rain_probability}% chance of rain`)}>
            <span className="hidden h-2.5 w-20 overflow-hidden rounded-full bg-sky-100 sm:block" aria-hidden="true"><span className="block h-full rounded-full bg-sky-700" style={{ width: `${d.rain_probability}%` }} /></span>
            <Droplets className="h-4 w-4 text-sky-700 sm:hidden" aria-hidden="true" /><span className="w-10 text-right">{d.rain_probability}%</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function WeatherPage() {
  const { tr } = useLanguage();
  const { user, checking } = useAuth();
  const [district, setDistrict] = useState('Indore');
  useEffect(() => { if (user && DISTRICTS.some(([d]) => d === user.district)) setDistrict(user.district); }, [user?.district]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = useLoad(async () => (checking ? null : api.getWeather(district)), [district, checking]);
  const w = q.data;
  const spray = w?.spray_advisory, water = w?.irrigation_advisory;
  return (
    <div className="wrap">
      <PageHead title={tr('मौसम और खेत का काम', 'Weather and field work')} action={<div className="w-48"><Select label={tr('जिला', 'District')} value={district} onChange={setDistrict} options={DISTRICTS} /></div>} />
      <ErrorBox error={q.error} onRetry={q.reload} />
      {!w && q.loading && <Loading />}
      {w && (
        <div className={q.loading ? 'opacity-60' : ''}>
          {w.is_sample && <p className="mb-4 rounded-lg bg-sarson-100 px-4 py-3">{tr('लाइव मौसम अभी नहीं मिल रहा। नीचे नमूना पूर्वानुमान है, इससे काम तय न करें।', 'Live weather is not available right now. This is a sample forecast, so do not plan work from it.')}</p>}
          <div className="grid overflow-hidden rounded-xl md:grid-cols-[1fr_1.25fr]">
            <div className="flex items-center gap-5 bg-sky-200 p-6 sm:p-8">
              <WeatherIcon name={w.current.icon} className="h-16 w-16 text-sky-700" />
              <div><p className="num font-display text-6xl font-bold leading-none">{w.current.temperature}°C</p><p className="mt-2 text-lg">{tr(w.current.condition_hi, w.current.condition)}</p><p className="num">{tr(`नमी ${w.current.humidity}%, हवा ${w.current.wind_speed_kmh} किमी/घंटा`, `Humidity ${w.current.humidity}%, wind ${w.current.wind_speed_kmh} km/h`)}</p></div>
            </div>
            <div className="space-y-5 bg-soil-800 p-6 text-white sm:p-8">
              <div className="flex gap-3"><SprayCan className={`mt-1 h-6 w-6 shrink-0 ${spray.is_favorable ? 'text-leaf-300' : 'text-sarson-300'}`} aria-hidden="true" /><div><h2>{spray.is_favorable ? tr('आज छिड़काव कर सकते हैं', 'You can spray today') : tr('आज छिड़काव रोकें', 'Hold off spraying today')}</h2><p className="text-soil-300">{tr(spray.advice_hi, spray.advice_en)}</p></div></div>
              <div className="flex gap-3"><Droplets className={`mt-1 h-6 w-6 shrink-0 ${water.status === 'NORMAL' ? 'text-leaf-300' : 'text-sarson-300'}`} aria-hidden="true" /><div><h2>{tr('सिंचाई', 'Irrigation')}</h2><p className="text-soil-300">{tr(water.advice_hi, water.advice_en)}</p></div></div>
            </div>
          </div>
          <section className="mt-12">
            <div className="flex flex-wrap items-end justify-between gap-2"><h2>{tr('अगले 7 दिन', 'Next 7 days')}</h2><p className="text-ink-soft">{tr('न्यूनतम और अधिकतम तापमान, बारिश की संभावना', 'Low and high temperature, chance of rain')}</p></div>
            <Week days={w.daily_forecast} />
            {!w.is_sample && <p className="mt-3 text-sm text-ink-soft">{tr('मौसम:', 'Weather data:')} <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline underline-offset-4">Open-Meteo</a></p>}
          </section>
        </div>
      )}
    </div>
  );
}
