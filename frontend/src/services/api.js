import { storage } from '../lib/storage.js';

// Same domain by default. Set VITE_API_URL only if the backend is hosted somewhere else.
const API_BASE = `${import.meta.env.VITE_API_URL || ''}/api`;
const TOKEN = 'krishimitra_token';

export const session = {
  token: () => storage.get(TOKEN),
  save: (token) => storage.set(TOKEN, token),
  clear: () => storage.remove(TOKEN),
};

const say = (hi, en) => (document.documentElement.lang === 'en' ? en : hi);

// Errors a farmer can meet, in Hindi. Anything else shows the server's own message.
const HINDI = {
  'Incorrect email or password.': 'ईमेल या पासवर्ड सही नहीं है।',
  'A farmer account with this email already exists.': 'इस ईमेल से खाता पहले से बना है। लॉग इन करें।',
  'A farmer account with this phone number already exists.': 'इस मोबाइल नंबर से खाता पहले से बना है।',
  'New accounts are off on this demo site. Please use the demo farm instead.': 'इस डेमो साइट पर नए खाते बंद हैं। कृपया डेमो खेत खोलें।',
  'Please upload a JPG, PNG or WebP photo.': 'JPG, PNG या WebP फोटो चुनें।',
  'This photo could not be opened. Choose a JPG, PNG or WebP photo.': 'यह फोटो खुल नहीं रही है। JPG, PNG या WebP फोटो चुनें।',
};

function errorText(status, data) {
  const detail = data?.detail;
  if (Array.isArray(detail)) {
    const field = detail[0]?.loc?.at(-1);
    return say(`"${field}" की जानकारी जांचें और फिर भेजें।`, `Check "${field}": ${detail[0]?.msg}.`);
  }
  if (typeof detail === 'string') return say(HINDI[detail] || detail, detail);
  if (status === 413) return say('फोटो बहुत बड़ी है। छोटी फोटो चुनें।', 'The photo is too large. Choose a smaller one.');
  return say('सर्वर से जवाब नहीं मिला। थोड़ी देर में फिर कोशिश करें।', 'The server did not respond. Try again in a moment.');
}

async function call(path, { method = 'GET', body, as = 'json' } = {}) {
  const token = session.token();
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch {
    throw Object.assign(new Error(say('इंटरनेट जांचें और फिर कोशिश करें।', 'Check your internet connection and try again.')), { status: 0 });
  }
  if (res.ok && as === 'blob') return res.blob();
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw Object.assign(new Error(errorText(res.status, data)), { status: res.status });
  return data;
}

const query = (params) => new URLSearchParams(params).toString();

function photoForm(file, cropHint) {
  const form = new FormData();
  form.append('file', file, 'photo.jpg');
  form.append('crop_hint', cropHint);
  return form;
}

export const api = {
  // Account
  login: (data) => call('/auth/login', { method: 'POST', body: data }),
  loginDemo: () => call('/auth/demo', { method: 'POST' }),
  register: (data) => call('/auth/register', { method: 'POST', body: data }),
  getProfile: () => call('/auth/me'),

  // Farm
  getFarms: () => call('/farms'),
  createFarm: (data) => call('/farms', { method: 'POST', body: data }),
  updateFarm: (id, data) => call(`/farms/${id}`, { method: 'PUT', body: data }),
  getSoil: (id) => call(`/farms/${id}/soil-profile`).catch((e) => { if (e.status === 404) return null; throw e; }),
  saveSoil: (id, data) => call(`/farms/${id}/soil-profile`, { method: 'POST', body: { farm_id: id, ...data } }),
  getCrops: (id) => call(`/farms/${id}/crops`),
  addCrop: (id, data) => call(`/farms/${id}/crops`, { method: 'POST', body: { farm_id: id, ...data } }),
  deleteCrop: (id) => call(`/farms/crops/${id}`, { method: 'DELETE' }),

  // Advice
  recommendCrops: (data) => call('/crops/recommend', { method: 'POST', body: data }),
  predictYield: (data) => call('/yield/predict', { method: 'POST', body: data }),
  getMandiPrices: () => call('/mandi/prices'),
  getMandiTrends: (crop, days = 15) => call(`/mandi/trends?${query({ crop, days })}`),
  getWeather: (city) => call(`/weather/forecast?${query({ city })}`),

  // Photos
  analyzeLeaf: (file, crop) => call('/disease/analyze', { method: 'POST', body: photoForm(file, crop) }),
  getLeafHistory: () => call('/disease/history'),
  countProduce: (file, crop) => call('/produce/detect', { method: 'POST', body: photoForm(file, crop) }),
  leafReport: (result, lang) => call(`/reports/diagnosis/pdf?lang=${lang}`, { method: 'POST', body: result, as: 'blob' }),

  // Assistant
  sendChatMessage: (message, lang, sessionId) => call('/assistant/chat', { method: 'POST', body: { message, lang, session_id: sessionId } }),
  getChatHistory: (sessionId) => call(`/assistant/history?${query({ session_id: sessionId })}`),
  clearChatHistory: (sessionId) => call(`/assistant/history?${query({ session_id: sessionId })}`, { method: 'DELETE' }),
  simulateWhatsApp: (message) => call('/whatsapp/simulate', { method: 'POST', body: { message } }),

  // System
  getStats: () => call('/admin/stats'),
  getRecentChecks: () => call('/admin/recent-diagnoses?limit=10'),
};
