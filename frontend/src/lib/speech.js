import { useCallback, useEffect, useRef, useState } from 'react';

const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
const locale = (lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN');

/** Microphone input. Calls onResult once with the final words. */
export function useListening(lang, onResult) {
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [problem, setProblem] = useState(null); // 'blocked' | 'silent' | 'failed'
  const rec = useRef(null);
  const callback = useRef(onResult);
  callback.current = onResult;

  const stop = useCallback(() => rec.current?.stop(), []);

  const start = useCallback(() => {
    if (!Recognition || rec.current) return;
    stopSpeaking();
    const r = new Recognition();
    let words = '';
    r.lang = locale(lang);
    r.interimResults = true;
    r.onresult = (e) => {
      words = Array.from(e.results, (x) => x[0].transcript).join('').trim();
      setHeard(words);
    };
    r.onerror = (e) => {
      if (e.error !== 'aborted') setProblem(e.error === 'not-allowed' ? 'blocked' : e.error === 'no-speech' ? 'silent' : 'failed');
    };
    r.onend = () => {
      const cancelled = rec.current !== r;
      if (!cancelled) rec.current = null;
      setListening(false);
      setHeard('');
      if (words && !cancelled) callback.current(words);
    };
    rec.current = r;
    setProblem(null);
    setHeard('');
    setListening(true);
    r.start();
  }, [lang]);

  useEffect(() => () => {
    const r = rec.current;
    rec.current = null;
    r?.abort();
  }, [lang]);

  return { supported: !!Recognition, listening, heard, problem, start, stop };
}

export const stopSpeaking = () => canSpeak && window.speechSynthesis.cancel();

/** Reads text aloud. `speaking` holds the id being read. */
export function useSpeaking(lang) {
  const [speaking, setSpeaking] = useState(null);
  const speak = useCallback((id, text) => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[*#`_]/g, '').replace(/^- /gm, ''));
    u.lang = locale(lang);
    u.rate = 0.95;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(lang));
    if (voice) u.voice = voice;
    const done = () => setSpeaking((s) => (s === id ? null : s));
    u.onend = done;
    u.onerror = done;
    setSpeaking(id);
    window.speechSynthesis.speak(u);
  }, [lang]);
  const stop = useCallback(() => { stopSpeaking(); setSpeaking(null); }, []);
  useEffect(() => stop, [stop]);
  return { supported: canSpeak, speaking, speak, stop };
}
