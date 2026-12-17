import React from 'react';
import { ErrorBox, Loading, PageHead } from '../components/ui.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { cropName, shortDate } from '../lib/farm.js';
import { useLoad } from '../lib/useLoad.js';
import { api } from '../services/api.js';

export default function StatusPage() {
  const { lang, tr } = useLanguage();
  const q = useLoad(() => Promise.all([api.getStats(), api.getRecentChecks()]), []);
  const [stats, recent] = q.data || [];
  const m = stats?.models;
  const leaf = { colour: tr('पत्ती के रंग का माप', 'Leaf colour measurement'), vision: 'Google Gemini vision', cnn: 'MobileNetV2 (PyTorch)' };
  const parts = m && [
    [tr('फसल सलाह', 'Crop advice'), m.crop_recommendation.algorithm, tr(`${m.crop_recommendation.supported_crops} फसलें। जांच में ${m.crop_recommendation.accuracy} सही, पर आंकड़े कृत्रिम हैं (2,160 नमूने)।`, `${m.crop_recommendation.supported_crops} crops. ${m.crop_recommendation.accuracy} test accuracy on simulated data (2,160 samples).`)],
    [tr('पैदावार', 'Yield'), m.yield_prediction.algorithm, tr(`R² ${m.yield_prediction.r2}, औसत चूक ${m.yield_prediction.mae_quintals} क्विंटल/एकड़, कृत्रिम आंकड़ों पर (3,500 नमूने)।`, `R² ${m.yield_prediction.r2}, mean error ${m.yield_prediction.mae_quintals} q/acre on simulated data (3,500 samples).`)],
    [tr('पत्ती जांच', 'Leaf check'), leaf[m.disease_detection.method], m.disease_detection.method === 'colour' ? tr('हरा, पीला और भूरा हिस्सा नापकर लक्षण मिलाता है। यह प्रशिक्षित रोग मॉडल नहीं है।', 'Measures green, yellow and brown area and matches it to known symptoms. It is not a trained disease model.') : tr(`${m.disease_detection.supported_classes} रोग और स्वस्थ श्रेणियां।`, `${m.disease_detection.supported_classes} disease and healthy classes.`)],
    [tr('उपज गिनती', 'Produce count'), 'YOLOv8n (ONNX)', tr('COCO पर प्रशिक्षित मॉडल फल ढूंढता है। पकाव रंग से तय होता है।', 'A COCO-trained detector finds the fruit. Hue decides ripeness.')],
    [tr('सहायक', 'Assistant'), m.assistant.provider === 'knowledge-base' ? tr('स्थानीय ज्ञानकोष', 'Local knowledge base') : m.assistant.provider, tr('7 विषयों के ज्ञानकोष से जवाब खोजता है और आपके खेत का रिकॉर्ड जोड़ता है।', 'Looks up a 7-topic knowledge base and adds your farm record.')],
    [tr('मौसम', 'Weather'), 'Open-Meteo', tr('लाइव पूर्वानुमान। न मिले तो नमूना दिखता है और साफ लिखा रहता है।', 'Live forecast. If it fails, a clearly labelled sample is shown.')],
    [tr('मंडी भाव', 'Mandi prices'), tr('नमूना आंकड़े', 'Sample data'), tr('भाव नमूने के हैं। समर्थन मूल्य सरकारी घोषणा से लिए गए हैं।', 'Prices are samples. Support prices come from the official announcements.')],
  ];
  return (
    <div className="wrap max-w-4xl">
      <PageHead title={tr('यह कैसे काम करता है', 'How it works')}>{tr('हर सेवा के पीछे क्या है, और कहाँ उस पर पूरा भरोसा नहीं करना चाहिए।', 'What runs behind each service, and where not to lean on it too hard.')}</PageHead>
      <ErrorBox error={q.error} onRetry={q.reload} />
      {!q.data && q.loading && <Loading />}
      {stats && (
        <>
          <dl className="border-t border-line">{parts.map(([name, tech, note]) => <div key={name} className="grid gap-x-8 gap-y-1 border-b border-line py-4 sm:grid-cols-[10rem_1fr]"><dt className="text-lg font-semibold">{name}</dt><dd><p className="font-medium text-leaf-700">{tech}</p><p className="text-ink-soft">{note}</p></dd></div>)}</dl>
          <h2 className="mt-12">{tr('सर्वर की स्थिति', 'Server status')}</h2>
          <p className="num mt-2 text-ink-soft">{tr(`डेटाबेस: ${stats.database_mode}। किसान: ${stats.total_farmers}। पत्ती जांच: ${stats.total_diagnoses}। सवाल: ${stats.total_chat_messages}।`, `Database: ${stats.database_mode}. Farmers: ${stats.total_farmers}. Leaf checks: ${stats.total_diagnoses}. Questions: ${stats.total_chat_messages}.`)}</p>
          {recent.diagnoses.length > 0 && (
            <><h2 className="mt-12">{tr('हाल की पत्ती जांच', 'Recent leaf checks')}</h2>
              <table className="mt-3 w-full text-left"><thead><tr className="border-b-2 border-ink/70 text-sm text-ink-soft"><th className="py-2 pr-4">{tr('फसल', 'Crop')}</th><th className="py-2 pr-4">{tr('नतीजा', 'Result')}</th><th className="py-2 text-right">{tr('तारीख', 'Date')}</th></tr></thead>
                <tbody>{recent.diagnoses.map((d, i) => <tr key={i} className="border-b border-line"><td className="py-2 pr-4">{cropName(d.crop, lang)}</td><td className="py-2 pr-4">{tr(d.disease_name_hi, d.disease_name_en)}</td><td className="num whitespace-nowrap py-2 text-right">{shortDate(d.created_at, lang)}</td></tr>)}</tbody></table></>
          )}
        </>
      )}
    </div>
  );
}
