import React, { useState } from 'react';
import { SendHorizontal, Trash2 } from 'lucide-react';
import Chat from '../components/Chat.jsx';
import { ErrorBox } from '../components/ui.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { api } from '../services/api.js';

// WhatsApp marks bold with *single* asterisks
const wa = (text) => text.split(/(\*[^*\n]+\*)/).map((p, i) => (/^\*.+\*$/.test(p) ? <strong key={i}>{p.slice(1, -1)}</strong> : p));

function WhatsAppPreview() {
  const { tr } = useLanguage();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [log, setLog] = useState([]);
  const send = async (q) => {
    if (!q.trim() || busy) return;
    setText(''); setError(null); setBusy(true);
    setLog((l) => [...l, { me: true, text: q }]);
    try { const r = await api.simulateWhatsApp(q); setLog((l) => [...l, { text: r.whatsapp_reply }]); } catch (e) { setError(e); } finally { setBusy(false); }
  };
  const samples = [tr('चना इल्ली उपचार', 'gram pod borer treatment'), tr('गेहूं पहली सिंचाई', 'wheat first irrigation')];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="bg-sarson-100 px-5 py-3">{tr('यह नमूना है: WhatsApp पर जवाब ऐसा दिखेगा। यहाँ से कोई असली संदेश नहीं जाता।', 'This is a preview of how replies look on WhatsApp. Nothing is sent from here.')}</p>
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#ECE7DE] p-5" aria-live="polite">
        {log.length === 0 && <div className="flex flex-wrap gap-2">{samples.map((s) => <button key={s} type="button" className="btn btn-outline" onClick={() => send(s)}>{s}</button>)}</div>}
        {log.map((m, i) => <p key={i} className={`w-fit max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-2.5 ${m.me ? 'ml-auto bg-[#D6F5CB]' : 'bg-white'}`}>{wa(m.text)}</p>)}
        {busy && <p role="status" className="text-ink-soft">{tr('लिख रहा है…', 'Typing…')}</p>}
        <ErrorBox error={error} />
      </div>
      <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input className="field min-w-0 flex-1" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} aria-label={tr('संदेश', 'Message')} placeholder={tr('संदेश लिखें', 'Type a message')} />
        <button type="submit" className="btn btn-primary h-12 px-4" disabled={busy || !text.trim()} aria-label={tr('भेजें', 'Send')}><SendHorizontal className="h-5 w-5" aria-hidden="true" /></button>
      </form>
    </div>
  );
}

export default function AssistantPage() {
  const { tr } = useLanguage();
  const { messages, clear } = useChat();
  const [tab, setTab] = useState('chat');
  return (
    <div className="wrap max-w-4xl pt-5">
      <h1 className="sr-only">{tr('खेती सहायक', 'Farming assistant')}</h1>
      <div className="panel flex h-[calc(100dvh-11rem)] min-h-[26rem] flex-col overflow-hidden lg:h-[calc(100dvh-8rem)]">
        <div className="flex items-center justify-between border-b border-line pr-2">
          <div className="tabs border-0" role="tablist">
            {[['chat', 'सहायक', 'Assistant'], ['whatsapp', 'WhatsApp नमूना', 'WhatsApp preview']].map(([k, hi, en]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'tab-on' : ''}`} onClick={() => setTab(k)}>{tr(hi, en)}</button>)}
          </div>
          {tab === 'chat' && messages.length > 0 && <button type="button" className="btn btn-quiet text-ink-soft" onClick={() => window.confirm(tr('पूरी बातचीत मिटाएं?', 'Clear the whole conversation?')) && clear()}><Trash2 className="h-4 w-4" aria-hidden="true" />{tr('मिटाएं', 'Clear')}</button>}
        </div>
        {tab === 'chat' ? <Chat className="flex-1" /> : <WhatsAppPreview />}
      </div>
    </div>
  );
}
