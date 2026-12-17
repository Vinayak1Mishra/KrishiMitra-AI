import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { storage } from '../lib/storage.js';
import { useAuth } from './AuthContext.jsx';
import { useLanguage } from './LanguageContext.jsx';

const ChatContext = createContext(null);

// Each browser gets its own conversation id, so visitors never see each other's chat
function sessionId() {
  let id = storage.get('krishimitra_chat');
  if (!id) {
    id = globalThis.crypto?.randomUUID?.() || `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    storage.set('krishimitra_chat', id);
  }
  return id;
}

/** One conversation shared by the assistant page and the voice panel. */
export function ChatProvider({ children }) {
  const { lang } = useLanguage();
  const { user, checking } = useAuth();
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const id = useRef(null);
  if (!id.current) id.current = sessionId();

  useEffect(() => {
    if (checking) return undefined;
    let live = true;
    api.getChatHistory(id.current)
      .then((r) => live && setMessages(r.messages.map((m) => ({ role: m.sender, text: m.text }))))
      .catch(() => {});
    return () => { live = false; };
  }, [user?.id, checking]);

  const send = useCallback(async (text) => {
    const question = text.trim();
    if (!question || busyRef.current) return null;
    busyRef.current = true;
    setBusy(true);
    setMessages((m) => [...m.filter((x) => !x.failed), { role: 'user', text: question }]);
    try {
      const r = await api.sendChatMessage(question, lang, id.current);
      setMessages((m) => [...m, { role: 'assistant', text: r.reply, sources: r.retrieved_sources }]);
      return r.reply;
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', text: err.message, failed: question }]);
      return null;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [lang]);

  const clear = useCallback(() => {
    setMessages([]);
    api.clearChatHistory(id.current).catch(() => {});
  }, []);

  const value = useMemo(() => ({ messages, busy, send, clear }), [messages, busy, send, clear]);
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export const useChat = () => useContext(ChatContext);
