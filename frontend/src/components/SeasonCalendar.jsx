import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';

const MONTHS = [['जून', 'Jun'], ['जुल', 'Jul'], ['अग', 'Aug'], ['सित', 'Sep'], ['अक्टू', 'Oct'], ['नव', 'Nov'], ['दिस', 'Dec'], ['जन', 'Jan'], ['फर', 'Feb'], ['मार्च', 'Mar'], ['अप्रैल', 'Apr'], ['मई', 'May']];
// Columns run June to May, the farming year. [hindi, english, crops hi, crops en, first column, end column, colour]
const SEASONS = [
  ['खरीफ', 'Kharif', 'सोयाबीन, मक्का, कपास', 'Soybean, corn, cotton', 1, 6, 'bg-leaf-500 text-white'],
  ['रबी', 'Rabi', 'गेहूं, चना, सरसों', 'Wheat, gram, mustard', 5, 11, 'bg-sarson-400 text-soil-900'],
  ['जायद', 'Zaid', 'मूंग', 'Green gram', 10, 13, 'bg-sky-700 text-white'],
];

/** The three cropping seasons over a farming year, with today marked. */
export default function SeasonCalendar() {
  const { tr } = useLanguage();
  const now = new Date();
  const column = (now.getMonth() + 7) % 12;
  const today = ((column + (now.getDate() - 1) / 31) / 12) * 100;
  return (
    <div className="overflow-x-auto pb-2">
      <div className="relative min-w-[640px]">
        <div className="num grid grid-cols-12 border-b border-line pb-2 text-sm font-semibold text-ink-soft">
          {MONTHS.map(([hi, en], i) => <span key={en} className={i === column ? 'text-ink' : ''}>{tr(hi, en)}</span>)}
        </div>
        <div className="grid grid-cols-12 gap-y-1.5 py-3">
          {SEASONS.map(([hi, en, cropsHi, cropsEn, from, to, colour]) => (
            <div key={en} style={{ gridColumn: `${from} / ${to}` }} className={`whitespace-nowrap rounded-md px-3 py-2 ${colour}`}>
              <b className="font-bold">{tr(hi, en)}</b> <span className={en === 'Zaid' ? 'hidden' : 'ml-1'}>{tr(cropsHi, cropsEn)}</span>
            </div>
          ))}
        </div>
        <div className="absolute bottom-0 top-7 w-0.5 bg-alert-600" style={{ left: `${today}%` }}>
          <span className="absolute -bottom-1 left-2 whitespace-nowrap text-sm font-semibold text-alert-600">{tr('आज', 'Today')}</span>
        </div>
      </div>
    </div>
  );
}
