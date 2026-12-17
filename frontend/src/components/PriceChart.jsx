import React from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '../context/LanguageContext.jsx';
import { rupees, shortDate } from '../lib/farm.js';

export default function PriceChart({ data, label }) {
  const { lang, tr } = useLanguage();
  const msp = data[0].msp;
  const last = data.at(-1);
  const all = [...data.map((d) => d.price), msp];
  const [lo, hi] = [Math.min(...all), Math.max(...all)];
  const step = [20, 50, 100, 200, 250, 500].find((s) => (hi - lo) / s <= 5) || 1000;
  const from = Math.floor(lo / step) * step - step;
  const to = Math.ceil(hi / step) * step + step;
  const ticks = Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const tick = { fill: '#536057', fontSize: 14 };
  return (
    <div className="h-72 sm:h-80" role="img" aria-label={tr(`${label}: 15 दिन का भाव, ${rupees(data[0].price)} से ${rupees(last.price)}। समर्थन मूल्य ${rupees(msp)}।`, `${label}: 15-day price, from ${rupees(data[0].price)} to ${rupees(last.price)}. Support price ${rupees(msp)}.`)}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 14, right: 62, bottom: 4, left: 4 }}>
          <CartesianGrid vertical={false} stroke="#E3EAE1" />
          <XAxis dataKey="date" tickFormatter={(d) => shortDate(d, lang)} tick={tick} tickLine={false} axisLine={{ stroke: '#B5C2B4' }} minTickGap={34} tickMargin={8} />
          <YAxis domain={[from, to]} ticks={ticks} tickFormatter={rupees} tick={tick} tickLine={false} axisLine={false} width={62} />
          <Tooltip
            cursor={{ stroke: '#536057', strokeWidth: 1 }}
            isAnimationActive={false}
            content={({ active, payload }) => active && payload?.length ? (
              <div className="rounded-lg border border-line bg-white px-3 py-2 shadow-md">
                <p className="text-sm text-ink-soft">{shortDate(payload[0].payload.date, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                <p className="num text-lg font-bold">{rupees(payload[0].value)}</p>
                <p className="num text-sm text-ink-soft">{payload[0].value >= msp ? tr(`MSP से ${rupees(payload[0].value - msp)} ऊपर`, `${rupees(payload[0].value - msp)} over MSP`) : tr(`MSP से ${rupees(msp - payload[0].value)} नीचे`, `${rupees(msp - payload[0].value)} under MSP`)}</p>
              </div>
            ) : null}
          />
          <ReferenceLine y={msp} stroke="#7A5600" strokeWidth={2} strokeDasharray="6 5" label={{ value: `${tr('समर्थन मूल्य', 'MSP')} ${rupees(msp)}`, position: 'insideBottomLeft', fill: '#7A5600', fontSize: 15, fontWeight: 600, offset: 6, stroke: '#fff', strokeWidth: 4, paintOrder: 'stroke' }} />
          <Line
            type="linear" dataKey="price" stroke="#17603A" strokeWidth={2.5} isAnimationActive={false}
            activeDot={{ r: 5, fill: '#17603A', stroke: '#fff', strokeWidth: 2 }}
            dot={({ cx, cy, index }) => index === data.length - 1 ? (
              <g key={index}><circle cx={cx} cy={cy} r="5" fill="#17603A" stroke="#fff" strokeWidth="2" /><text x={cx + 10} y={cy + 5} fontSize="15" fontWeight="700" fill="#1F2A22">{rupees(last.price)}</text></g>
            ) : <g key={index} />}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
