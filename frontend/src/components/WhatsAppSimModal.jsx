import React, { useState } from 'react';
import { MessageSquare, X, Send, Sparkles, CheckCheck, Phone, ShieldCheck, RefreshCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';

export default function WhatsAppSimModal({ isOpen, onClose }) {
  const { lang } = useLanguage();
  const [phoneNumber, setPhoneNumber] = useState('+91 98260 12345');
  const [inputText, setInputText] = useState('सोयाबीन में पत्तियों पर पीलापन आ रहा है, क्या उपाय करें?');
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([
    {
      sender: 'krishimitra',
      text: '🌾 *नमस्ते किसान भाई!*\n\nमैं आपका *कृषिमित्र AI* व्हाट्सएप सहायक हूँ। आप मुझसे खेती, फसल रोग, खाद या मंडी भाव के बारे में कभी भी पूछ सकते हैं।',
      time: '10:30 AM',
    },
  ]);

  if (!isOpen) return null;

  const handleSend = async (queryText = null) => {
    const q = (queryText || inputText).trim();
    if (!q || loading) return;

    const userMsg = {
      sender: 'user',
      text: q,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatHistory((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const res = await api.simulateWhatsApp(phoneNumber, q);
      const botMsg = {
        sender: 'krishimitra',
        text: res.whatsapp_reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatHistory((prev) => [...prev, botMsg]);
    } catch (err) {
      const errMsg = {
        sender: 'krishimitra',
        text: '⚠️ सर्वर से व्हाट्सएप प्रतिक्रिया प्राप्त करने में त्रुटि। कृपया पुनः प्रयास करें।',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatHistory((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-[#EFEAE2] rounded-3xl shadow-2xl overflow-hidden border border-cream-300 flex flex-col h-[640px]">
        
        {/* WhatsApp Top Bar (WhatsApp Brand Green #075E54) */}
        <div className="bg-[#075E54] text-white p-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-700 border-2 border-emerald-400 flex items-center justify-center font-bold text-sm">
              KM
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-sm leading-tight">KrishiMitra AI Assistant</h4>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              </div>
              <p className="text-[11px] text-emerald-100 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 inline-block"></span>
                Official Meta Cloud API • Online
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* WhatsApp Chat Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[radial-gradient(#d4cdb4_1px,transparent_1px)] [background-size:16px_16px]">
          {chatHistory.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 shadow-sm text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.sender === 'user'
                    ? 'bg-[#D9FDD3] text-slate-900 rounded-tr-none'
                    : 'bg-white text-slate-900 rounded-tl-none border border-slate-200/50'
                }`}
              >
                <div>{msg.text}</div>
                <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-500">
                  <span>{msg.time}</span>
                  {msg.sender === 'user' && (
                    <CheckCheck className="w-3.5 h-3.5 text-sky-600 inline" />
                  )}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white rounded-2xl p-3 shadow-sm text-xs text-slate-500 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                <span>कृषिमित्र टाइप कर रहा है...</span>
              </div>
            </div>
          )}
        </div>

        {/* Viva Quick Query Buttons */}
        <div className="bg-[#F0F2F5] px-3 py-2 border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto text-[11px] no-scrollbar">
          <span className="text-slate-500 font-bold shrink-0">टेस्ट सवाल:</span>
          {[
            'सोयाबीन पीलापन',
            'गेहूं CRI सिंचाई',
            'चना इल्ली उपचार'
          ].map((sample, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(sample)}
              className="px-2.5 py-1 rounded-full bg-white hover:bg-emerald-50 border border-slate-300 text-slate-700 shrink-0 font-medium transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>

        {/* WhatsApp Message Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="bg-[#F0F2F5] p-3 border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="व्हाट्सएप संदेश लिखें..."
            className="flex-1 px-4 py-2.5 rounded-full bg-white border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || loading}
            className="w-10 h-10 rounded-full bg-[#075E54] hover:bg-[#128C7E] disabled:opacity-50 text-white flex items-center justify-center shadow-md transition-all shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
}
