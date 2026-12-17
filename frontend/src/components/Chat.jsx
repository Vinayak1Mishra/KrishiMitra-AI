import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Copy, Mic, RotateCw, SendHorizontal, Square, Volume2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useListening, useSpeaking } from '../lib/speech.js';

const QUESTIONS = [
  ['गेहूं में पहली सिंचाई कब करें?', 'When should I give wheat its first irrigation?'],
  ['चने में इल्ली लग गई है, क्या करें?', 'There is pod borer in my gram. What should I do?'],
  ['सोयाबीन की पत्तियां पीली क्यों पड़ती हैं?', 'Why do soybean leaves turn yellow?'],
  ['इस हफ्ते बारिश होगी क्या?', 'Will it rain this week?'],
  ['सरसों का समर्थन मूल्य कितना है?', 'What is the support price for mustard?'],
];

const bold = (text) => text.split(/(\*\*[^*]+\*\*)/).map((part, i) => (part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part));

/** Renders the small part of Markdown that replies use: headings, bold and lists. */
export function RichText({ text }) {
  const blocks = [];
  text.split('\n').forEach((raw) => {
    const line = raw.trim();
    const item = line.match(/^(?:[-•*]|(\d+)[.)])\s+(.*)/);
    if (item) {
      const type = item[1] ? 'ol' : 'ul';
      if (blocks.at(-1)?.type !== type) blocks.push({ type, items: [] });
      blocks.at(-1).items.push(item[2]);
    } else if (line) {
      blocks.push(line.startsWith('#') ? { type: 'h', text: line.replace(/^#+\s*/, '') } : { type: 'p', text: line });
    }
  });
  return (
    <div className="space-y-2">
      {blocks.map((b, i) => {
        if (b.type === 'h') return <h3 key={i}>{bold(b.text)}</h3>;
        if (b.type === 'p') return <p key={i}>{bold(b.text)}</p>;
        const List = b.type;
        return <List key={i} className={`space-y-1 pl-5 ${b.type === 'ol' ? 'list-decimal' : 'list-disc'}`}>{b.items.map((t, j) => <li key={j}>{bold(t)}</li>)}</List>;
      })}
    </div>
  );
}

function Reply({ m, id, speech }) {
  const { tr } = useLanguage();
  const [copied, setCopied] = useState(false);
  const reading = speech.speaking === id;
  return (
    <div className="max-w-[42rem]">
      <RichText text={m.text} />
      {m.sources?.length > 0 && (
        <p className="mt-3 flex gap-2 text-sm text-ink-soft">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{tr('संदर्भ:', 'Reference:')} {m.sources.map((s) => s.source).filter((s, i, a) => a.indexOf(s) === i).join('; ')}</span>
        </p>
      )}
      <div className="-ml-3 mt-1 flex">
        {speech.supported && (
          <button type="button" className="btn btn-quiet text-sm" onClick={() => (reading ? speech.stop() : speech.speak(id, m.text))}>
            {reading ? <Square className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}{reading ? tr('रोकें', 'Stop') : tr('सुनें', 'Listen')}
          </button>
        )}
        <button type="button" className="btn btn-quiet text-sm" onClick={() => navigator.clipboard?.writeText(m.text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); })}>
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}{copied ? tr('कॉपी हुआ', 'Copied') : tr('कॉपी करें', 'Copy')}
        </button>
      </div>
    </div>
  );
}

/** voice: start with the microphone in focus and read spoken answers aloud. */
export default function Chat({ voice = false, className = '' }) {
  const { lang, tr } = useLanguage();
  const { user } = useAuth();
  const { messages, busy, send } = useChat();
  const [text, setText] = useState('');
  const speech = useSpeaking(lang);
  const scroller = useRef(null);

  const ask = async (question, aloud) => {
    setText('');
    speech.stop();
    const reply = await send(question);
    if (reply && aloud) speech.speak('latest', reply);
  };
  const mic = useListening(lang, (words) => ask(words, true));

  useEffect(() => {
    const el = scroller.current;
    const last = el?.querySelector('[data-turn]:last-of-type');
    // Show a new answer from its first line, not its last
    if (last) el.scrollTo({ top: last.offsetTop - el.offsetTop - 84, behavior: 'smooth' });
  }, [messages.length, busy]);

  const note = !mic.supported
    ? voice && tr('इस ब्राउज़र में आवाज़ नहीं चलती। Chrome में खोलें या सवाल लिखें।', 'This browser has no voice input. Open the site in Chrome, or type your question.')
    : mic.problem === 'blocked' ? tr('माइक की अनुमति बंद है। ब्राउज़र की सेटिंग में माइक चालू करें।', 'The microphone is blocked. Allow it in your browser settings.')
      : mic.problem === 'silent' ? tr('आवाज़ सुनाई नहीं दी। माइक दबाकर फिर बोलें।', 'Nothing was heard. Press the mic and speak again.')
        : mic.problem === 'failed' ? tr('आवाज़ पहचानी नहीं गई। फिर बोलें या सवाल लिखें।', 'That was not recognised. Speak again or type your question.') : null;

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div ref={scroller} className="flex-1 space-y-6 overflow-y-auto p-5" aria-live="polite">
        {messages.length === 0 && !busy && (
          <div>
            <p className="font-display text-2xl font-bold">{user ? tr(`राम-राम ${user.name} जी`, `Hello ${user.name}`) : tr('राम-राम किसान भाई', 'Hello')}</p>
            <p className="mt-1 text-ink-soft">
              {user ? tr('आपके खेत, मिट्टी और फसलों की जानकारी जवाब में शामिल रहेगी।', 'Answers take your farm, soil and crops into account.') : tr('लॉग इन करने पर जवाब आपके खेत के हिसाब से मिलेंगे।', 'Log in to get answers for your own farm.')}
            </p>
            <ul className="mt-5 space-y-1">
              {QUESTIONS.map(([hi, en]) => (
                <li key={en}>
                  <button type="button" onClick={() => ask(tr(hi, en), voice)} className="min-h-[44px] w-full rounded-lg px-3 py-2 text-left font-medium text-leaf-700 hover:bg-leaf-50">{tr(hi, en)}</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} data-turn className={m.role === 'user' ? 'flex justify-end' : ''}>
            {m.role === 'user' ? (
              <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-leaf-100 px-4 py-2.5">{m.text}</p>
            ) : m.failed ? (
              <div className="flex flex-wrap items-center gap-2 text-alert-600" role="alert">
                {m.text}
                <button type="button" className="btn btn-outline" onClick={() => ask(m.failed)}><RotateCw className="h-4 w-4" aria-hidden="true" />{tr('फिर भेजें', 'Send again')}</button>
              </div>
            ) : <Reply m={m} id={i === messages.length - 1 ? 'latest' : i} speech={speech} />}
          </div>
        ))}
        {busy && <p data-turn className="text-ink-soft" role="status">{tr('जवाब तैयार हो रहा है…', 'Working on your answer…')}</p>}
      </div>

      {(mic.listening || note) && (
        <p className={`border-t border-line px-5 py-3 ${mic.listening ? 'bg-sarson-100 font-medium' : 'text-alert-600'}`} role="status">
          {mic.listening ? mic.heard || tr('सुन रहे हैं, बोलिए…', 'Listening, go ahead…') : note}
        </p>
      )}
      <form className="flex items-center gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) ask(text); }}>
        {mic.supported && (
          <button type="button" autoFocus={voice} disabled={busy} onClick={mic.listening ? mic.stop : mic.start} aria-pressed={mic.listening}
            aria-label={mic.listening ? tr('बोलना पूरा हुआ', 'Finish speaking') : tr('बोलकर पूछें', 'Ask by voice')}
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-50 ${mic.listening ? 'bg-alert-600 text-white' : voice ? 'bg-leaf-700 text-white hover:bg-leaf-800' : 'bg-leaf-100 text-leaf-700 hover:bg-leaf-300/60'}`}>
            {mic.listening ? <Square className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
          </button>
        )}
        <input className="field min-w-0 flex-1" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} aria-label={tr('अपना सवाल लिखें', 'Type your question')} placeholder={tr('खेती का सवाल लिखें', 'Ask a farming question')} />
        <button type="submit" className="btn btn-primary h-12 px-4" disabled={busy || !text.trim()} aria-label={tr('सवाल भेजें', 'Send question')}><SendHorizontal className="h-5 w-5" aria-hidden="true" /></button>
      </form>
    </div>
  );
}
