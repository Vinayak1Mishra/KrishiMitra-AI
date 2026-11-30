const API_BASE = '/api';

// Token Management
export const getToken = () => localStorage.getItem('krishimitra_token');
export const setToken = (token) => localStorage.setItem('krishimitra_token', token);
export const removeToken = () => localStorage.removeItem('krishimitra_token');

export const getUser = () => {
  const u = localStorage.getItem('krishimitra_user');
  return u ? JSON.parse(u) : null;
};
export const setUser = (user) => localStorage.setItem('krishimitra_user', JSON.stringify(user));
export const removeUser = () => localStorage.removeItem('krishimitra_user');

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg = data?.detail || data?.message || 'Server request failed';
    throw new Error(errorMsg);
  }

  return data;
}

export const api = {
  // Health
  getHealth: () => request('/health'),

  // Auth
  register: async (userData) => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (res?.access_token) {
      setToken(res.access_token);
      setUser(res.user);
    }
    return res;
  },

  login: async (credentials) => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    if (res?.access_token) {
      setToken(res.access_token);
      setUser(res.user);
    }
    return res;
  },

  getProfile: () => request('/auth/me'),

  updateProfile: async (userData) => {
    const res = await request('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
    if (res) {
      setUser(res);
    }
    return res;
  },

  logout: () => {
    removeToken();
    removeUser();
  },

  // Farm Memory
  getFarms: () => request('/farms'),
  createFarm: (farmData) => request('/farms', { method: 'POST', body: JSON.stringify(farmData) }),
  getFarm: (farmId) => request(`/farms/${farmId}`),
  updateFarm: (farmId, data) => request(`/farms/${farmId}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Soil Profiles
  getSoilProfile: (farmId) => request(`/farms/${farmId}/soil-profile`),
  saveSoilProfile: (farmId, data) => request(`/farms/${farmId}/soil-profile`, { method: 'POST', body: JSON.stringify(data) }),

  // Crop Cycles
  getCrops: (farmId) => request(`/farms/${farmId}/crops`),
  addCrop: (farmId, cropData) => request(`/farms/${farmId}/crops`, { method: 'POST', body: JSON.stringify(cropData) }),
  deleteCrop: (cropId) => request(`/farms/crops/${cropId}`, { method: 'DELETE' }),

  // ML Crop Recommendation
  recommendCrops: (inputData) => request('/crops/recommend', { method: 'POST', body: JSON.stringify(inputData) }),
  getCropModelInfo: () => request('/crops/model-info'),

  // Crop Doctor AI (Disease Detection)
  analyzeDiseaseImage: async (file, cropHint = null) => {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    if (cropHint) formData.append('crop_hint', cropHint);

    const headers = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const res = await fetch(`${API_BASE}/disease/analyze`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.detail || 'Disease analysis request failed');
    }
    return data;
  },

  getDiagnosisHistory: () => request('/disease/history'),
  getSupportedDiseaseClasses: () => request('/disease/classes'),

  // Phase 5: AI Farming Assistant (RAG + Farm Memory)
  sendChatMessage: (message, lang = 'hi', sessionId = 'default-session', farmId = null) =>
    request('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ message, lang, session_id: sessionId, farm_id: farmId }),
    }),
  getChatHistory: (sessionId = 'default-session') =>
    request(`/assistant/history?session_id=${encodeURIComponent(sessionId)}`),
  clearChatHistory: (sessionId = 'default-session') =>
    request(`/assistant/history?session_id=${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    }),
  getSuggestedPrompts: () => request('/assistant/suggested-prompts'),

  // Phase 7: Action Reports & PDF Downloads
  getDiagnosisReportPdfUrl: (diagnosisId) => `${API_BASE}/reports/diagnosis/${diagnosisId}/pdf`,
  getSampleReportPdfUrl: () => `${API_BASE}/reports/sample/pdf`,

  // Phase 8: Yield Predictor, Mandi Rates & Weather
  predictYield: (data) => request('/yield/predict', { method: 'POST', body: JSON.stringify(data) }),
  getMandiPrices: (crop = null, district = null) => {
    const params = new URLSearchParams();
    if (crop) params.append('crop', crop);
    if (district) params.append('district', district);
    const qs = params.toString();
    return request(`/mandi/prices${qs ? `?${qs}` : ''}`);
  },
  getMandiTrends: (crop = 'Soybean', days = 15) =>
    request(`/mandi/trends?crop=${encodeURIComponent(crop)}&days=${days}`),
  getWeatherForecast: (city = 'Indore') =>
    request(`/weather/forecast?city=${encodeURIComponent(city)}`),

  // Phase 9: Meta WhatsApp Cloud API & Simulator
  simulateWhatsApp: (phoneNumber, message) =>
    request('/whatsapp/simulate', {
      method: 'POST',
      body: JSON.stringify({ phone_number: phoneNumber, message }),
    }),
  getWhatsAppStatus: () => request('/whatsapp/status'),

  // Phase 10: Admin Dashboard & Telemetry
  getAdminStats: () => request('/admin/stats'),
  getRecentAdminDiagnoses: (limit = 15) => request(`/admin/recent-diagnoses?limit=${limit}`),

  // Phase 11: Produce & Fruit Detection (YOLOv8 Engine)
  detectProduce: async (formData) => {
    const token = getToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(`${API_BASE}/produce/detect`, {
      method: 'POST',
      headers,
      body: formData,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.detail || data?.message || 'Produce detection failed');
    }
    return data;
  },
  getSupportedProduce: () => request('/produce/supported-crops'),
  getSampleProduce: () => request('/produce/sample'),
};
