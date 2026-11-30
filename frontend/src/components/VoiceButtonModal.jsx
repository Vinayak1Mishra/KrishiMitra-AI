import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Volume2, VolumeX, X, Sparkles, Loader2, 
  ShieldCheck, Send, RotateCcw, AlertCircle, CheckCircle2 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function VoiceButtonModal({ isOpen, onClose }) {
  const { lang } = useLanguage();
  const { user } = useAuth();

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [messages, setMessages] = useState([]); // [{ id, role: 'user'|'assistant', text, sources, timestamp }]
  const [loading, setLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [error, setError] = useState('');
  const [statusText, setStatusText] = useState('');

  const recognitionRef = useRef(null);
  const latestTranscriptRef = useRef('');
  const isProcessingRef = useRef(false);
  const activeUtteranceRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Auto-scroll conversation to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Clean up speech synthesis & recognition on unmount or close
  const cleanupAudio = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      activeUtteranceRef.current = null;
      setIsSpeaking(false);
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {
        // Ignore if already stopped
      }
      setIsListening(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      cleanupAudio();
    }
  }, [isOpen]);

  // Initialize Web Speech API Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = false; // Capture single statement
      recognition.interimResults = true; // Show live interim text
      recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onstart = () => {
        setIsListening(true);
        setError('');
        setStatusText(lang === 'hi' ? '🎙️ आपकी बात सुन रहे हैं... (Listening...)' : '🎙️ Listening to your voice...');
      };

      recognition.onresult = (event) => {
        let interimText = '';
        let finalText = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          if (item.isFinal) {
            finalText += item[0].transcript;
          } else {
            interimText += item[0].transcript;
          }
        }

        const currentText = (finalText || interimText || '').trim();
        if (currentText) {
          setTranscript(currentText);
          latestTranscriptRef.current = currentText;
        }
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition warning/error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setError(lang === 'hi' 
            ? 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र में माइक्रोफ़ोन की अनुमति दें।' 
            : 'Microphone permission denied. Please allow microphone access in your browser settings.');
        } else if (event.error === 'no-speech') {
          setStatusText(lang === 'hi' ? 'कोई आवाज़ सुनाई नहीं दी। कृपया फिर से बोलें।' : 'No speech detected. Please speak again.');
        } else {
          setStatusText('');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        const queryToSubmit = latestTranscriptRef.current.trim();
        
        // AUTOMATIC SUBMIT: If a recognized query exists and not already loading, send it immediately!
        if (queryToSubmit && !isProcessingRef.current) {
          setStatusText(lang === 'hi' ? '✅ आवाज़ पहचान ली गई, उत्तर तैयार हो रहा है...' : '✅ Speech recognized, generating answer...');
          handleProcessQuery(queryToSubmit);
        } else if (!queryToSubmit) {
          setStatusText(lang === 'hi' ? 'बोलने के लिए माइक दबाएं' : 'Click to Speak');
        }
      };

      recognitionRef.current = recognition;
    } else {
      setSpeechSupported(false);
      setStatusText(lang === 'hi' ? 'ब्राउज़र में स्पीच रिकग्निशन समर्थित नहीं है' : 'Speech recognition not supported in browser');
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
    };
  }, [lang]);

  // Main submission handler — sends query to backend AI Assistant
  const handleProcessQuery = async (queryText) => {
    const cleanQuery = (queryText || transcript || latestTranscriptRef.current || '').trim();
    if (!cleanQuery) return;
    if (isProcessingRef.current) return;

    isProcessingRef.current = true;
    setLoading(true);
    setError('');
    setStatusText(lang === 'hi' ? '🌾 KVK कृषि वैज्ञानिक सलाह तैयार हो रही है...' : '🌾 Generating verified KVK advice...');

    // Add user message to conversation list
    const userMsgId = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', text: cleanQuery, timestamp: new Date().toLocaleTimeString() }
    ]);

    // Clear active transcript input box once queued
    setTranscript('');
    latestTranscriptRef.current = '';

    try {
      const res = await api.sendChatMessage(cleanQuery, lang, 'voice-session');
      if (!res || !res.reply) {
        throw new Error(lang === 'hi' ? 'सर्वर से कोई उत्तर प्राप्त नहीं हुआ' : 'Empty response received from assistant');
      }

      const aiReply = res.reply;
      const sources = res.retrieved_sources || [];

      // Add assistant response to conversation list
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: aiReply,
          sources,
          provider: res.provider,
          timestamp: new Date().toLocaleTimeString()
        }
      ]);

      setStatusText(lang === 'hi' ? 'उत्तर आ चुका है (सुनाया जा रहा है)' : 'Response received (reading aloud)');

      // Automatic Text-to-Speech
      speakResponse(aiReply);
    } catch (err) {
      console.error('AI Assistant Query Error:', err);
      const errMsg = err.message || (lang === 'hi' ? 'सर्वर से जवाब नहीं मिला। बैकएंड की जांच करें।' : 'Could not reach server.');
      setError(errMsg);
      setStatusText(lang === 'hi' ? '⚠️ उत्तर प्राप्त करने में त्रुटि' : '⚠️ Error fetching response');
    } finally {
      setLoading(false);
      isProcessingRef.current = false;
    }
  };

  // Toggle Microphone click
  const toggleListening = () => {
    // If browser doesn't have Web Speech API, load sample query
    if (!speechSupported) {
      const sample = lang === 'hi' 
        ? 'चने में इल्ली का इलाज क्या है?' 
        : 'How to control caterpillar/pod borer in gram?';
      setTranscript(sample);
      latestTranscriptRef.current = sample;
      handleProcessQuery(sample);
      return;
    }

    // Stop speaking if currently speaking
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    if (isListening) {
      // User tapped mic to stop speaking manually -> trigger processing
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
      setIsListening(false);
      const queryToSubmit = latestTranscriptRef.current.trim();
      if (queryToSubmit && !isProcessingRef.current) {
        handleProcessQuery(queryToSubmit);
      }
    } else {
      // User tapped mic to start speaking
      setTranscript('');
      latestTranscriptRef.current = '';
      setError('');
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.error('Recognition start error:', e);
        try {
          recognitionRef.current?.abort();
          setTimeout(() => recognitionRef.current?.start(), 150);
        } catch (retryErr) {
          console.error('Recognition restart failed:', retryErr);
        }
      }
    }
  };

  // Hindi & English Natural Text-to-Speech
  const speakResponse = (text) => {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();

    // Clean markdown symbols for natural vocal reading
    const clean = text
      .replace(/[*#_`>📌✅❌🔬📞🐛🌾📷]/g, ' ')
      .replace(/-{3,}/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!clean) return;

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95; // Slightly slower, very clear cadence for farmers
    utterance.pitch = 1.0;

    // Pick Hindi voice if available in browser
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      const targetLang = lang === 'hi' ? 'hi' : 'en';
      const matchedVoice = voices.find(v => v.lang.startsWith(targetLang));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      activeUtteranceRef.current = null;
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      activeUtteranceRef.current = null;
    };

    activeUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      activeUtteranceRef.current = null;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Top Header */}
        <div className="p-5 sm:p-6 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="text-left">
              <h3 className="text-lg sm:text-xl font-bold text-stone-900">
                {lang === 'hi' ? 'कृषिमित्र वॉयस AI सहायक' : 'KrishiMitra Voice AI Assistant'}
              </h3>
              <p className="text-xs text-stone-500 font-medium">
                {lang === 'hi' ? 'हिंदी व अंग्रेजी में बोलकर पूछें • ICAR/KVK प्रमाणित सलाह' : 'Speak in Hindi or English • ICAR/KVK Verified'}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              cleanupAudio();
              onClose();
            }}
            className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conversation Stream Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-stone-50/30">
          {messages.length === 0 && !transcript && !loading && (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
                <Mic className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-bold text-stone-800 text-base">
                  {lang === 'hi' ? 'माइक बटन दबाकर सवाल पूछें' : 'Press Microphone to Ask a Question'}
                </h4>
                <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1">
                  {lang === 'hi'
                    ? 'जैसे: "चने में इल्ली का इलाज क्या है?", "सोयाबीन में पीलापन क्यों है?", "गेहूं में पहली सिंचाई कब करें?"'
                    : 'E.g., "How to treat pod borer in gram?", "Why are soybean leaves yellow?", "Wheat irrigation schedule"'}
                </p>
              </div>

              {/* Sample Quick Chips */}
              <div className="pt-2 flex flex-wrap justify-center gap-2">
                {[
                  lang === 'hi' ? 'चने में इल्ली का इलाज क्या है?' : 'How to treat caterpillar in gram?',
                  lang === 'hi' ? 'सोयाबीन में पीला मोज़ेक वायरस का क्या उपाय है?' : 'How to control yellow mosaic in soybean?',
                  lang === 'hi' ? 'गेहूं में पहली सिंचाई (CRI) कब करें?' : 'When to do 1st wheat irrigation?',
                ].map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setTranscript(q);
                      latestTranscriptRef.current = q;
                      handleProcessQuery(q);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-stone-200 text-xs font-semibold text-stone-800 transition-all shadow-sm hover:border-emerald-300 text-left"
                  >
                    💬 {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Render Multi-turn Conversation Messages */}
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} space-y-1`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[82%] rounded-2xl p-4 text-left shadow-sm ${
                  m.role === 'user'
                    ? 'bg-emerald-700 text-white rounded-br-none'
                    : 'bg-white border border-stone-200 text-stone-900 rounded-bl-none space-y-3'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                    <span className="text-[11px] font-bold text-emerald-800 uppercase flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      {lang === 'hi' ? 'कृषिमित्र AI समाधान' : 'KrishiMitra AI Advice'}
                    </span>
                    <button
                      onClick={() => isSpeaking ? stopSpeaking() : speakResponse(m.text)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold transition-colors"
                      title={isSpeaking ? 'Stop speaking' : 'Read aloud'}
                    >
                      {isSpeaking ? (
                        <><VolumeX className="w-3.5 h-3.5 text-rose-600" /> <span>{lang === 'hi' ? 'रोकें' : 'Stop'}</span></>
                      ) : (
                        <><Volume2 className="w-3.5 h-3.5 text-emerald-700" /> <span>{lang === 'hi' ? 'सुनें' : 'Listen'}</span></>
                      )}
                    </button>
                  </div>
                )}

                <p className="text-sm leading-relaxed whitespace-pre-wrap font-medium">
                  {m.text}
                </p>

                {/* Sources Badges */}
                {m.sources && m.sources.length > 0 && (
                  <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold text-stone-500 uppercase flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      {lang === 'hi' ? 'प्रमाणित:' : 'Source:'}
                    </span>
                    {m.sources.map((s, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-stone-100 text-[10px] text-stone-600 font-medium">
                        {s.source || s.id}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[10px] text-stone-400 px-1">{m.timestamp}</span>
            </div>
          ))}

          {/* Real-time recognized speech preview */}
          {transcript && isListening && (
            <div className="flex flex-col items-end space-y-1 animate-pulse">
              <div className="max-w-[85%] rounded-2xl p-4 bg-emerald-100/70 border border-emerald-300 text-emerald-950 text-left rounded-br-none shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block mb-1">
                  {lang === 'hi' ? '🎙️ पहचाना जा रहा है...' : '🎙️ Recognizing speech...'}
                </span>
                <p className="text-sm font-semibold">"{transcript}"</p>
              </div>
            </div>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-white border border-stone-200 shadow-sm max-w-[80%] animate-fadeIn">
              <Loader2 className="w-5 h-5 text-emerald-600 animate-spin shrink-0 mt-0.5" />
              <div className="text-left text-xs text-stone-600">
                <div className="font-bold text-stone-800">
                  {lang === 'hi' ? 'KVK ज्ञानकोष व खेत मेमोरी विश्लेषण...' : 'Analyzing ICAR/KVK Knowledge & Farm Memory...'}
                </div>
                <div className="text-stone-400 mt-0.5">
                  {lang === 'hi' ? 'सटीक रासायनिक व जैविक उपचार की मात्रा तैयार की जा रही है...' : 'Calculating verified treatment doses...'}
                </div>
              </div>
            </div>
          )}

          {/* Visible Error Display with Retry */}
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-left flex items-start justify-between gap-3 animate-fadeIn">
              <div className="flex items-start gap-2 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">{lang === 'hi' ? 'त्रुटि हुई' : 'Error'}</span>
                  <span>{error}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setError('');
                  if (transcript || latestTranscriptRef.current) {
                    handleProcessQuery(transcript || latestTranscriptRef.current);
                  } else {
                    toggleListening();
                  }
                }}
                className="px-2.5 py-1 bg-white border border-rose-200 hover:bg-rose-100 text-rose-800 rounded-lg text-xs font-bold inline-flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                {lang === 'hi' ? 'पुनः प्रयास' : 'Retry'}
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Interactive Voice / Input Control Console */}
        <div className="p-4 sm:p-5 bg-white border-t border-stone-100 flex flex-col items-center gap-3">
          
          {/* Status Label */}
          <div className="text-xs font-semibold text-stone-600 flex items-center gap-2">
            {isListening && <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping inline-block" />}
            {statusText || (lang === 'hi' ? 'बोलने के लिए माइक दबाएं' : 'Press mic to speak')}
          </div>

          <div className="w-full flex items-center gap-2 sm:gap-3">
            
            {/* Input field for editing / typing if voice slightly misrecognized */}
            <input
              type="text"
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                latestTranscriptRef.current = e.target.value;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleProcessQuery(transcript);
                }
              }}
              placeholder={lang === 'hi' ? 'माइक से बोलें या यहाँ प्रश्न लिखें...' : 'Speak with mic or type question here...'}
              className="flex-1 px-4 py-3 rounded-2xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 text-sm font-medium text-stone-900"
            />

            {/* Manual Submit Button if user edited or paused */}
            {transcript && !isListening && (
              <button
                onClick={() => handleProcessQuery(transcript)}
                disabled={loading}
                className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-300 text-white rounded-2xl font-bold text-xs inline-flex items-center gap-1.5 shadow-sm transition-all"
                title={lang === 'hi' ? 'प्रश्न भेजें' : 'Send Question'}
              >
                <span>{lang === 'hi' ? 'पूछें' : 'Ask'}</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Main Microphone Button */}
            <button
              onClick={toggleListening}
              disabled={loading}
              className={`relative p-3.5 sm:p-4 rounded-2xl flex items-center justify-center shadow-lg transition-all transform active:scale-95 ${
                isListening
                  ? 'bg-rose-500 text-white ring-4 ring-rose-200 animate-pulse'
                  : loading
                    ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
              }`}
              title={isListening ? 'Stop listening' : 'Start speaking'}
            >
              {isListening ? (
                <MicOff className="w-6 h-6 animate-bounce" />
              ) : (
                <Mic className="w-6 h-6" />
              )}
            </button>
          </div>

          {/* Quick Voice Audio Controls if Speaking */}
          {isSpeaking && (
            <div className="w-full flex items-center justify-between px-3 py-1.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900">
              <span className="flex items-center gap-1.5 font-semibold">
                <Volume2 className="w-4 h-4 text-emerald-700 animate-pulse" />
                {lang === 'hi' ? 'उत्तर पढ़कर सुनाया जा रहा है...' : 'Reading answer aloud...'}
              </span>
              <button
                onClick={stopSpeaking}
                className="font-bold text-rose-700 hover:underline inline-flex items-center gap-1"
              >
                <VolumeX className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'आवाज़ रोकें' : 'Stop Audio'}
              </button>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
