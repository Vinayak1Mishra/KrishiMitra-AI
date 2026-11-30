import React, { createContext, useContext, useState, useEffect } from 'react';

const translations = {
  hi: {
    // Brand & Navigation
    brand: 'कृषि मित्र AI',
    tagline: 'आपका निजी AI खेती साथी',
    nav_home: 'होम',
    nav_dashboard: 'किसान डैशबोर्ड',
    nav_scan: 'रोग पहचान',
    nav_advisor: 'फसल सलाहकार',
    nav_assistant: 'AI साथी',
    nav_mandi: 'मंडी भाव',
    nav_weather: 'मौसम',
    nav_reports: 'रिपोर्ट',
    btn_login: 'लॉग इन करें',
    btn_register: 'खाता बनाएं',
    btn_logout: 'लॉग आउट',
    
    // Landing Page
    hero_badge: '🌾 मध्य प्रदेश के किसानों के लिए समर्पित AI तकनीक',
    hero_title_1: 'स्मार्ट खेती। सही पहचान।',
    hero_title_2: 'बेहतर उपज और मुनाफा।',
    hero_subtitle: 'सोयाबीन, गेहूं और चना की फसलों के रोगों की सटीक पहचान, मिट्टी अनुसार खाद सुझाव और व्यक्तिगत खेती मार्गदर्शन - अब सीधे आपकी अपनी भाषा में।',
    btn_get_started: 'मुफ्त शुरुआत करें',
    btn_watch_demo: 'लाइव डेमो देखें',
    stat_farmers: '10,000+ किसान',
    stat_accuracy: '98.4% सटीक रोग पहचान',
    stat_crops: 'सोयाबीन, गेहूं, चना',
    stat_language: '100% शुद्ध हिंदी व इंग्लिश',

    // Feature highlights
    feat_scan_title: '📸 AI पत्ती रोग पहचान',
    feat_scan_desc: 'पत्ती या फल की फोटो खींचकर अपलोड करें, मोबाइल पर तुरंत रोग का नाम, लक्षण और सुरक्षित जैविक व रासायनिक उपचार पाएं।',
    feat_memory_title: '🧠 व्यक्तिगत फार्म मेमोरी',
    feat_memory_desc: 'सिस्टम आपकी जमीन का आकार, मिट्टी का प्रकार और पिछली फसलों को याद रखता है ताकि हर बार वही सवाल न दोहराने पड़ें।',
    feat_voice_title: '🎙️ बोलकर पूछें (Voice Assistant)',
    feat_voice_desc: 'टाइप करने की जरूरत नहीं! माइक बटन दबाकर अपनी भाषा में खेती के सवाल पूछें और आवाज में ही जवाब सुनें।',
    feat_whatsapp_title: '💬 WhatsApp AI साथी',
    feat_whatsapp_desc: 'खेत में रहते हुए सीधे WhatsApp पर फोटो भेजें और instant कृषि वैज्ञानिक जैसी सलाह प्राप्त करें।',

    // Dashboard
    dash_welcome: 'राम-राम किसान भाई',
    dash_overview: 'आपके खेत और फसलों की ताज़ा स्थिति',
    dash_total_land: 'कुल जमीन',
    dash_soil_type: 'मिट्टी प्रकार',
    dash_irrigation: 'सिंचाई साधन',
    dash_active_crops: 'सक्रिय फसलें',
    dash_quick_actions: 'त्वरित सेवाएं (Quick Actions)',
    action_scan: 'पत्ती की जांच करें',
    action_crop_advice: 'फसल बुवाई सलाह',
    action_voice: 'बोलकर सवाल पूछें',
    action_report: 'हेल्थ रिपोर्ट डाउनलोड',
    dash_weather_title: 'आज का स्थानीय मौसम व कृषि सलाह',
    dash_mandi_title: 'इंदौर व आसपास की मंडियों के आज के भाव',
    dash_soil_health_title: 'मिट्टी पोषण संतुलन (NPK & pH)',
    dash_recent_activity: 'हालिया गतिविधियां व जांच इतिहास',

    // Common
    loading: 'कृपया प्रतीक्षा करें...',
    close: 'बंद करें',
  },
  en: {
    // Brand & Navigation
    brand: 'KrishiMitra AI',
    tagline: 'Your Personal AI Farming Companion',
    nav_home: 'Home',
    nav_dashboard: 'Farmer Dashboard',
    nav_scan: 'Crop Doctor',
    nav_advisor: 'Crop Advisor',
    nav_assistant: 'AI Companion',
    nav_mandi: 'Mandi Rates',
    nav_weather: 'Weather',
    nav_reports: 'Reports',
    btn_login: 'Sign In',
    btn_register: 'Create Account',
    btn_logout: 'Logout',

    // Landing Page
    hero_badge: '🌾 Advanced AI Agricultural Technology for Indian Farmers',
    hero_title_1: 'Smart Agriculture. Early Detection.',
    hero_title_2: 'Higher Yield & Better Farming.',
    hero_subtitle: 'Accurate disease detection for Soybean, Wheat, and Gram, personalized soil nutrition recommendations, and evidence-based farming advisory in your preferred language.',
    btn_get_started: 'Get Started Free',
    btn_watch_demo: 'Explore Live Demo',
    stat_farmers: '10,000+ Farmers',
    stat_accuracy: '98.4% Diagnostic Precision',
    stat_crops: 'Soybean, Wheat, Gram',
    stat_language: 'Hindi & English Native',

    // Feature highlights
    feat_scan_title: '📸 AI Crop Disease Diagnosis',
    feat_scan_desc: 'Upload a leaf photograph to instantly diagnose fungal, bacterial, and pest diseases with vetted organic and chemical solutions.',
    feat_memory_title: '🧠 Personal Farm Memory',
    feat_memory_desc: 'Retains your acreage, soil pH, NPK levels, and crop cycle history so you never have to re-explain your farm context.',
    feat_voice_title: '🎙️ Voice Assistant in Hindi',
    feat_voice_desc: 'No typing needed. Speak your farming questions in natural language and receive spoken audio guidance.',
    feat_whatsapp_title: '💬 WhatsApp AI Companion',
    feat_whatsapp_desc: 'Direct WhatsApp integration for leaf photo diagnoses and crop advisories straight from the field.',

    // Dashboard
    dash_welcome: 'Welcome, Farmer',
    dash_overview: 'Live overview of your farm and active crops',
    dash_total_land: 'Total Acreage',
    dash_soil_type: 'Soil Category',
    dash_irrigation: 'Irrigation Access',
    dash_active_crops: 'Active Crops',
    dash_quick_actions: 'Quick Actions',
    action_scan: 'Diagnose Plant Leaf',
    action_crop_advice: 'Smart Crop Advisory',
    action_voice: 'Voice Assistant',
    action_report: 'Download Action Report',
    dash_weather_title: 'Local Weather & Agricultural Alerts',
    dash_mandi_title: 'Today Mandi Price Intelligence',
    dash_soil_health_title: 'Soil Nutrient Balance (NPK & pH)',
    dash_recent_activity: 'Recent Scans & Activity History',

    // Common
    loading: 'Please wait...',
    close: 'Close',
  }
};

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('krishimitra_lang') || 'hi');

  useEffect(() => {
    localStorage.setItem('krishimitra_lang', lang);
  }, [lang]);

  const toggleLang = () => {
    setLang((prev) => (prev === 'hi' ? 'en' : 'hi'));
  };

  const t = (key) => {
    return translations[lang]?.[key] || translations['en']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
