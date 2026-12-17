import React, { useEffect, useState } from 'react';
import { ErrorBox, Input, Loading, PageHead, Select } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { DEMO_SOIL, FIELD_CROPS, IRRIGATION, SOILS, cropName, currentSeason, irrigationClass, optionName, rupees } from '../lib/farm.js';
import { api } from '../services/api.js';

function Result({ r }) {
  const { lang, tr } = useLanguage();
  const q = tr('क्विंटल', 'quintals');
  const max = Math.max(...r.irrigation_scenarios.map((s) => s.yield_per_acre));
  const now = r.yield_per_acre_quintals;
  return (
    <div className="space-y-8">
      <div className="rounded-xl bg-leaf-800 p-6 text-white sm:p-8">
        <p className="text-leaf-100">{tr(`${cropName(r.crop, 'hi')}, प्रति एकड़ अनुमान`, `${r.crop}, estimate per acre`)}</p>
        <p className="num mt-1 font-display text-5xl font-bold">{now} <span className="text-2xl">{q}</span></p>
        <p className="num mt-1 text-leaf-100">{tr(`आम तौर पर ${r.yield_range.min_per_acre} से ${r.yield_range.max_per_acre} के बीच`, `Usually between ${r.yield_range.min_per_acre} and ${r.yield_range.max_per_acre}`)}</p>
        <dl className="num mt-6 grid gap-5 border-t border-white/20 pt-5 sm:grid-cols-2">
          <div><dt className="text-leaf-100">{tr(`${r.land_area_acres} एकड़ की कुल उपज`, `Total from ${r.land_area_acres} acres`)}</dt><dd className="text-2xl font-bold">{r.total_production_quintals} {q}</dd></div>
          <div><dt className="text-leaf-100">{tr('समर्थन मूल्य पर कुल कीमत', 'Value at the support price')}</dt><dd className="text-2xl font-bold">{rupees(r.market_projection.expected_revenue_inr)}</dd><dd className="text-sm text-leaf-100">{tr(`MSP ${r.market_projection.msp_season}: ${rupees(r.market_projection.mandi_rate_per_quintal)} प्रति क्विंटल, खर्च घटाए बिना`, `MSP ${r.market_projection.msp_season}: ${rupees(r.market_projection.mandi_rate_per_quintal)} per quintal, before costs`)}</dd></div>
        </dl>
      </div>
      <section>
        <h2>{tr('सिंचाई से कितना फर्क पड़ेगा', 'What irrigation would change')}</h2>
        <p className="text-ink-soft">{tr('क्विंटल प्रति एकड़, बाकी सब वैसा ही रखकर', 'Quintals per acre, with everything else the same')}</p>
        <ul className="mt-4 space-y-3">
          {r.irrigation_scenarios.map((s) => {
            const on = s.irrigation_type === r.irrigation_type;
            return (
              <li key={s.irrigation_type} className="grid items-center gap-x-4 sm:grid-cols-[11rem_1fr]">
                <span className={on ? 'font-bold' : ''}>{optionName(IRRIGATION, s.irrigation_type, lang)}{on && tr(' (आपका)', ' (yours)')}</span>
                <span className="flex items-center gap-3"><span className={`h-6 rounded-r ${on ? 'bg-leaf-700' : 'bg-leaf-300'}`} style={{ width: `${(s.yield_per_acre / max) * 82}%` }} title={`${s.yield_per_acre} ${q}`} /><b className="num">{s.yield_per_acre}</b></span>
              </li>
            );
          })}
        </ul>
      </section>
      <section><h2>{tr('पैदावार बढ़ाने के लिए', 'To improve the yield')}</h2><ul className="mt-2 list-disc space-y-2 pl-5">{(lang === 'hi' ? r.recommendations_hi : r.recommendations).map((x) => <li key={x}>{x}</li>)}</ul></section>
      <p className="text-sm text-ink-soft">{tr('यह मॉडल कृत्रिम (सिम्युलेटेड) आंकड़ों पर सीखा है। असली पैदावार मौसम, बीज और कीट पर भी निर्भर करती है।', 'The model learned from simulated data. Real yields also depend on weather, seed and pests.')}</p>
    </div>
  );
}

export default function YieldPage() {
  const { tr } = useLanguage();
  const { user, checking } = useAuth();
  const [f, setF] = useState({ crop: currentSeason() === 'Rabi' ? 'Wheat' : 'Soybean', soil_type: SOILS[0][0], irrigation_type: IRRIGATION[2][0], land_area_acres: 4.5, rainfall_mm: 850, ...DEMO_SOIL });
  const [own, setOwn] = useState(false);
  const [state, setState] = useState({ busy: true });
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));

  const run = async (data) => {
    setState((s) => ({ ...s, busy: true, error: null }));
    try { setState({ result: await api.predictYield(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : v]))) }); } catch (error) { setState({ error }); }
  };
  useEffect(() => {
    if (checking) return;
    (async () => {
      let data = f;
      if (user) {
        try {
          const [farm] = await api.getFarms();
          if (farm) {
            const card = await api.getSoil(farm.id);
            const soil = Object.fromEntries(Object.keys(DEMO_SOIL).filter((k) => card?.[k] != null).map((k) => [k, card[k]]));
            data = { ...data, land_area_acres: farm.total_land_area, irrigation_type: irrigationClass(farm.irrigation_type), ...(SOILS.some(([s]) => s === farm.soil_type) ? { soil_type: farm.soil_type } : {}), ...soil };
            setF(data);
            setOwn(true);
          }
        } catch { /* keep the sample values */ }
      }
      run(data);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, checking]);

  return (
    <div className="wrap">
      <PageHead title={tr('पैदावार का अनुमान', 'Yield estimate')}>{own ? tr('आपके खेत की जानकारी भरी हुई है।', 'Your own farm is filled in.') : tr('नमूना खेत की जानकारी भरी है। अपने हिसाब से बदलें।', 'A sample farm is filled in. Change it to match yours.')}</PageHead>
      <div className="grid gap-8 lg:grid-cols-[20rem_1fr]">
        <form className="panel h-fit space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); run(f); }}>
          <Select label={tr('फसल', 'Crop')} value={f.crop} onChange={set('crop')} options={FIELD_CROPS.map((c) => [c, cropName(c, 'hi'), c])} />
          <Input label={tr('रकबा (एकड़)', 'Area (acres)')} type="number" min="0.1" step="0.1" required value={f.land_area_acres} onChange={set('land_area_acres')} />
          <Select label={tr('मिट्टी', 'Soil')} value={f.soil_type} onChange={set('soil_type')} options={SOILS} />
          <Select label={tr('सिंचाई', 'Irrigation')} value={f.irrigation_type} onChange={set('irrigation_type')} options={IRRIGATION} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="N" type="number" min="0" step="any" required value={f.nitrogen} onChange={set('nitrogen')} />
            <Input label="P" type="number" min="0" step="any" required value={f.phosphorus} onChange={set('phosphorus')} />
            <Input label="K" type="number" min="0" step="any" required value={f.potassium} onChange={set('potassium')} />
            <Input label="pH" type="number" min="4" max="10" step="0.1" required value={f.soil_ph} onChange={set('soil_ph')} />
          </div>
          <p className="text-sm text-ink-soft">{tr('N, P, K किग्रा प्रति हेक्टेयर में', 'N, P and K in kg per hectare')}</p>
          <button type="submit" className="btn btn-primary w-full" disabled={state.busy}>{tr('अनुमान लगाएं', 'Estimate yield')}</button>
        </form>
        <div aria-live="polite">
          <ErrorBox error={state.error} onRetry={() => run(f)} />
          {state.result ? <div className={state.busy ? 'opacity-60' : ''}><Result r={state.result} /></div> : state.busy && <Loading />}
        </div>
      </div>
    </div>
  );
}
