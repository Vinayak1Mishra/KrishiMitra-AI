import React, { useState } from 'react';
import PhotoPicker from '../components/PhotoPicker.jsx';
import { ErrorBox, Loading, PageHead, Select, ShareBar } from '../components/ui.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { rupees } from '../lib/farm.js';
import { drawSampleTray, shrinkPhoto } from '../lib/photo.js';
import { api } from '../services/api.js';

const CROPS = [['tomato', 'टमाटर', 'Tomato'], ['apple', 'सेब', 'Apple'], ['orange', 'संतरा', 'Orange'], ['banana', 'केला', 'Banana'], ['carrot', 'गाजर', 'Carrot']];

function Result({ r }) {
  const { lang, tr } = useLanguage();
  const m = r.maturity_breakdown;
  const figures = [
    [tr('अनुमानित वजन', 'Estimated weight'), `${r.estimated_weight_kg} ${tr('किलो', 'kg')}`],
    [tr('तुड़ाई योग्य', 'Ready to pick'), `${r.harvest_readiness_pct}%`],
    [tr('अनुमानित कीमत', 'Estimated value'), rupees(r.estimated_market_value_inr)],
  ];
  return (
    <div className="panel overflow-hidden">
      <img src={r.annotated_image_url} alt={tr(`${r.total_count} पहचाने गए, नंबर के साथ`, `${r.total_count} found, each numbered`)} className="max-h-[26rem] w-full bg-soil-900 object-contain" />
      <div className="p-5 sm:p-7">
        <p className="flex items-baseline gap-3"><span className="num font-display text-6xl font-bold leading-none">{r.total_count}</span><span className="text-xl font-semibold">{lang === 'hi' ? r.crop_name_hi : r.crop_name_en}</span></p>
        <p className="mt-3 text-lg">{tr(r.advisory_hi, r.advisory_en)}</p>
        {r.total_count > 0 && (
          <>
            <div className="mt-6"><h3 className="mb-2">{tr('पकाव', 'Ripeness')}</h3>
              <ShareBar format={(v) => v} parts={[{ label: tr('पका', 'Ripe'), value: m.ripe, colour: '#C0392B' }, { label: tr('पक रहा', 'Turning'), value: m.turning, colour: '#D99A00' }, { label: tr('कच्चा', 'Unripe'), value: m.unripe, colour: '#2E8B57' }]} /></div>
            <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5">{figures.map(([k, v]) => <div key={k}><dt className="text-sm text-ink-soft">{k}</dt><dd className="num text-xl font-bold">{v}</dd></div>)}</dl>
            <p className="mt-4 text-sm text-ink-soft">{tr(`वजन औसत आकार से और कीमत ${rupees(r.mandi_rate_per_kg)} प्रति किलो के नमूना भाव से निकाली गई है।`, `Weight uses an average size per piece. Value uses a sample rate of ${rupees(r.mandi_rate_per_kg)} per kg.`)}</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function CounterPage() {
  const { tr } = useLanguage();
  const [crop, setCrop] = useState('tomato');
  const [file, setFile] = useState(null);
  const [state, setState] = useState({});
  const count = async (photo = file, forCrop = crop) => {
    setState({ busy: true });
    try { setState({ result: (await api.countProduce(await shrinkPhoto(photo), forCrop)).data }); } catch (error) { setState({ error }); }
  };
  const sample = async () => { const f = await drawSampleTray(); setCrop('tomato'); setFile(f); count(f, 'tomato'); };
  return (
    <div className="wrap">
      <PageHead title={tr('उपज की गिनती', 'Produce count')}>{tr('पेड़ या टोकरी की फोटो दें। हर फल गिना जाता है और बताया जाता है कि कितने पके हैं।', 'Give it a photo of a plant or a crate. It counts each piece and tells you how many are ripe.')}</PageHead>
      <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-5">
          <Select label={tr('क्या गिनना है?', 'What should it count?')} value={crop} onChange={(v) => { setCrop(v); setState({}); }} options={CROPS} />
          <PhotoPicker file={file} onPick={(f) => { setFile(f); setState({}); }} prompt={tr('फल साफ दिखें, एक-दूसरे पर कम चढ़े हों', 'Fruit clearly visible, with little overlap')} />
          <button type="button" className="btn btn-primary w-full" disabled={!file || state.busy} onClick={() => count()}>{state.busy ? tr('गिनती हो रही है…', 'Counting…') : tr('गिनती करें', 'Count produce')}</button>
          <button type="button" className="btn btn-outline w-full" disabled={state.busy} onClick={sample}>{tr('बनाया हुआ नमूना आज़माएं', 'Try a drawn sample')}</button>
        </div>
        <div aria-live="polite">
          {state.busy && <Loading text={tr('गिनती हो रही है…', 'Counting…')} />}
          <ErrorBox error={state.error} onRetry={() => count()} />
          {state.result && <Result r={state.result} />}
          {!state.busy && !state.error && !state.result && (
            <div className="rounded-xl bg-leaf-50 p-6 sm:p-8"><h2>{tr('गिनती सही आए, इसके लिए', 'For an accurate count')}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5"><li>{tr('एक फोटो में 30 से कम फल रखें।', 'Keep it under about 30 pieces per photo.')}</li><li>{tr('फलों को फैलाकर, ऊपर से फोटो लें।', 'Spread them out and shoot from above.')}</li><li>{tr('हरे कच्चे फल और पत्तों में छिपे फल छूट सकते हैं।', 'Green unripe fruit, or fruit behind leaves, can be missed.')}</li></ul></div>
          )}
        </div>
      </div>
    </div>
  );
}
