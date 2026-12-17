import React from 'react';
import { Link } from 'react-router-dom';
import { Droplets, Pencil, Plus, SprayCan, Wind } from 'lucide-react';
import FieldScene from '../components/FieldScene.jsx';
import NutrientBars from '../components/NutrientBars.jsx';
import SignInPrompt from '../components/SignInPrompt.jsx';
import WeatherIcon from '../components/WeatherIcon.jsx';
import { ErrorBox, Loading } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { DISTRICTS, SEASONS, SOILS, STAGES, WATER_SOURCES, cropName, optionName, rupees, shortDate } from '../lib/farm.js';
import { useLoad } from '../lib/useLoad.js';
import { api } from '../services/api.js';

async function loadFarm() {
  const farm = (await api.getFarms())[0];
  if (!farm) return { farm: null, soil: null, crops: [] };
  const [soil, crops] = await Promise.all([api.getSoil(farm.id), api.getCrops(farm.id)]);
  return { farm, soil, crops };
}

function Advice({ icon: Icon, title, good, children }) {
  return (
    <div className="flex gap-3">
      <Icon className={`mt-0.5 h-6 w-6 shrink-0 ${good ? 'text-leaf-700' : 'text-sarson-700'}`} aria-hidden="true" />
      <div><p className="font-semibold">{title}</p><p className="text-ink-soft">{children}</p></div>
    </div>
  );
}

export default function FarmPage() {
  const { lang, tr } = useLanguage();
  const { user, checking } = useAuth();
  const farmQ = useLoad(async () => (user ? loadFarm() : null), [user?.id]);
  const district = farmQ.data?.farm?.location_district;
  const weatherQ = useLoad(async () => (district ? api.getWeather(district) : null), [district]);
  const pricesQ = useLoad(() => api.getMandiPrices(), []);
  const historyQ = useLoad(async () => (user ? api.getLeafHistory() : []), [user?.id]);

  if (checking) return <Loading page />;
  if (!user) return <SignInPrompt />;
  if (farmQ.error) return <div className="wrap py-12"><ErrorBox error={farmQ.error} onRetry={farmQ.reload} /></div>;
  if (!farmQ.data) return <Loading page />;

  const { farm, soil, crops } = farmQ.data;
  const w = weatherQ.data;
  const names = crops.map((c) => cropName(c.crop_name, 'en'));
  const prices = (pricesQ.data?.prices || []).filter((p) => names.length === 0 || names.includes(p.crop)).slice(0, 4);

  return (
    <>
      <FieldScene
        crops={names.length ? names.slice(0, 2) : ['wheat', 'gram']}
        overcast={['cloud', 'rain', 'storm', 'fog'].includes(w?.current.icon)}
        sky={(
          <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5 pb-2 pt-8 sm:pt-10">
            <div>
              <h1>{tr(`राम-राम, ${user.name} जी`, `Hello, ${user.name}`)}</h1>
              {farm && (
                <p className="mt-1 text-lg">
                  {farm.location_village}, {optionName(DISTRICTS, farm.location_district, lang)}{tr('।', '.')} <span className="num">{farm.total_land_area}</span> {tr('एकड़', 'acres')}, {optionName(SOILS, farm.soil_type, lang)}, {optionName(WATER_SOURCES, farm.irrigation_type, lang)}{tr('।', '.')}
                </p>
              )}
              <Link to="/farm/details" className="btn btn-outline mt-4"><Pencil className="h-4 w-4" aria-hidden="true" />{tr('खेत की जानकारी बदलें', 'Edit farm details')}</Link>
            </div>
            {w && (
              <Link to="/weather" className="flex items-center gap-3 rounded-xl bg-white/75 px-4 py-2 hover:bg-white sm:mr-[16%]">
                <WeatherIcon name={w.current.icon} className="h-9 w-9 text-sky-700" />
                <span><span className="num block font-display text-3xl font-bold leading-tight">{w.current.temperature}°C</span><span>{tr(w.current.condition_hi, w.current.condition)}{w.is_sample && tr(' (नमूना)', ' (sample)')}</span></span>
              </Link>
            )}
          </div>
        )}
      >
        <div className="pb-10 pt-14">
          {soil ? <NutrientBars soil={soil} dark /> : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div><h2>{tr('मिट्टी की जांच दर्ज नहीं है', 'No soil test yet')}</h2><p className="text-soil-300">{tr('सॉइल हेल्थ कार्ड के मान भरें, तब फसल सलाह आपके खेत के हिसाब से होगी।', 'Add your Soil Health Card values so crop advice fits your field.')}</p></div>
              <Link to="/farm/details" className="btn btn-mustard">{tr('मिट्टी जांच भरें', 'Add soil test')}</Link>
            </div>
          )}
        </div>
      </FieldScene>

      <div className="wrap grid gap-x-12 gap-y-12 pt-10 lg:grid-cols-[1.35fr_1fr]">
        <section>
          <div className="flex items-center justify-between gap-4">
            <h2>{tr('खेत में खड़ी फसलें', 'Crops in the field')}</h2>
            <Link to="/farm/details#crops" className="btn btn-quiet"><Plus className="h-5 w-5" aria-hidden="true" />{tr('फसल जोड़ें', 'Add a crop')}</Link>
          </div>
          {crops.length === 0 ? (
            <p className="mt-3 rounded-lg bg-leaf-50 p-5">{tr('अभी कोई फसल दर्ज नहीं है।', 'No crops recorded yet.')} <Link to="/advisor" className="font-semibold text-leaf-700 underline underline-offset-4">{tr('देखें इस सीजन क्या बोएं', 'See what to sow this season')}</Link></p>
          ) : (
            <ul className="mt-3 border-t border-line">
              {crops.map((c) => {
                const stage = STAGES.findIndex(([s]) => s === c.growth_stage);
                return (
                  <li key={c.id} className="grid gap-x-6 gap-y-3 border-b border-line py-4 sm:grid-cols-[1fr_1.1fr] sm:items-center">
                    <div>
                      <p className="text-xl font-semibold">{cropName(c.crop_name, lang)}</p>
                      <p className="text-ink-soft">{[c.variety, optionName(SEASONS, c.season, lang), `${c.area_allocated_acres} ${tr('एकड़', 'acres')}`].filter(Boolean).join(', ')}</p>
                    </div>
                    <div>
                      <div className="flex gap-1" aria-hidden="true">{STAGES.map(([s], i) => <span key={s} className={`h-2 flex-1 rounded-full ${i <= stage ? 'bg-leaf-500' : 'bg-line'}`} />)}</div>
                      <p className="mt-1 font-medium">{optionName(STAGES, c.growth_stage, lang)} <span className="num text-ink-soft">({stage + 1}/{STAGES.length})</span></p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {historyQ.data?.length > 0 && (
            <div className="mt-10">
              <h2>{tr('पिछली पत्ती जांच', 'Past leaf checks')}</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {historyQ.data.slice(0, 4).map((h) => (
                  <li key={h.id} className="flex items-center gap-3">
                    {h.thumbnail && <img src={h.thumbnail} alt="" className="h-14 w-14 rounded-lg object-cover" />}
                    <div className="min-w-0"><p className="truncate font-semibold">{tr(h.disease_name_hi, h.disease_name_en)}</p><p className="text-sm text-ink-soft">{shortDate(h.created_at, lang)}</p></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <div className="space-y-10">
          <section>
            <h2>{tr('आज का काम', 'Today in the field')}</h2>
            {weatherQ.error && <div className="mt-3"><ErrorBox error={weatherQ.error} onRetry={weatherQ.reload} /></div>}
            {w && (
              <div className="mt-4 space-y-5">
                <Advice icon={SprayCan} good={w.spray_advisory.is_favorable} title={w.spray_advisory.is_favorable ? tr('छिड़काव कर सकते हैं', 'You can spray') : tr('छिड़काव रोकें', 'Hold off spraying')}>{tr(w.spray_advisory.advice_hi, w.spray_advisory.advice_en)}</Advice>
                <Advice icon={Droplets} good={w.irrigation_advisory.status === 'NORMAL'} title={tr('सिंचाई', 'Irrigation')}>{tr(w.irrigation_advisory.advice_hi, w.irrigation_advisory.advice_en)}</Advice>
                <Advice icon={Wind} good title={tr(`हवा ${w.current.wind_speed_kmh} किमी/घंटा, नमी ${w.current.humidity}%`, `Wind ${w.current.wind_speed_kmh} km/h, humidity ${w.current.humidity}%`)}>{w.is_sample ? tr('लाइव मौसम नहीं मिला, यह नमूना है।', 'Live weather is unavailable, so this is a sample.') : tr('स्रोत: Open-Meteo', 'Source: Open-Meteo')}</Advice>
              </div>
            )}
          </section>
          {prices.length > 0 && (
            <section>
              <div className="flex items-center justify-between"><h2>{tr('आपकी फसलों के भाव', 'Prices for your crops')}</h2><Link to="/mandi" className="btn btn-quiet">{tr('सभी देखें', 'See all')}</Link></div>
              <ul className="mt-2 border-t border-line">
                {prices.map((p) => (
                  <li key={p.id} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
                    <span><span className="font-semibold">{tr(p.crop_hi, p.crop_en)}</span> <span className="text-ink-soft">{tr(p.mandi_hi, p.mandi_en)}</span></span>
                    <span className="num text-right"><b>{rupees(p.modal_price)}</b><span className={`block text-sm ${p.gap_to_msp >= 0 ? 'text-leaf-700' : 'text-alert-600'}`}>{p.gap_to_msp >= 0 ? tr(`MSP से ${rupees(p.gap_to_msp)} ऊपर`, `${rupees(p.gap_to_msp)} over MSP`) : tr(`MSP से ${rupees(-p.gap_to_msp)} नीचे`, `${rupees(-p.gap_to_msp)} under MSP`)}</span></span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-ink-soft">{tr('मंडी भाव नमूने के हैं, MSP असली है।', 'Mandi prices are sample data. MSP is the official rate.')}</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
