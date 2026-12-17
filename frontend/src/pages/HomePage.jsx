import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DemoButton } from '../components/AuthModal.jsx';
import FieldScene from '../components/FieldScene.jsx';
import NutrientBars from '../components/NutrientBars.jsx';
import SeasonCalendar from '../components/SeasonCalendar.jsx';
import { ErrorBox } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { DEMO_SOIL } from '../lib/farm.js';

// A crop's life in order, and what the app does at each step
const STEPS = [
  { hi: 'बोना', en: 'Sow', items: [
    ['/advisor', 'कौन सी फसल बोएं', 'Which crop to sow', 'मिट्टी की जांच और मौसम के हिसाब से इस सीजन की तीन फसलें।', 'Three crops for this season, from your soil test and climate.'],
  ] },
  { hi: 'संभालना', en: 'Grow', items: [
    ['/doctor', 'पत्ती की जांच', 'Check a leaf', 'पत्ती की फोटो से रोग के लक्षण, इलाज और PDF रिपोर्ट।', 'Signs of disease from a photo, with treatment and a PDF report.'],
    ['/weather', 'छिड़काव और सिंचाई', 'Spray and irrigate', 'सात दिन का मौसम और छिड़काव का सही दिन।', 'A seven-day forecast and the right day to spray.'],
  ] },
  { hi: 'काटना', en: 'Harvest', items: [
    ['/counter', 'उपज की गिनती', 'Count the produce', 'फोटो से फल गिनें, पकाव देखें और वजन का अंदाज लगाएं।', 'Count fruit in a photo, see ripeness and estimate weight.'],
    ['/yield', 'पैदावार का अनुमान', 'Estimate the yield', 'प्रति एकड़ कितना निकलेगा और सिंचाई से कितना फर्क पड़ेगा।', 'Quintals per acre, and what irrigation would change.'],
  ] },
  { hi: 'बेचना', en: 'Sell', items: [
    ['/mandi', 'मंडी और समर्थन मूल्य', 'Mandi and support price', 'भाव समर्थन मूल्य (MSP) से ऊपर है या नीचे, एक नजर में।', 'See at once whether a price is above or below MSP.'],
  ] },
];

export default function HomePage() {
  const { tr } = useLanguage();
  const { user } = useAuth();
  const [error, setError] = useState(null);
  return (
    <>
      <FieldScene
        sky={(
          <div className="max-w-2xl pb-4 pt-12 sm:pt-16">
            <h1 className="text-[2.5rem] leading-[1.12] sm:text-6xl sm:leading-[1.08]">{tr('बोने से बेचने तक, खेत का साथी', 'With your farm from sowing to selling')}</h1>
            <p className="mt-4 max-w-xl text-lg">{tr('कृषिमित्र आपकी मिट्टी, फसल और मौसम को साथ रखकर हिंदी में सलाह देता है। लिखकर पूछें या बोलकर।', 'KrishiMitra looks at your soil, crops and weather together and advises you in Hindi or English. Type or speak.')}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {user ? <Link to="/farm" className="btn btn-primary">{tr('मेरा खेत खोलें', 'Open my farm')}</Link> : <DemoButton className="btn-primary" onError={setError} />}
              <Link to="/doctor" className="btn btn-outline">{tr('पत्ती की जांच करें', 'Check a leaf')}</Link>
            </div>
            <div className="mt-4"><ErrorBox error={error} /></div>
          </div>
        )}
      >
        <div className="pb-12 pt-16">
          <h2>{tr('सलाह मिट्टी से शुरू होती है', 'Advice starts with the soil')}</h2>
          <p className="mb-8 mt-1 max-w-xl text-soil-300">{tr('यह डेमो खेत की मिट्टी जांच है। अपना सॉइल हेल्थ कार्ड दर्ज करें, तो हर सलाह आपके खेत के हिसाब से मिलेगी।', 'This is the demo farm\'s soil test. Enter your own Soil Health Card and every answer fits your field.')}</p>
          <NutrientBars soil={DEMO_SOIL} dark />
        </div>
      </FieldScene>

      <section className="wrap pt-16">
        <h2 className="text-3xl">{tr('अभी कौन सा सीजन है', 'Where the farming year is now')}</h2>
        <p className="mb-6 mt-1 text-ink-soft">{tr('मध्य प्रदेश का फसल वर्ष, जून से मई तक।', 'The Madhya Pradesh crop year, June to May.')}</p>
        <SeasonCalendar />
      </section>

      <section className="wrap pt-16">
        <h2 className="text-3xl">{tr('फसल के हर पड़ाव पर मदद', 'Help at every stage of the crop')}</h2>
        <ol className="mt-6 border-t border-line">
          {STEPS.map((step, i) => (
            <li key={step.en} className="grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[11rem_1fr]">
              <p className="font-display text-2xl font-bold text-leaf-700"><span className="num mr-2 text-ink-soft">{i + 1}</span>{tr(step.hi, step.en)}</p>
              <div className="grid gap-x-6 sm:grid-cols-2">
                {step.items.map(([to, hi, en, dHi, dEn]) => (
                  <Link key={to} to={to} className="group -mx-3 rounded-lg px-3 py-2 hover:bg-white">
                    <span className="flex items-center gap-2 text-lg font-semibold underline-offset-4 group-hover:underline">{tr(hi, en)}<ArrowRight className="h-4 w-4 text-leaf-700" aria-hidden="true" /></span>
                    <span className="text-ink-soft">{tr(dHi, dEn)}</span>
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap pt-16">
        <div className="grid items-center gap-8 rounded-2xl bg-leaf-800 p-7 text-white sm:p-10 md:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 className="text-3xl">{tr('टाइप नहीं करना? बोलकर पूछें', 'Rather not type? Just ask aloud')}</h2>
            <p className="mt-2 text-leaf-100">{tr('माइक दबाएं, हिंदी में सवाल बोलें और जवाब सुनें। सलाह गेहूं, सोयाबीन, चना, खाद और सरकारी योजनाओं पर मिलती है।', 'Press the mic, ask in Hindi or English, and hear the answer. It covers wheat, soybean, gram, fertiliser and government schemes.')}</p>
            <Link to="/assistant" className="btn btn-mustard mt-6">{tr('सहायक से पूछें', 'Ask the assistant')}</Link>
          </div>
          <div className="space-y-3" aria-label={tr('नमूना बातचीत', 'Sample conversation')}>
            <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-leaf-600 px-4 py-2.5">{tr('गेहूं में पहली सिंचाई कब करें?', 'When does wheat need its first irrigation?')}</p>
            <p className="w-fit rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-ink">{tr('बुवाई के 20-25 दिन बाद, जब ताज जड़ निकलती है। इसके बाद 25-30 किलो यूरिया प्रति एकड़ दें।', '20-25 days after sowing, at crown root initiation. Follow it with 25-30 kg of urea per acre.')}</p>
          </div>
        </div>
      </section>
    </>
  );
}
