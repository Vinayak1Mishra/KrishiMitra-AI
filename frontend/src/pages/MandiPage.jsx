import React, { useState } from 'react';
import PriceChart from '../components/PriceChart.jsx';
import { ErrorBox, Loading, PageHead } from '../components/ui.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { FIELD_CROPS, cropName, currentSeason, rupees } from '../lib/farm.js';
import { useLoad } from '../lib/useLoad.js';
import { api } from '../services/api.js';

/** How far a price sits from MSP, drawn left (under) or right (over) of a centre line. */
function Gap({ value, max }) {
  const { tr } = useLanguage();
  const pct = (Math.abs(value) / max) * 50;
  const over = value >= 0;
  return (
    <div className="flex items-center gap-3">
      <div className="relative hidden h-5 w-36 shrink-0 sm:block" aria-hidden="true">
        <span className={`absolute top-1 h-3 ${over ? 'left-1/2 rounded-r bg-leaf-500' : 'right-1/2 rounded-l bg-[#C0392B]'}`} style={{ width: `${Math.max(2, pct)}%` }} />
        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ink-soft" />
      </div>
      <span className={`num whitespace-nowrap font-semibold ${over ? 'text-leaf-700' : 'text-alert-600'}`}>{rupees(Math.abs(value))} {over ? tr('ऊपर', 'over') : tr('नीचे', 'under')}</span>
    </div>
  );
}

export default function MandiPage() {
  const { lang, tr } = useLanguage();
  const [crop, setCrop] = useState(currentSeason() === 'Rabi' ? 'Wheat' : 'Soybean');
  const prices = useLoad(() => api.getMandiPrices(), []);
  const trend = useLoad(() => api.getMandiTrends(crop), [crop]);
  const rows = prices.data?.prices || [];
  const row = rows.filter((r) => r.crop === crop).at(-1);
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.gap_to_msp)));
  return (
    <div className="wrap">
      <PageHead title={tr('मंडी भाव', 'Mandi prices')}>{tr('समर्थन मूल्य (MSP) सरकार का घोषित असली रेट है। मंडी के भाव यहाँ नमूने के हैं, आज का भाव अपनी मंडी या eNAM पर देखें।', 'The support price (MSP) is the official government rate. Mandi prices here are sample data, so check today\'s rate at your mandi or on eNAM.')}</PageHead>
      <section className="panel p-4 sm:p-6">
        <div className="tabs" role="tablist" aria-label={tr('फसल चुनें', 'Choose a crop')}>
          {FIELD_CROPS.map((c) => <button key={c} type="button" role="tab" aria-selected={c === crop} className={`tab ${c === crop ? 'tab-on' : ''}`} onClick={() => setCrop(c)}>{cropName(c, lang)}</button>)}
        </div>
        {row && <h2 className="mb-1 mt-5">{tr(`${row.crop_hi}, ${row.mandi_hi} मंडी: 15 दिन का भाव`, `${row.crop_en}, ${row.mandi_en} mandi: last 15 days`)}</h2>}
        <p className="mb-3 text-ink-soft">{tr('रुपये प्रति क्विंटल, नमूना भाव', 'Rupees per quintal, sample prices')}</p>
        <ErrorBox error={trend.error} onRetry={trend.reload} />
        {trend.data ? <div className={trend.loading ? 'opacity-60' : ''}><PriceChart data={trend.data.trends} label={cropName(crop, lang)} /></div> : trend.loading && <Loading />}
        {row && <p className="mt-3 text-lg font-medium">{tr(row.advice_hi, row.advice_en)}</p>}
      </section>

      <section className="mt-12">
        <h2>{tr('कौन सा भाव समर्थन मूल्य से ऊपर है', 'Which prices beat the support price')}</h2>
        <ErrorBox error={prices.error} onRetry={prices.reload} />
        {prices.loading && !prices.data && <Loading />}
        {rows.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="num w-full text-left">
              <caption className="sr-only">{tr('मंडी भाव और समर्थन मूल्य, रुपये प्रति क्विंटल', 'Mandi price and support price, rupees per quintal')}</caption>
              <thead><tr className="border-b-2 border-ink/70 text-sm text-ink-soft">
                <th className="py-2 pr-4 font-semibold">{tr('फसल और मंडी', 'Crop and mandi')}</th><th className="py-2 pr-6 text-right font-semibold">{tr('भाव', 'Price')}</th><th className="hidden py-2 pr-6 text-right font-semibold md:table-cell">{tr('दायरा', 'Range')}</th><th className="hidden py-2 pr-6 text-right font-semibold sm:table-cell">MSP</th><th className="py-2 font-semibold">{tr('MSP से फर्क', 'Gap to MSP')}</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-line">
                    <th scope="row" className="py-3 pr-4 font-normal"><span className="font-semibold">{tr(r.crop_hi, r.crop_en)}</span><span className="block text-sm text-ink-soft">{tr(r.mandi_hi, r.mandi_en)}</span></th>
                    <td className="py-3 pr-6 text-right text-lg font-bold">{rupees(r.modal_price)}</td>
                    <td className="hidden whitespace-nowrap py-3 pr-6 text-right text-ink-soft md:table-cell">{rupees(r.min_price)} – {rupees(r.max_price)}</td>
                    <td className="hidden py-3 pr-6 text-right sm:table-cell">{rupees(r.msp)}</td>
                    <td className="py-3"><Gap value={r.gap_to_msp} max={max} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-sm text-ink-soft">{tr('MSP: खरीफ 2026-27 (13 मई 2026) और रबी 2027-28 (30 सितंबर 2026) की सरकारी घोषणा से।', 'MSP as announced for Kharif 2026-27 (13 May 2026) and Rabi 2027-28 (30 September 2026).')}</p>
      </section>
    </div>
  );
}
