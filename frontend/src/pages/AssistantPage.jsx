import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Mic, MicOff, Volume2, VolumeX, Sparkles, RefreshCw, 
  Trash2, Copy, Check, Info, Bot, User as UserIcon, HelpCircle, 
  Leaf, ShieldCheck, ArrowRight, CornerDownLeft 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function AssistantPage() {
  const { lang, t } = useLanguage();
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestedPrompts, setSuggestedPrompts] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [farmMemoryInfo, setFarmMemoryInfo] = useState(null);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const sessionId = useRef(`session-${Date.now()}`).current;

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Load suggested prompts and chat history
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const promptsRes = await api.getSuggestedPrompts();
        if (promptsRes) {
          setSuggestedPrompts(lang === 'hi' ? promptsRes.prompts_hi : promptsRes.prompts_en);
        }
      } catch (e) {
        console.warn('Prompts fetch fallback:', e);
      }

      // Fetch user's farm profile for display banner
      try {
        const farms = await api.getFarms();
        if (farms && farms.length > 0) {
          const farm = farms[0];
          setFarmMemoryInfo({
            village: farm.location_village || user?.village || 'Sanwer',
            district: farm.location_district || user?.district || 'Indore',
            acres: farm.total_land_area || 4.5,
            soil: farm.soil_type || 'काली कपास मिट्टी (Black Soil)',
          });
        }
      } catch (e) {
        setFarmMemoryInfo({
          village: user?.village || 'सांवेर',
          district: user?.district || 'इंदौर',
          acres: 4.5,
          soil: 'गहरी काली मिट्टी (Deep Black Soil)',
        });
      }

      // Load existing history
      try {
        const histRes = await api.getChatHistory(sessionId);
        if (histRes?.messages && histRes.messages.length > 0) {
          setMessages(histRes.messages);
        }
      } catch (e) {
        // No prior messages
      }
    };

    fetchInitialData();
  }, [lang, user]);

  // Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsRecording(false);
      };

      recognition.onerror = () => {
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    }
  }, [lang]);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      alert(lang === 'hi' ? 'आपके ब्राउज़र में वॉइस इनपुट समर्थित नहीं है।' : 'Voice recognition not supported in this browser.');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsRecording(true);
      } catch (err) {
        setIsRecording(false);
      }
    }
  };

  // Text to Speech playback
  const handleSpeak = (text, index) => {
    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis not supported');
      return;
    }

    if (speakingIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }

    window.speechSynthesis.cancel();
    // Clean markdown symbols for cleaner speech
    const cleanText = text.replace(/[*#_`>]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;

    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);

    setSpeakingIndex(index);
    window.speechSynthesis.speak(utterance);
  };

  // Send message
  const handleSendMessage = async (textToSend = null) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || loading) return;

    // Append user message immediately
    const userMsg = {
      sender: 'user',
      text: query,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const res = await api.sendChatMessage(query, lang, sessionId);
      const assistantMsg = {
        sender: 'assistant',
        text: res.reply,
        provider: res.provider,
        sources: res.retrieved_sources || [],
        farm_memory_active: res.farm_memory_active,
        created_at: res.created_at || new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorMsg = {
        sender: 'assistant',
        text: lang === 'hi'
          ? 'माफ़ कीजिए, सर्वर से संपर्क नहीं हो पाया। कृपया पुनः प्रयास करें।'
          : 'Sorry, could not connect to server. Please try again.',
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  // Clear chat history
  const handleClearHistory = async () => {
    if (window.confirm(lang === 'hi' ? 'क्या आप बातचीत मिटाना चाहते हैं?' : 'Clear conversation history?')) {
      try {
        await api.clearChatHistory(sessionId);
        setMessages([]);
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        setSpeakingIndex(null);
      } catch (e) {
        setMessages([]);
      }
    }
  };

  // Copy message
  const handleCopy = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fadeIn">
      
      {/* =====================================================================
          HEADER & FARM MEMORY STATUS BANNER
         ===================================================================== */}
      <div className="bg-gradient-to-r from-forest-900 via-forest-800 to-forest-950 text-white rounded-3xl p-6 shadow-soft-lg flex flex-col md:flex-row md:items-center justify-between gap-4 border border-leaf-500/20">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-leaf-500/20 border border-leaf-400/40 flex items-center justify-center text-leaf-300 shadow-glow">
            <Bot className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black tracking-tight">
                {lang === 'hi' ? 'कृषिमित्र AI सहायक' : 'KrishiMitra AI Assistant'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-leaf-500/20 text-leaf-300 border border-leaf-400/30">
                RAG + Farm Memory
              </span>
            </div>
            <p className="text-xs text-cream-200 mt-0.5">
              {lang === 'hi' 
                ? 'मध्य प्रदेश किसानों हेतु ICAR एवं KVK प्रमाणित व्यक्तिगत कृषि सलाहकार'
                : 'ICAR & KVK Verified Personal Agricultural Advisory for MP Farmers'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {farmMemoryInfo && (
            <div className="hidden sm:flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-2xl border border-white/10 text-xs">
              <Leaf className="w-4 h-4 text-leaf-300" />
              <span>
                {farmMemoryInfo.village}, {farmMemoryInfo.district} ({farmMemoryInfo.acres} एकड़)
              </span>
            </div>
          )}

          {messages.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-rose-500/20 border border-white/10 text-xs font-semibold hover:text-rose-200 transition-colors"
              title="बातचीत साफ़ करें"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'साफ़ करें' : 'Clear'}</span>
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          MAIN CONVERSATION AREA
         ===================================================================== */}
      <div className="bg-white rounded-3xl border border-cream-300 shadow-soft overflow-hidden flex flex-col h-[650px]">
        
        {/* Messages Scrollable Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-cream-50/50">
          
          {/* Welcome Screen when Empty */}
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-12 space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-forest-900 text-leaf-400 flex items-center justify-center shadow-soft-lg">
                <Sparkles className="w-8 h-8 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-extrabold text-forest-950">
                  {lang === 'hi' ? 'राम-राम किसान भाई! मैं आपकी क्या सहायता करूँ?' : 'Welcome! How can I assist your farm today?'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {lang === 'hi' 
                    ? 'आप बोलकर या लिखकर सोयाबीन, गेहूं, चना, खाद-उर्वरक या सरकारी योजनाओं के बारे में पूछ सकते हैं। मुझे आपके खेत की मिट्टी और फसलों की जानकारी है।' 
                    : 'Ask questions about soybean, wheat, gram, fertilizer dosages, or government schemes. Your farm memory is connected.'}
                </p>
              </div>

              {/* Starter Prompt Chips */}
              <div className="w-full space-y-2 pt-2">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider text-left">
                  {lang === 'hi' ? 'सुझाए गए प्रश्न:' : 'Suggested Questions:'}
                </p>
                <div className="flex flex-col gap-2">
                  {suggestedPrompts.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleSendMessage(p.text)}
                      className="text-left p-3.5 rounded-2xl bg-white hover:bg-cream-100 border border-cream-300 text-xs sm:text-sm font-semibold text-forest-950 flex items-center justify-between group transition-all shadow-sm hover:shadow-soft"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="px-2 py-0.5 rounded-md bg-leaf-100 text-forest-900 text-[10px] font-bold">
                          {p.crop}
                        </span>
                        {p.text}
                      </span>
                      <ArrowRight className="w-4 h-4 text-leaf-600 group-hover:translate-x-1 transition-transform" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Conversation Messages */}
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 sm:gap-4 ${
                msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 text-sm font-bold shadow-soft ${
                  msg.sender === 'user'
                    ? 'bg-forest-900 text-white'
                    : 'bg-leaf-500 text-forest-950'
                }`}
              >
                {msg.sender === 'user' ? <UserIcon className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>

              {/* Message Bubble Card */}
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-3xl p-5 shadow-soft space-y-3 ${
                  msg.sender === 'user'
                    ? 'bg-forest-900 text-white rounded-tr-none'
                    : 'bg-white border border-cream-300 text-slate-800 rounded-tl-none'
                }`}
              >
                {/* Header (Assistant Meta) */}
                {msg.sender === 'assistant' && (
                  <div className="flex items-center justify-between border-b border-cream-200 pb-2 text-[11px] text-slate-500">
                    <span className="font-bold text-forest-950 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-leaf-500" />
                      KrishiMitra AI
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSpeak(msg.text, idx)}
                        className={`p-1.5 rounded-lg hover:bg-cream-100 transition-colors ${
                          speakingIndex === idx ? 'text-leaf-600 animate-pulse' : 'text-slate-500'
                        }`}
                        title="बोलकर सुनें (Text to Speech)"
                      >
                        {speakingIndex === idx ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleCopy(msg.text, idx)}
                        className="p-1.5 rounded-lg hover:bg-cream-100 text-slate-500 transition-colors"
                        title="कॉपी करें"
                      >
                        {copiedIndex === idx ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Message Body (Markdown formatted) */}
                <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans">
                  {msg.text}
                </div>

                {/* RAG Sources Reference Badge */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="pt-2 border-t border-cream-200 space-y-1">
                    <p className="text-[10px] font-bold text-forest-950 uppercase tracking-wider flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-leaf-600" />
                      {lang === 'hi' ? 'सत्यापित कृषि संदर्भ (RAG Verified):' : 'Verified ICAR/KVK Sources:'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.sources.map((s, si) => (
                        <span
                          key={si}
                          className="px-2 py-0.5 rounded-lg bg-cream-100 border border-cream-300 text-[10px] text-slate-700"
                        >
                          {s.title} ({s.source})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-leaf-500 text-forest-950 flex items-center justify-center flex-shrink-0 animate-pulse">
                <Bot className="w-5 h-5" />
              </div>
              <div className="bg-white border border-cream-300 rounded-3xl rounded-tl-none p-4 shadow-soft flex items-center gap-3">
                <RefreshCw className="w-4 h-4 text-leaf-500 animate-spin" />
                <span className="text-xs font-semibold text-slate-600">
                  {lang === 'hi' ? 'खेत मेमोरी और KVK डाटाबेस से सलाह तैयार हो रही है...' : 'Synthesizing verified KVK advisory...'}
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* =====================================================================
            BOTTOM INPUT & CONTROLS BAR
           ===================================================================== */}
        <div className="p-4 bg-white border-t border-cream-300 space-y-3">
          
          {/* Quick Prompt Pills when chatting */}
          {messages.length > 0 && suggestedPrompts.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
              <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap">
                {lang === 'hi' ? 'त्वरित सवाल:' : 'Quick:'}
              </span>
              {suggestedPrompts.slice(0, 3).map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleSendMessage(p.text)}
                  className="px-3 py-1 rounded-full bg-cream-100 hover:bg-cream-200 border border-cream-300 text-slate-700 whitespace-nowrap text-xs transition-colors"
                >
                  {p.text}
                </button>
              ))}
            </div>
          )}

          {/* Input Box & Actions */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            {/* Voice Input Button */}
            <button
              type="button"
              onClick={toggleRecording}
              className={`p-3 rounded-2xl border transition-all ${
                isRecording
                  ? 'bg-rose-500 text-white border-rose-600 animate-pulse'
                  : 'bg-cream-100 hover:bg-cream-200 text-forest-900 border-cream-300'
              }`}
              title={isRecording ? 'बोलना बंद करें' : 'माइक से बोलें'}
            >
              {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* Text Input */}
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={
                isRecording
                  ? (lang === 'hi' ? 'सुन रहा हूँ, बोलिए...' : 'Listening, please speak...')
                  : (lang === 'hi' ? 'खेती, बीमारी, सिंचाई या खाद के बारे में पूछें...' : 'Ask about crops, diseases, irrigation, or fertilizers...')
              }
              className="flex-1 px-4 py-3.5 rounded-2xl bg-cream-50 border border-cream-300 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-500 focus:bg-white transition-all placeholder:text-slate-400"
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={!inputMessage.trim() || loading}
              className="px-5 py-3.5 rounded-2xl bg-forest-900 hover:bg-forest-800 disabled:opacity-50 text-white font-bold flex items-center gap-2 shadow-soft hover:shadow-soft-lg transition-all"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline text-xs">{lang === 'hi' ? 'पूछें' : 'Send'}</span>
            </button>
          </form>

        </div>

      </div>

    </div>
  );
}
