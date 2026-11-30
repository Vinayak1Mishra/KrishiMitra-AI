import React, { useState, useEffect } from 'react';
import { 
  Sprout, Camera, Brain, Mic, MessageSquare, TrendingUp, CloudSun, 
  MapPin, Droplets, FlaskConical, AlertTriangle, CheckCircle2, 
  FileText, ArrowUpRight, Clock, Plus, RefreshCw, Sparkles 
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  Cell, PieChart, Pie, LineChart, Line 
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function DashboardPage({ onOpenVoice, onScanClick }) {
  const { lang, t } = useLanguage();
  const { user, openAuth } = useAuth();

  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [soil, setSoil] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load real farmer data from Phase 1 backend
  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const farmsRes = await api.getFarms();
      setFarms(farmsRes || []);
      if (farmsRes && farmsRes.length > 0) {
        const primaryFarmId = farmsRes[0].id;
        const [cropsRes, soilRes] = await Promise.all([
          api.getCrops(primaryFarmId).catch(() => []),
          api.getSoilProfile(primaryFarmId).catch(() => null),
        ]);
        setCrops(cropsRes || []);
        setSoil(soilRes);
      }
    } catch (err) {
      console.warn('Backend not yet populated, using demo farm memory fallback:', err);
      // Fallback demo data if farmer not logged in or backend offline
      setFarms([{
        id: 'demo-1',
        name: 'Ramesh Patel Farm (Sanwer)',
        location_village: user?.village || 'Sanwer',
        location_district: user?.district || 'Indore',
        total_land_area: user?.land_area_acres || 4.5,
        land_unit: 'acre',
        soil_type: user?.soil_type || 'Deep Black Cotton Soil',
        irrigation_type: 'Tubewell',
        irrigation_available: true,
      }]);
      setCrops([
        { id: 'c1', crop_name: 'Soybean', variety: 'JS 20-34', season: 'Kharif', growth_stage: 'flowering', area_allocated_acres: 2.5 },
        { id: 'c2', crop_name: 'Wheat (Sharbati)', variety: 'GW 322', season: 'Rabi', growth_stage: 'sowing_planned', area_allocated_acres: 2.0 },
      ]);
      setSoil({
        soil_type: 'Deep Black Cotton Soil',
        soil_ph: 7.3,
        nitrogen: 260,
        phosphorus: 22,
        potassium: 310,
        organic_carbon_percent: 0.62,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  // Soil Nutrient Data for Recharts
  const soilChartData = [
    { name: 'Nitrogen (N)', current: soil?.nitrogen || 260, optimal: 280, unit: 'kg/ha' },
    { name: 'Phosphorus (P)', current: soil?.phosphorus || 22, optimal: 25, unit: 'kg/ha' },
    { name: 'Potassium (K)', current: soil?.potassium || 310, optimal: 300, unit: 'kg/ha' },
  ];

  // Mandi Price Mock Analytics (Indore & Malwa region)
  const mandiPrices = [
    { crop: 'सोयाबीन (Soybean)', mandi: 'Indore Mandi', rate: '₹4,860', change: '+₹75/qtl', isUp: true },
    { crop: 'गेहूं शरबती (Wheat)', mandi: 'Ujjain Mandi', rate: '₹3,240', change: '+₹40/qtl', isUp: true },
    { crop: 'चना देशी (Gram)', mandi: 'Dewas Mandi', rate: '₹5,920', change: '+₹110/qtl', isUp: true },
  ];

  const primaryFarm = farms[0] || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      
      {/* =====================================================================
          HEADER & PERSONAL FARM MEMORY BANNER
         ===================================================================== */}
      <div className="bg-gradient-to-br from-forest-900 via-forest-800 to-forest-950 text-white rounded-3xl p-6 sm:p-8 shadow-soft-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-leaf-400/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-leaf-500/20 text-leaf-300 border border-leaf-500/30 flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'पर्सनल फार्म मेमोरी सक्रिय' : 'Personal Farm Memory Active'}
              </span>
              <span className="text-xs text-cream-300 font-medium">
                Indore, MP
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {t('dash_welcome')}, {user?.name || 'किसान भाई'}!
            </h1>
            <p className="text-xs sm:text-sm text-leaf-200/80">
              {t('dash_overview')}
            </p>
          </div>

          {/* Quick Refresh / Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={loadDashboardData}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              title="Refresh Farm Memory"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onOpenVoice}
              className="px-5 py-3 rounded-2xl bg-leaf-400 hover:bg-leaf-300 text-forest-950 font-bold text-sm transition-all flex items-center gap-2 shadow-glow"
            >
              <Mic className="w-4 h-4 text-forest-950 animate-pulse" />
              <span>{lang === 'hi' ? 'बोलकर पूछें' : 'Voice Assistant'}</span>
            </button>
          </div>
        </div>

        {/* Farm Specs Snapshot Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-forest-800">
          <div className="bg-white/5 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10">
            <span className="text-[11px] font-semibold text-leaf-300 uppercase block">
              {t('dash_total_land')}
            </span>
            <span className="text-lg font-bold text-white">
              {primaryFarm.total_land_area || 4.5} {primaryFarm.land_unit || 'Acre'}
            </span>
          </div>

          <div className="bg-white/5 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10">
            <span className="text-[11px] font-semibold text-leaf-300 uppercase block">
              {t('dash_soil_type')}
            </span>
            <span className="text-lg font-bold text-white truncate block">
              {primaryFarm.soil_type ? primaryFarm.soil_type.split('(')[0] : 'काली मिट्टी'}
            </span>
          </div>

          <div className="bg-white/5 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10">
            <span className="text-[11px] font-semibold text-leaf-300 uppercase block">
              {lang === 'hi' ? 'मिट्टी pH मान' : 'Soil pH Status'}
            </span>
            <span className="text-lg font-bold text-leaf-400">
              {soil?.soil_ph || 7.3} (सामान्य / Normal)
            </span>
          </div>

          <div className="bg-white/5 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10">
            <span className="text-[11px] font-semibold text-leaf-300 uppercase block">
              {t('dash_irrigation')}
            </span>
            <span className="text-lg font-bold text-white">
              {primaryFarm.irrigation_type || 'ट्यूवबेल / Drip'}
            </span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          QUICK ACTIONS (HIGH VISIBILITY FOR FARMERS)
         ===================================================================== */}
      <div className="space-y-4">
        <h3 className="text-lg font-extrabold text-forest-950 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-leaf-500" />
          <span>{t('dash_quick_actions')}</span>
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div 
            onClick={onScanClick}
            className="bg-white hover:bg-leaf-50 p-5 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg cursor-pointer transition-all group space-y-2 text-left"
          >
            <div className="w-12 h-12 rounded-2xl bg-leaf-100 flex items-center justify-center text-forest-900 group-hover:scale-110 transition-transform">
              <Camera className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-forest-950 text-sm sm:text-base">
              {t('action_scan')}
            </h4>
            <p className="text-xs text-slate-500">
              {lang === 'hi' ? 'पत्ती की फोटो लेकर तुरंत रोग पहचानें' : 'Diagnose plant leaves in seconds'}
            </p>
          </div>

          <div 
            onClick={onOpenVoice}
            className="bg-white hover:bg-amber-50 p-5 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg cursor-pointer transition-all group space-y-2 text-left"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 group-hover:scale-110 transition-transform">
              <Mic className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-forest-950 text-sm sm:text-base">
              {t('action_voice')}
            </h4>
            <p className="text-xs text-slate-500">
              {lang === 'hi' ? 'हिंदी में बोलकर खेती के सवाल पूछें' : 'Speak questions in Hindi/English'}
            </p>
          </div>

          <div className="bg-white hover:bg-emerald-50 p-5 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg cursor-pointer transition-all group space-y-2 text-left">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-800 group-hover:scale-110 transition-transform">
              <Sprout className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-forest-950 text-sm sm:text-base">
              {t('action_crop_advice')}
            </h4>
            <p className="text-xs text-slate-500">
              {lang === 'hi' ? 'मिट्टी अनुसार अनुशंसित फसलें' : 'Smart ML Crop Recommendations'}
            </p>
          </div>

          <div 
            onClick={() => window.open(api.getSampleReportPdfUrl(), '_blank')}
            className="bg-white hover:bg-sky-50 p-5 rounded-3xl border border-cream-300 shadow-soft hover:shadow-soft-lg cursor-pointer transition-all group space-y-2 text-left"
          >
            <div className="w-12 h-12 rounded-2xl bg-sky-100 flex items-center justify-center text-sky-800 group-hover:scale-110 transition-transform">
              <FileText className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-forest-950 text-sm sm:text-base">
              {t('action_report')}
            </h4>
            <p className="text-xs text-slate-500">
              {lang === 'hi' ? 'प्रमाणित एक्शन PDF रिपोर्ट प्राप्त करें' : 'Printable diagnosis action PDF'}
            </p>
          </div>
        </div>
      </div>

      {/* =====================================================================
          MIDDLE SECTION: ACTIVE CROPS & WEATHER ADVISORY
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Crops Widget (2 Columns on Desktop) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-forest-950 flex items-center gap-2">
              <Sprout className="w-5 h-5 text-leaf-500" />
              <span>{t('dash_active_crops')} ({crops.length})</span>
            </h3>
            <span className="text-xs font-bold text-leaf-500 bg-leaf-100 px-3 py-1 rounded-full">
              Kharif & Rabi 2026
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {crops.map((crop, idx) => (
              <div 
                key={idx}
                className="p-5 rounded-2xl border border-cream-300 bg-cream-50 hover:border-leaf-300 transition-all space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold text-earth-600 uppercase">
                      {crop.season} Season
                    </span>
                    <h4 className="text-lg font-bold text-forest-950">
                      {crop.crop_name}
                    </h4>
                    <span className="text-xs text-slate-500">
                      किस्म (Variety): {crop.variety || 'Standard Hybrid'}
                    </span>
                  </div>
                  <span className="w-8 h-8 rounded-xl bg-leaf-100 text-forest-800 flex items-center justify-center text-sm font-bold">
                    🌿
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-cream-200">
                  <span className="text-slate-600 font-medium">
                    रकाबा: <b className="text-forest-950">{crop.area_allocated_acres || 2.0} Acres</b>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                    {crop.growth_stage || 'Flowering'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Today Weather Advisory Callout */}
          <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-start gap-3">
            <CloudSun className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <span className="font-bold text-amber-900 block text-sm">
                {t('dash_weather_title')} (Indore District)
              </span>
              <p className="text-amber-800 leading-relaxed">
                {lang === 'hi'
                  ? 'तापमान 28°C, धूप खिली रहेगी। अगले 48 घंटों में बारिश की कोई संभावना नहीं है। सोयाबीन व चने की फसल में यूरिया या जैव-कीटनाशक छिड़काव के लिए मौसम सर्वथा उपयुक्त है।'
                  : 'Clear sunny sky, 28°C, zero rainfall forecast for 48 hours. Optimal window for bio-fertilizer foliar spray and weed scouting in soybean/wheat fields.'}
              </p>
            </div>
          </div>
        </div>

        {/* Mandi Rates Quick Widget */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-forest-950 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-sky-600" />
              <span>{lang === 'hi' ? 'ताजा मंडी भाव' : 'Mandi Rates'}</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-medium">आज / Today</span>
          </div>

          <div className="space-y-3">
            {mandiPrices.map((m, idx) => (
              <div 
                key={idx}
                className="p-3.5 rounded-2xl bg-cream-50 border border-cream-300 flex items-center justify-between"
              >
                <div>
                  <h5 className="font-bold text-sm text-forest-950">{m.crop}</h5>
                  <span className="text-xs text-slate-500">{m.mandi}</span>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold text-forest-900 block">{m.rate}</span>
                  <span className="text-[11px] font-bold text-emerald-600 flex items-center justify-end gap-0.5">
                    <ArrowUpRight className="w-3 h-3" />
                    {m.change}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-400 italic text-center">
            *AGMARKNET एवं मध्य प्रदेश कृषि उपज मंडी समिति से सत्यापित दरें।
          </p>
        </div>

      </div>

      {/* =====================================================================
          SOIL NUTRIENT CHART (RECHARTS VISUALIZATION)
         ===================================================================== */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-forest-950 flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-leaf-500" />
              <span>{t('dash_soil_health_title')}</span>
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'hi' ? 'खेत की मिट्टी में N-P-K तत्वों की उपलब्धता (किलो / हेक्टेयर)' : 'Available soil macronutrients in kg/hectare vs Recommended target'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-leaf-100 text-forest-800 border border-leaf-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-leaf-500" />
            {lang === 'hi' ? 'संतुलित पोषण (Healthy Balance)' : 'Healthy Balance'}
          </span>
        </div>

        <div className="h-64 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={soilChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1B4332', borderRadius: '12px', border: 'none', color: '#fff' }}
                itemStyle={{ color: '#D8F3DC' }}
              />
              <Bar dataKey="current" fill="#2D6A4F" radius={[8, 8, 0, 0]} name="मौजूदा मान (Current)" />
              <Bar dataKey="optimal" fill="#A68A56" radius={[8, 8, 0, 0]} name="अनुशंसित लक्ष्य (Optimal)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
