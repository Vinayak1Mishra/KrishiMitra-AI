import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CircleCheck, Trash2 } from 'lucide-react';
import NutrientBars from '../components/NutrientBars.jsx';
import SignInPrompt from '../components/SignInPrompt.jsx';
import { ErrorBox, Input, Loading, Select } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { DEMO_SOIL, DISTRICTS, FIELD_CROPS, SEASONS, SOILS, STAGES, WATER_SOURCES, cropName, currentSeason, optionName } from '../lib/farm.js';
import { useLoad } from '../lib/useLoad.js';
import { api } from '../services/api.js';

function useSave(action, onDone) {
  const [state, setState] = useState({ busy: false, error: null, saved: false });
  const run = async (e) => {
    e?.preventDefault();
    setState({ busy: true, error: null, saved: false });
    try {
      await action();
      setState({ busy: false, error: null, saved: true });
      onDone?.();
    } catch (error) {
      setState({ busy: false, error, saved: false });
    }
  };
  return { ...state, run, touch: () => setState((s) => (s.saved || s.error ? { ...s, saved: false, error: null } : s)) };
}

function SaveRow({ save, label, done }) {
  return (
    <div className="space-y-3">
      <ErrorBox error={save.error} />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={save.busy}>{label}</button>
        {save.saved && <p role="status" className="flex items-center gap-2 font-semibold text-leaf-700"><CircleCheck className="h-5 w-5" aria-hidden="true" />{done}</p>}
      </div>
    </div>
  );
}

function FarmForm({ farm, onSaved }) {
  const { tr } = useLanguage();
  const [f, setF] = useState({
    name: farm?.name || '', location_village: farm?.location_village || '', location_district: farm?.location_district || 'Indore',
    total_land_area: farm?.total_land_area ?? '', soil_type: farm?.soil_type || SOILS[0][0], irrigation_type: farm?.irrigation_type || WATER_SOURCES[0][0],
  });
  const save = useSave(() => {
    const data = { ...f, total_land_area: Number(f.total_land_area), irrigation_available: f.irrigation_type !== 'Rainfed' };
    return farm ? api.updateFarm(farm.id, data) : api.createFarm(data);
  }, onSaved);
  const set = (k) => (v) => { save.touch(); setF((s) => ({ ...s, [k]: v })); };
  const withCurrent = (options, v) => (options.some(([o]) => o === v) ? options : [[v, v, v], ...options]);
  return (
    <form onSubmit={save.run} className="panel space-y-4 p-5 sm:p-6">
      <h2>{tr('खेत', 'Farm')}</h2>
      <Input label={tr('खेत का नाम', 'Farm name')} value={f.name} onChange={set('name')} required minLength={2} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={tr('गांव', 'Village')} value={f.location_village} onChange={set('location_village')} required />
        <Select label={tr('जिला', 'District')} value={f.location_district} onChange={set('location_district')} options={withCurrent(DISTRICTS, f.location_district)} />
        <Input label={tr('जमीन (एकड़)', 'Land (acres)')} value={f.total_land_area} onChange={set('total_land_area')} type="number" min="0.1" step="0.1" required />
        <Select label={tr('पानी का साधन', 'Water source')} value={f.irrigation_type} onChange={set('irrigation_type')} options={withCurrent(WATER_SOURCES, f.irrigation_type)} />
      </div>
      <Select label={tr('मिट्टी', 'Soil')} value={f.soil_type} onChange={set('soil_type')} options={withCurrent(SOILS, f.soil_type)} />
      <SaveRow save={save} label={tr('खेत सहेजें', 'Save farm')} done={tr('खेत सहेजा गया', 'Farm saved')} />
    </form>
  );
}

function SoilForm({ farm, soil, onSaved }) {
  const { tr } = useLanguage();
  const start = soil || {};
  const [f, setF] = useState({ nitrogen: start.nitrogen ?? '', phosphorus: start.phosphorus ?? '', potassium: start.potassium ?? '', soil_ph: start.soil_ph ?? '' });
  const save = useSave(() => api.saveSoil(farm.id, { soil_type: farm.soil_type || SOILS[0][0], ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v)])) }), onSaved);
  const set = (k) => (v) => { save.touch(); setF((s) => ({ ...s, [k]: v })); };
  const filled = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]));
  return (
    <form onSubmit={save.run} className="panel space-y-5 p-5 sm:p-6">
      <div><h2>{tr('मिट्टी की जांच', 'Soil test')}</h2><p className="text-ink-soft">{tr('सॉइल हेल्थ कार्ड से "उपलब्ध" मान, किग्रा प्रति हेक्टेयर में।', 'The "available" values on your Soil Health Card, in kg per hectare.')}</p></div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Input label={tr('नाइट्रोजन (N)', 'Nitrogen (N)')} value={f.nitrogen} onChange={set('nitrogen')} type="number" min="0" max="1000" step="any" required placeholder={DEMO_SOIL.nitrogen} />
        <Input label={tr('फास्फोरस (P)', 'Phosphorus (P)')} value={f.phosphorus} onChange={set('phosphorus')} type="number" min="0" max="200" step="any" required placeholder={DEMO_SOIL.phosphorus} />
        <Input label={tr('पोटाश (K)', 'Potassium (K)')} value={f.potassium} onChange={set('potassium')} type="number" min="0" max="1500" step="any" required placeholder={DEMO_SOIL.potassium} />
        <Input label={tr('pH मान', 'Soil pH')} value={f.soil_ph} onChange={set('soil_ph')} type="number" min="4" max="10" step="0.1" required placeholder={DEMO_SOIL.soil_ph} />
      </div>
      {Object.keys(filled).length > 0 && <NutrientBars soil={filled} />}
      <SaveRow save={save} label={tr('मिट्टी जांच सहेजें', 'Save soil test')} done={tr('मिट्टी जांच सहेजी गई', 'Soil test saved')} />
    </form>
  );
}

function Crops({ farm, crops, onChanged }) {
  const { lang, tr } = useLanguage();
  const [f, setF] = useState({ crop_name: currentSeason() === 'Rabi' ? 'Wheat' : 'Soybean', variety: '', season: currentSeason(), area_allocated_acres: '', growth_stage: 'sowing_planned' });
  const [error, setError] = useState(null);
  const save = useSave(() => api.addCrop(farm.id, { ...f, variety: f.variety.trim() || null, area_allocated_acres: Number(f.area_allocated_acres) }), () => { setF((s) => ({ ...s, variety: '', area_allocated_acres: '' })); onChanged(); });
  const set = (k) => (v) => { save.touch(); setF((s) => ({ ...s, [k]: v })); };
  const remove = async (c) => {
    if (!window.confirm(tr(`${cropName(c.crop_name, 'hi')} को सूची से हटाएं?`, `Remove ${cropName(c.crop_name, 'en')} from the list?`))) return;
    setError(null);
    try { await api.deleteCrop(c.id); onChanged(); } catch (e) { setError(e); }
  };
  return (
    <section id="crops" className="panel scroll-mt-24 p-5 sm:p-6">
      <h2>{tr('फसलें', 'Crops')}</h2>
      <ErrorBox error={error} />
      <ul className="mt-2">
        {crops.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-4 border-b border-line py-2">
            <div><p className="font-semibold">{cropName(c.crop_name, lang)}</p><p className="text-sm text-ink-soft">{[c.variety, `${c.area_allocated_acres} ${tr('एकड़', 'acres')}`, optionName(STAGES, c.growth_stage, lang)].filter(Boolean).join(', ')}</p></div>
            <button type="button" className="icon-btn text-alert-600 hover:bg-alert-100" onClick={() => remove(c)} aria-label={tr(`${cropName(c.crop_name, 'hi')} हटाएं`, `Remove ${cropName(c.crop_name, 'en')}`)}><Trash2 className="h-5 w-5" aria-hidden="true" /></button>
          </li>
        ))}
      </ul>
      <form onSubmit={save.run} className="mt-5 space-y-4">
        <h3>{tr('नई फसल', 'New crop')}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label={tr('फसल', 'Crop')} value={f.crop_name} onChange={set('crop_name')} options={FIELD_CROPS.map((c) => [c, cropName(c, 'hi'), c])} />
          <Input label={tr('किस्म (हो तो)', 'Variety (optional)')} value={f.variety} onChange={set('variety')} placeholder="GW 322" />
          <Select label={tr('सीजन', 'Season')} value={f.season} onChange={set('season')} options={SEASONS} />
          <Input label={tr('रकबा (एकड़)', 'Area (acres)')} value={f.area_allocated_acres} onChange={set('area_allocated_acres')} type="number" min="0.1" step="0.1" required />
        </div>
        <Select label={tr('अवस्था', 'Stage')} value={f.growth_stage} onChange={set('growth_stage')} options={STAGES} />
        <SaveRow save={save} label={tr('फसल जोड़ें', 'Add crop')} done={tr('फसल जोड़ी गई', 'Crop added')} />
      </form>
    </section>
  );
}

export default function FarmDetailsPage() {
  const { tr } = useLanguage();
  const { user, checking } = useAuth();
  const { hash } = useLocation();
  const q = useLoad(async () => {
    if (!user) return null;
    const farm = (await api.getFarms())[0] || null;
    if (!farm) return { farm, soil: null, crops: [] };
    const [soil, crops] = await Promise.all([api.getSoil(farm.id), api.getCrops(farm.id)]);
    return { farm, soil, crops };
  }, [user?.id]);
  const ready = !!q.data;
  useEffect(() => { if (ready && hash) document.querySelector(hash)?.scrollIntoView(); }, [ready, hash]);

  if (checking) return <Loading page />;
  if (!user) return <SignInPrompt />;
  if (q.error) return <div className="wrap py-12"><ErrorBox error={q.error} onRetry={q.reload} /></div>;
  if (!q.data) return <Loading page />;
  const { farm, soil, crops } = q.data;
  return (
    <div className="wrap max-w-4xl pt-6">
      <Link to="/farm" className="btn btn-quiet -ml-3"><ArrowLeft className="h-5 w-5" aria-hidden="true" />{tr('मेरा खेत', 'My farm')}</Link>
      <h1 className="mb-6 mt-2">{tr('खेत की जानकारी', 'Farm details')}</h1>
      <div className="space-y-6">
        <FarmForm farm={farm} onSaved={q.reload} />
        {farm && <SoilForm farm={farm} soil={soil} onSaved={q.reload} />}
        {farm && <Crops farm={farm} crops={crops} onChanged={q.reload} />}
      </div>
    </div>
  );
}
