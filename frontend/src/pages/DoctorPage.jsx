import React, { useState } from 'react';
import { FileDown } from 'lucide-react';
import PhotoPicker from '../components/PhotoPicker.jsx';
import { ErrorBox, Loading, PageHead, Select, ShareBar } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { LEAF_CROPS, cropName } from '../lib/farm.js';
import { drawSampleLeaf, shrinkPhoto } from '../lib/photo.js';
import { api } from '../services/api.js';

const SAMPLES = [
  ['Soybean', 'yellow', 'सोयाबीन, पीले धब्बे', 'Soybean, yellow patches'],
  ['Wheat', 'brown', 'गेहूं, भूरे धब्बे', 'Wheat, brown spots'],
  ['Tomato', 'healthy', 'टमाटर, हरी पत्ती', 'Tomato, green leaf'],
];
const TABS = [['organic_treatment', 'जैविक इलाज', 'Organic'], ['chemical_treatment', 'रासायनिक इलाज', 'Chemical'], ['prevention', 'बचाव', 'Prevention']];
const STATUS = {
  Healthy: ['स्वस्थ', 'Healthy', 'bg-leaf-100 text-leaf-800'],
  Unhealthy: ['रोग के लक्षण', 'Signs of disease', 'bg-alert-100 text-alert-600'],
  Uncertain: ['पक्की पहचान नहीं', 'Not certain', 'bg-sarson-100 text-sarson-700'],
};
const METHOD = {
  colour: ['यह नतीजा पत्ती का रंग नापकर निकला है। यह शुरुआती जांच है, प्रयोगशाला की रिपोर्ट नहीं।', 'This comes from measuring leaf colour. It is a first screening, not a lab report.'],
  vision: ['यह नतीजा AI विज़न मॉडल ने फोटो देखकर दिया है। इलाज से पहले KVK से पुष्टि करें।', 'An AI vision model read this photo. Confirm with your KVK before treating.'],
  cnn: ['यह नतीजा प्रशिक्षित इमेज मॉडल का है। इलाज से पहले KVK से पुष्टि करें।', 'This comes from a trained image model. Confirm with your KVK before treating.'],
};

function Result({ r }) {
  const { lang, tr } = useLanguage();
  const { user } = useAuth();
  const [tab, setTab] = useState(TABS[0][0]);
  const [pdf, setPdf] = useState({});
  const t = (k) => (lang === 'hi' ? r[k] : r[`${k}_en`]) || r[k];
  const [sHi, sEn, sClass] = STATUS[r.health_status];
  const leaf = r.leaf_analysis;

  const download = async () => {
    setPdf({ busy: true });
    try {
      const url = URL.createObjectURL(await api.leafReport(r, lang));
      const a = Object.assign(document.createElement('a'), { href: url, download: 'KrishiMitra-report.pdf' });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setPdf({});
    } catch (error) { setPdf({ error }); }
  };

  return (
    <div className="panel p-5 sm:p-7">
      <p className={`w-fit rounded-md px-3 py-1 font-semibold ${sClass}`}>{tr(sHi, sEn)}</p>
      <h2 className="mt-3 text-3xl">{tr(r.disease_name_hi, r.disease_name_en)}</h2>
      {r.confidence != null && <p className="num mt-1 text-ink-soft">{tr('मॉडल का भरोसा', 'Model confidence')}: {Math.round(r.confidence * 100)}%</p>}
      <p className="mt-3 text-lg">{t('symptoms')}</p>
      {leaf && (
        <div className="mt-6">
          <h3 className="mb-2">{tr('पत्ती का कितना हिस्सा किस रंग का है', 'How much of the leaf is each colour')}</h3>
          <ShareBar parts={[{ label: tr('हरा', 'Green'), value: leaf.green, colour: '#2E8B57' }, { label: tr('पीला', 'Yellow'), value: leaf.yellow, colour: '#D99A00' }, { label: tr('भूरा या सूखा', 'Brown or dead'), value: leaf.brown, colour: '#95501B' }]} />
        </div>
      )}
      <p className="mt-4 rounded-lg bg-sarson-100 px-4 py-3">{tr(...(METHOD[r.method] || METHOD.colour))}</p>
      <div className="tabs mt-6" role="tablist">
        {TABS.map(([k, hi, en]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'tab-on' : ''}`} onClick={() => setTab(k)}>{tr(hi, en)}</button>)}
      </div>
      <ul role="tabpanel" className="min-h-[6rem] list-disc space-y-2 py-4 pl-5">{t(tab).map((x) => <li key={x}>{x}</li>)}</ul>
      {tab === 'chemical_treatment' && r.health_status !== 'Healthy' && <p className="mb-4 font-medium text-alert-600">{tr('दवा के डिब्बे का लेबल पढ़ें। दस्ताने और मास्क पहनकर छिड़काव करें।', 'Read the product label. Wear gloves and a mask while spraying.')}</p>}
      <ErrorBox error={pdf.error} />
      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <button type="button" className="btn btn-primary" onClick={download} disabled={pdf.busy}><FileDown className="h-5 w-5" aria-hidden="true" />{pdf.busy ? tr('बन रही है…', 'Preparing…') : tr('PDF रिपोर्ट डाउनलोड करें', 'Download PDF report')}</button>
        {user && <p className="text-ink-soft">{tr('जांच आपके खेत के रिकॉर्ड में सहेजी गई।', 'Saved to your farm record.')}</p>}
      </div>
    </div>
  );
}

export default function DoctorPage() {
  const { tr } = useLanguage();
  const [file, setFile] = useState(null);
  const [crop, setCrop] = useState('Soybean');
  const [state, setState] = useState({});

  const check = async (photo = file, forCrop = crop) => {
    setState({ busy: true });
    try {
      const r = await api.analyzeLeaf(await shrinkPhoto(photo), forCrop);
      setState(r.status === 'REJECTED' ? { rejected: r } : { result: r });
    } catch (error) { setState({ error }); }
  };
  const sample = async (name, kind) => {
    const f = await drawSampleLeaf(kind);
    setCrop(name);
    setFile(f);
    check(f, name);
  };

  return (
    <div className="wrap">
      <PageHead title={tr('पत्ती की जांच', 'Leaf check')}>{tr('एक पत्ती की साफ फोटो लें। रंग और धब्बों से रोग के लक्षण पहचाने जाते हैं और इलाज बताया जाता है।', 'Take a clear photo of one leaf. Colour and spots point to likely disease, with what to do next.')}</PageHead>
      <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-5">
          <Select label={tr('यह किस फसल की पत्ती है?', 'Which crop is this leaf from?')} value={crop} onChange={(v) => { setCrop(v); setState({}); }} options={LEAF_CROPS.map((c) => [c, cropName(c, 'hi'), c])} />
          <PhotoPicker file={file} onPick={(f) => { setFile(f); setState({}); }} prompt={tr('पत्ती पास से, दिन की रोशनी में', 'Close up, in daylight')} />
          <button type="button" className="btn btn-primary w-full" disabled={!file || state.busy} onClick={() => check()}>{state.busy ? tr('जांच हो रही है…', 'Checking…') : tr('पत्ती जांचें', 'Check this leaf')}</button>
          <div>
            <p className="font-semibold">{tr('फोटो नहीं है? बनाया हुआ नमूना आज़माएं', 'No photo? Try a drawn sample')}</p>
            <div className="mt-2 flex flex-wrap gap-2">{SAMPLES.map(([c, kind, hi, en]) => <button key={c} type="button" disabled={state.busy} className="btn btn-outline px-3" onClick={() => sample(c, kind)}>{tr(hi, en)}</button>)}</div>
          </div>
        </div>
        <div aria-live="polite">
          {state.busy && <Loading text={tr('पत्ती जांची जा रही है…', 'Checking the leaf…')} />}
          <ErrorBox error={state.error} onRetry={() => check()} />
          {state.rejected && <ErrorBox error={tr(state.rejected.message_hi, state.rejected.message)} />}
          {state.result && <Result key={state.result.id} r={state.result} />}
          {!state.busy && !state.error && !state.rejected && !state.result && (
            <div className="rounded-xl bg-leaf-50 p-6 sm:p-8">
              <h2>{tr('अच्छी फोटो कैसे लें', 'How to take a good photo')}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>{tr('एक ही पत्ती पूरी फोटो में आए।', 'Fill the photo with a single leaf.')}</li>
                <li>{tr('दिन की रोशनी में लें, फ्लैश बंद रखें।', 'Use daylight and keep the flash off.')}</li>
                <li>{tr('धब्बे वाला हिस्सा साफ दिखे।', 'Make sure the spots are in focus.')}</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
