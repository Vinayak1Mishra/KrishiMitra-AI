import React, { useEffect, useRef, useState } from 'react';
import { CircleCheck, Plus } from 'lucide-react';
import NutrientBars from '../components/NutrientBars.jsx';
import { ErrorBox, Input, Loading, PageHead, Select } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { DEMO_SOIL, SEASONS, cropName, currentSeason } from '../lib/farm.js';
import { api } from '../services/api.js';

const FIELDS = [
  ['nitrogen', 'नाइट्रोजन (N)', 'Nitrogen (N)', 100, 600, 5],
  ['phosphorus', 'फास्फोरस (P)', 'Phosphorus (P)', 2, 60, 1],
  ['potassium', 'पोटाश (K)', 'Potassium (K)', 80, 500, 5],
  ['soil_ph', 'pH मान', 'Soil pH', 5, 9, 0.1],
];

function AddCrop({ crop, season, farm }) {
  const { tr } = useLanguage();
  const { openAuth } = useAuth();
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState('1');
  const [state, setState] = useState({});
  if (state.done) return <p role="status" className="flex items-center gap-2 font-semibold text-leaf-700"><CircleCheck className="h-5 w-5" aria-hidden="true" />{tr('खेत में जोड़ी गई', 'Added to your farm')}</p>;
  if (!open) return <button type="button" className="btn btn-outline" onClick={() => (farm ? setOpen(true) : openAuth('login'))}><Plus className="h-5 w-5" aria-hidden="true" />{tr('मेरे खेत में जोड़ें', 'Add to my farm')}</button>;
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => {
      e.preventDefault();
      setState({ busy: true });
      try {
        await api.addCrop(farm.id, { crop_name: crop.crop_name_en, variety: crop.varieties[0], season, area_allocated_acres: Number(area), growth_stage: 'sowing_planned' });
        setState({ done: true });
      } catch (error) { setState({ error }); }
    }}>
      <div className="w-36"><Input label={tr('कितने एकड़ में?', 'How many acres?')} type="number" min="0.1" step="0.1" required value={area} onChange={setArea} /></div>
      <button type="submit" className="btn btn-primary" disabled={state.busy}>{tr('जोड़ें', 'Add')}</button>
      <ErrorBox error={state.error} />
    </form>
  );
}

function Crop({ crop, first, season, farm }) {
  const { lang, tr } = useLanguage();
  const t = (k) => (lang === 'hi' ? crop[k] : crop[`${k}_en`]);
  const facts = [[tr('बुवाई', 'Sowing'), t('sowing_window')], [tr('बीज', 'Seed'), t('seed_rate')], [tr('सिंचाई', 'Irrigation'), t('irrigation')], [tr('मिट्टी', 'Soil'), t('soil_suitability')], [tr('बाज़ार', 'Market'), t('market_outlook')]];
  return (
    <li className={first ? 'panel border-leaf-700 p-5 sm:p-6' : 'border-b border-line px-1 py-6 sm:px-6'}>
      <div className="flex items-start justify-between gap-4">
        <div><h2 className={first ? 'text-3xl' : ''}>{lang === 'hi' ? crop.crop_name_hi : crop.crop_name_en}</h2><p className="text-ink-soft">{tr('किस्में:', 'Varieties:')} {(lang === 'hi' ? crop.varieties : crop.varieties.map((v) => v.replace(/ \([\u0900-\u097F]+\)/, ''))).join(', ')}</p></div>
        <div className="shrink-0 text-right"><p className="num font-display text-3xl font-bold leading-none text-leaf-700">{crop.suitability_score}%</p><p className="text-sm text-ink-soft">{tr('मेल', 'match')}</p></div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" aria-hidden="true"><div className="h-full rounded-full bg-leaf-500" style={{ width: `${Math.max(1, crop.suitability_score)}%` }} /></div>
      {first ? (
        <dl className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">{facts.map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="text-ink-soft">{v}</dd></div>)}</dl>
      ) : (
        <details className="mt-3"><summary className="cursor-pointer py-1 font-semibold text-leaf-700">{tr('बुवाई, बीज और सिंचाई', 'Sowing, seed and irrigation')}</summary>
          <dl className="mt-2 grid gap-x-8 gap-y-3 sm:grid-cols-2">{facts.map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="text-ink-soft">{v}</dd></div>)}</dl></details>
      )}
      <div className="mt-5"><AddCrop crop={crop} season={season} farm={farm} /></div>
    </li>
  );
}

export default function AdvisorPage() {
  const { tr } = useLanguage();
  const { user, checking } = useAuth();
  const [soil, setSoil] = useState(DEMO_SOIL);
  const [season, setSeason] = useState(currentSeason());
  const [farm, setFarm] = useState(null);
  const [own, setOwn] = useState(false);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState({ loading: true });
  const turn = useRef(0);

  // Start from the farmer's own soil card when there is one
  useEffect(() => {
    if (checking) return;
    if (!user) { setFarm(null); setOwn(false); setReady(true); return; }
    api.getFarms().then(async ([f]) => {
      setFarm(f || null);
      const card = f && await api.getSoil(f.id);
      if (card) {
        setSoil(Object.fromEntries(Object.keys(DEMO_SOIL).map((k) => [k, card[k] ?? DEMO_SOIL[k]])));
        setOwn(true);
      }
    }).catch(() => {}).finally(() => setReady(true));
  }, [user?.id, checking]);

  const load = () => {
    const mine = (turn.current += 1);
    setState((s) => ({ ...s, loading: true, error: null }));
    api.recommendCrops({ nitrogen: soil.nitrogen, phosphorus: soil.phosphorus, potassium: soil.potassium, ph: soil.soil_ph, season, units: 'soil_card' })
      .then((r) => mine === turn.current && setState({ crops: r.recommendations }))
      .catch((error) => mine === turn.current && setState({ error }));
  };
  useEffect(() => {
    if (!ready) return undefined;
    const t = setTimeout(load, 250); // wait until the slider stops
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, soil, season]);

  return (
    <div className="wrap">
      <PageHead title={tr('इस सीजन क्या बोएं', 'What to sow this season')}>{own ? tr('आपकी मिट्टी जांच के मान भरे हुए हैं। बदलकर भी देख सकते हैं।', 'Your own soil test is filled in. Change any value to compare.') : tr('नमूना मिट्टी जांच भरी है। अपने सॉइल हेल्थ कार्ड के मान लगाएं।', 'A sample soil test is filled in. Set the values from your Soil Health Card.')}</PageHead>
      <div className="grid gap-8 lg:grid-cols-[20rem_1fr]">
        <form className="panel h-fit space-y-5 p-5 lg:sticky lg:top-20" onSubmit={(e) => e.preventDefault()}>
          <Select label={tr('सीजन', 'Season')} value={season} onChange={setSeason} options={SEASONS} />
          {FIELDS.map(([key, hi, en, min, max, step]) => (
            <label key={key} className="block">
              <span className="flex justify-between font-semibold">{tr(hi, en)}<output className="num">{soil[key]}{key !== 'soil_ph' && <span className="font-normal text-ink-soft"> {tr('किग्रा/हे.', 'kg/ha')}</span>}</output></span>
              <input type="range" min={min} max={max} step={step} value={soil[key]} onChange={(e) => setSoil((s) => ({ ...s, [key]: Number(e.target.value) }))} />
            </label>
          ))}
        </form>
        <div>
          <ErrorBox error={state.error} onRetry={load} />
          {!state.crops && state.loading && <Loading />}
          {state.crops && <ol className={`transition-opacity ${state.loading ? 'opacity-60' : ''}`}>{state.crops.map((c, i) => <Crop key={`${season}-${c.crop_id}`} crop={c} first={i === 0} season={season} farm={farm} />)}</ol>}
          <div className="mt-8"><NutrientBars soil={soil} /></div>
          <p className="mt-6 text-sm text-ink-soft">{tr('मेल का मतलब: इस सीजन की फसलों में मॉडल का झुकाव कितना है। मॉडल कृत्रिम (सिम्युलेटेड) आंकड़ों पर सीखा है, इसलिए बड़े फैसले से पहले अपने KVK से पूछें।', 'Match is how strongly the model leans to a crop among those sown this season. It learned from simulated data, so ask your KVK before a big decision.')}</p>
        </div>
      </div>
    </div>
  );
}
