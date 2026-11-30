import React from 'react';
import { 
  Sprout, Camera, Brain, Mic, MessageSquare, TrendingUp, CloudSun, 
  ShieldCheck, ArrowRight, CheckCircle2, ChevronRight, Activity, MapPin 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function LandingPage({ onGoDashboard, onOpenVoice }) {
  const { lang, t } = useLanguage();
  const { isAuthenticated, openAuth } = useAuth();

  const handleStart = () => {
    if (isAuthenticated) {
      onGoDashboard();
    } else {
      openAuth('register');
    }
  };

  return (
    <div className="space-y-24 pb-16">
      
      {/* =====================================================================
          HERO SECTION
         ===================================================================== */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        {/* Subtle Decorative Background Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-leaf-200/40 rounded-full blur-3xl -z-10 pointer-events-none"></div>
        <div className="absolute top-1/3 right-10 w-80 h-80 bg-amberGold-400/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          
          {/* Top Location / Credibility Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-cream-300 shadow-soft text-forest-900 text-xs sm:text-sm font-bold tracking-wide animate-fadeIn">
            <span className="w-2.5 h-2.5 rounded-full bg-leaf-500 animate-ping"></span>
            <span>{t('hero_badge')}</span>
          </div>

          {/* Master Headline */}
          <div className="max-w-4xl mx-auto space-y-4">
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-forest-950 tracking-tight leading-[1.15]">
              {t('hero_title_1')} <br />
              <span className="bg-gradient-to-r from-forest-800 via-leaf-500 to-forest-900 bg-clip-text text-transparent">
                {t('hero_title_2')}
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-700 max-w-2xl mx-auto font-normal leading-relaxed">
              {t('hero_subtitle')}
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <button
              onClick={handleStart}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-forest-900 hover:bg-forest-800 text-white font-bold text-base shadow-soft hover:shadow-glow transition-all flex items-center justify-center gap-2.5 group"
            >
              <span>{t('btn_get_started')}</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={onGoDashboard}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white hover:bg-cream-200 border border-cream-300 text-forest-950 font-bold text-base shadow-soft transition-all flex items-center justify-center gap-2"
            >
              <Activity className="w-5 h-5 text-leaf-500" />
              <span>{lang === 'hi' ? 'किसान डैशबोर्ड देखें' : 'Open Farmer Dashboard'}</span>
            </button>

            <button
              onClick={onOpenVoice}
              className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-leaf-100 hover:bg-leaf-200 border border-leaf-300 text-forest-900 font-bold text-base transition-all flex items-center justify-center gap-2"
            >
              <Mic className="w-5 h-5 text-forest-800 animate-pulse" />
              <span>{lang === 'hi' ? 'बोलकर पूछें' : 'Voice Assistant'}</span>
            </button>
          </div>

          {/* High-Impact Proof Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto pt-12">
            {[
              { val: '10,000+', label: t('stat_farmers'), icon: '👨‍🌾' },
              { val: '98.4%', label: t('stat_accuracy'), icon: '🎯' },
              { val: 'MP Focus', label: t('stat_crops'), icon: '🌱' },
              { val: '24/7', label: t('stat_language'), icon: '🗣️' },
            ].map((stat, i) => (
              <div 
                key={i} 
                className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl border border-cream-300 shadow-soft text-center space-y-1 hover:-translate-y-1 transition-transform"
              >
                <span className="text-2xl block mb-1">{stat.icon}</span>
                <span className="text-2xl sm:text-3xl font-extrabold text-forest-950 block">{stat.val}</span>
                <span className="text-xs text-earth-600 font-semibold">{stat.label}</span>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* =====================================================================
          CORE PILLARS (FEATURES GRID)
         ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs uppercase font-extrabold tracking-widest text-leaf-500">
            {lang === 'hi' ? 'क्रांतिकारी विशेषताएं' : 'Core Capabilities'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-forest-950">
            {lang === 'hi' ? 'एक ही जगह संपूर्ण डिजिटल कृषि समाधान' : 'Everything a Modern Farmer Needs'}
          </h2>
          <p className="text-sm text-slate-600">
            {lang === 'hi'
              ? 'कृषि वैज्ञानिक ज्ञान, कंप्यूटर विज़न और स्थानीय फार्म मेमोरी का संगम।'
              : 'Combining cutting-edge computer vision, LLM reasoning, and personal agronomy data.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          
          {/* Card 1: Leaf Disease Diagnostic */}
          <div className="bg-white p-8 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg transition-all space-y-4 group">
            <div className="w-14 h-14 rounded-2xl bg-leaf-100 flex items-center justify-center text-forest-900 group-hover:scale-110 transition-transform">
              <Camera className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-forest-950">
              {t('feat_scan_title')}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t('feat_scan_desc')}
            </p>
            <div className="pt-2 flex items-center gap-1.5 text-xs font-bold text-leaf-500">
              <span>MobileNetV2 & EfficientNet-B0</span>
            </div>
          </div>

          {/* Card 2: Personal Farm Memory */}
          <div className="bg-white p-8 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg transition-all space-y-4 group">
            <div className="w-14 h-14 rounded-2xl bg-amberGold-300/20 flex items-center justify-center text-amberGold-500 group-hover:scale-110 transition-transform">
              <Brain className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-forest-950">
              {t('feat_memory_title')}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t('feat_memory_desc')}
            </p>
            <div className="pt-2 flex items-center gap-1.5 text-xs font-bold text-amberGold-500">
              <span>MongoDB Memory Engine</span>
            </div>
          </div>

          {/* Card 3: Hindi Voice Assistant */}
          <div className="bg-white p-8 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg transition-all space-y-4 group">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-800 group-hover:scale-110 transition-transform">
              <Mic className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-forest-950">
              {t('feat_voice_title')}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t('feat_voice_desc')}
            </p>
            <div className="pt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <span>Web Speech API & Text-to-Speech</span>
            </div>
          </div>

          {/* Card 4: WhatsApp Integration */}
          <div className="bg-white p-8 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg transition-all space-y-4 group">
            <div className="w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center text-green-700 group-hover:scale-110 transition-transform">
              <MessageSquare className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-forest-950">
              {t('feat_whatsapp_title')}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t('feat_whatsapp_desc')}
            </p>
            <div className="pt-2 flex items-center gap-1.5 text-xs font-bold text-green-700">
              <span>Official Meta WhatsApp Cloud API</span>
            </div>
          </div>

          {/* Card 5: Mandi Price Intelligence */}
          <div className="bg-white p-8 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg transition-all space-y-4 group">
            <div className="w-14 h-14 rounded-2xl bg-sky-100 flex items-center justify-center text-sky-800 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-forest-950">
              {lang === 'hi' ? '📈 लाइव मंडी भाव' : 'Live Mandi Intelligence'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'hi'
                ? 'इंदौर, उज्जैन और देवास मंडियों के सोयाबीन, गेहूं और चना के सटीक ताजा भाव और पिछले 7 दिनों का रुझान।'
                : 'Real-time commodity market prices across Madhya Pradesh mandis with historical trend analytics.'}
            </p>
            <div className="pt-2 flex items-center gap-1.5 text-xs font-bold text-sky-800">
              <span>AGMARKNET & e-NAM Verified</span>
            </div>
          </div>

          {/* Card 6: Hyperlocal Weather & Advisory */}
          <div className="bg-white p-8 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg transition-all space-y-4 group">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 group-hover:scale-110 transition-transform">
              <CloudSun className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-forest-950">
              {lang === 'hi' ? '🌦️ मौसम अनुसार खेती सलाह' : 'Weather-Driven Farming'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'hi'
                ? 'बारिश, नमी और तापमान का पूर्वानुमान देखकर स्प्रे, बुवाई और सिंचाई के लिए सही समय की चेतावनी।'
                : 'Actionable spray timing, sowing alerts, and humidity management tailored to your pin-code.'}
            </p>
            <div className="pt-2 flex items-center gap-1.5 text-xs font-bold text-amber-800">
              <span>Local IMD Weather Feeds</span>
            </div>
          </div>

        </div>
      </section>

      {/* =====================================================================
          HOW IT WORKS (3 SIMPLE STEPS)
         ===================================================================== */}
      <section className="bg-forest-900 text-white rounded-[2.5rem] max-w-7xl mx-auto px-6 lg:px-16 py-16 lg:py-20 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-leaf-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs uppercase font-extrabold tracking-widest text-leaf-400">
              {lang === 'hi' ? 'आसान प्रक्रिया' : 'Simple 3-Step Workflow'}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black">
              {lang === 'hi' ? 'खेत से फोन तक: कैसे काम करता है?' : 'How KrishiMitra AI Works'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: lang === 'hi' ? 'पत्ती या फसल की फोटो लें' : 'Upload Plant Photo',
                desc: lang === 'hi' ? 'अपने मोबाइल से प्रभावित पत्ती, तने या फल की साफ फोटो खींचें।' : 'Take a photo of the affected leaf or crop using any smartphone.'
              },
              {
                step: '02',
                title: lang === 'hi' ? 'AI तुरंत रोग व लक्षण जांचे' : 'AI Multi-Model Diagnostics',
                desc: lang === 'hi' ? 'डीप लर्निंग मॉडल रोग की गंभीरता और पहचान सेकंडों में पूरा करता है।' : 'Deep CNN assesses disease signature, confidence score, and severity.'
              },
              {
                step: '03',
                title: lang === 'hi' ? 'प्रमाणित इलाज व PDF रिपोर्ट' : 'Verified Treatment & PDF',
                desc: lang === 'hi' ? 'जैविक व रासायनिक उपाय प्राप्त करें और व्यक्तिगत PDF रिपोर्ट सहेजें।' : 'Receive vetted dosages, preventive steps, and professional action PDF.'
              }
            ].map((step, idx) => (
              <div key={idx} className="bg-white/10 backdrop-blur-md p-8 rounded-3xl border border-white/15 space-y-3">
                <span className="text-3xl font-black text-leaf-400 block">{step.step}</span>
                <h4 className="text-xl font-bold">{step.title}</h4>
                <p className="text-sm text-leaf-100/80 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CALL TO ACTION BANNER
         ===================================================================== */}
      <section className="max-w-5xl mx-auto px-4 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-leaf-100 flex items-center justify-center mx-auto">
          <Sprout className="w-8 h-8 text-forest-900" />
        </div>
        <h2 className="text-3xl sm:text-4xl font-black text-forest-950">
          {lang === 'hi' ? 'आज ही अपनी खेती को AI शक्ति दें' : 'Empower Your Farm With AI Today'}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
          {lang === 'hi' 
            ? 'निःशुल्क पंजीकरण करें, अपनी पर्सनल फार्म मेमोरी सक्रिय करें और बेहतर पैदावार का अनुभव लें।'
            : 'Register for free, activate your Personal Farm Memory, and experience smart agriculture.'}
        </p>
        <div className="pt-2">
          <button
            onClick={handleStart}
            className="px-10 py-4 rounded-2xl bg-forest-900 hover:bg-forest-800 text-white font-bold text-base shadow-soft hover:shadow-glow transition-all inline-flex items-center gap-2"
          >
            <span>{t('btn_get_started')}</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>

    </div>
  );
}
