import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, DollarSign, Sprout, CloudSun, MapPin, 
  Sparkles, CheckCircle2, AlertTriangle, ArrowRight, RefreshCw, 
  Calendar, BarChart2, Filter, Info, ShieldCheck, ChevronRight 
} from 'lucide-react';
import { 
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, 
  Tooltip, CartesianGrid, AreaChart, Area, ReferenceLine 
} from 'recharts';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function MandiYieldPage() {
  const { lang, t } = useLanguage();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('mandi'); // 'mandi' | 'yield' | 'weather'
  
  // Mandi State
  const [mandiRates, setMandiRates] = useState([]);
  const [selectedCropTrend, setSelectedCropTrend] = useState('Soybean');
  const [trendData, setTrendData] = useState([]);
  const [mandiFilterCrop, setMandiFilterCrop] = useState('');
  const [mandiLoading, setMandiLoading] = useState(false);

  // Weather State
  const [weatherData, setWeatherData] = useState(null);

  // Yield Predictor State
  const [yieldForm, setYieldForm] = useState({
    crop: 'Soybean',
    soil_type: 'Deep Black Cotton Soil',
    irrigation_type: 'Full Irrigation (Tubewell/Canal)',
    nitrogen: 260,
    phosphorus: 22,
    potassium: 310,
    soil_ph: 7.3,
    land_area_acres: 4.5,
    rainfall_mm: 850,
  });
  const [yieldResult, setYieldResult] = useState(null);
  const [yieldLoading, setYieldLoading] = useState(false);

  // Fetch Mandi Data
  const loadMandi = async () => {
    setMandiLoading(true);
    try {
      const [pricesRes, trendsRes, weatherRes] = await Promise.all([
        api.getMandiPrices(mandiFilterCrop || null),
        api.getMandiTrends(selectedCropTrend, 15),
        api.getWeatherForecast(user?.district || 'Indore'),
      ]);
      setMandiRates(pricesRes?.prices || []);
      setTrendData(trendsRes?.trends || []);
      setWeatherData(weatherRes);
    } catch (e) {
      console.warn('Mandi analytics fallback:', e);
    } finally {
      setMandiLoading(false);
    }
  };

  useEffect(() => {
    loadMandi();
  }, [selectedCropTrend, mandiFilterCrop]);

  // Autofill from user farm memory
  const handleAutofillFarmMemory = async () => {
    try {
      const farms = await api.getFarms();
      if (farms && farms.length > 0) {
        const farm = farms[0];
        const soil = await api.getSoilProfile(farm.id).catch(() => null);
        setYieldForm((prev) => ({
          ...prev,
          soil_type: farm.soil_type || prev.soil_type,
          land_area_acres: farm.total_land_area || prev.land_area_acres,
          nitrogen: soil?.nitrogen || prev.nitrogen,
          phosphorus: soil?.phosphorus || prev.phosphorus,
          potassium: soil?.potassium || prev.potassium,
          soil_ph: soil?.soil_ph || prev.soil_ph,
        }));
      }
    } catch (e) {
      // Keep defaults
    }
  };

  // Predict Yield
  const handlePredictYield = async (e) => {
    e?.preventDefault();
    setYieldLoading(true);
    try {
      const res = await api.predictYield(yieldForm);
      setYieldResult(res);
    } catch (e) {
      alert(e.message || 'Yield prediction failed');
    } finally {
      setYieldLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      
      {/* =====================================================================
          HEADER & NAV TABS
         ===================================================================== */}
      <div className="bg-gradient-to-r from-forest-900 via-forest-800 to-forest-950 text-white rounded-3xl p-6 sm:p-8 shadow-soft-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-leaf-500/20 text-leaf-300 border border-leaf-400/30">
              AGMARKNET • e-NAM • Machine Learning
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            {lang === 'hi' ? 'मंडी भाव एवं पैदावार विश्लेषण' : 'Mandi Intelligence & Yield AI'}
          </h2>
          <p className="text-xs sm:text-sm text-cream-200 mt-1 max-w-2xl">
            {lang === 'hi' 
              ? 'मध्य प्रदेश की प्रमुख मंडियों के लाइव भाव, 15-दिवसीय मूल्य रुझान एवं AI द्वारा फसल पैदावार व आय अनुमान'
              : 'Live APMC Mandi rates, historical price curves, and ML-driven crop yield & revenue projections.'}
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-white/10 p-1.5 rounded-2xl border border-white/10 self-start md:self-auto">
          <button
            onClick={() => setActiveTab('mandi')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'mandi'
                ? 'bg-leaf-500 text-forest-950 shadow-soft'
                : 'text-cream-200 hover:text-white'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>{lang === 'hi' ? 'मंडी भाव' : 'Mandi Rates'}</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('yield');
              if (!yieldResult) handlePredictYield();
            }}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'yield'
                ? 'bg-leaf-500 text-forest-950 shadow-soft'
                : 'text-cream-200 hover:text-white'
            }`}
          >
            <Sprout className="w-4 h-4" />
            <span>{lang === 'hi' ? 'पैदावार AI' : 'Yield Predictor'}</span>
          </button>

          <button
            onClick={() => setActiveTab('weather')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'weather'
                ? 'bg-leaf-500 text-forest-950 shadow-soft'
                : 'text-cream-200 hover:text-white'
            }`}
          >
            <CloudSun className="w-4 h-4" />
            <span>{lang === 'hi' ? 'मौसम सलाह' : 'Weather Advisory'}</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          TAB 1: MANDI INTELLIGENCE
         ===================================================================== */}
      {activeTab === 'mandi' && (
        <div className="space-y-8 animate-fadeIn">
          
          {/* Historical Trend Chart Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-forest-950 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-leaf-500" />
                  <span>{lang === 'hi' ? '15-दिवसीय मूल्य रुझान (कीमत चार्ट)' : '15-Day Price Trend Curve'}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'hi' ? 'एमएसपी (MSP) समर्थन रेखा के सापेक्ष दैनिक मंडी भाव' : 'Daily modal price progression vs Government MSP'}
                </p>
              </div>

              {/* Crop Picker for Trend */}
              <div className="flex items-center gap-2">
                {['Soybean', 'Wheat', 'Gram', 'Mustard', 'Corn'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setSelectedCropTrend(c)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      selectedCropTrend === c
                        ? 'bg-forest-900 text-white shadow-sm'
                        : 'bg-cream-100 text-slate-700 hover:bg-cream-200'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Recharts Area / Line Chart */}
            <div className="h-72 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2D6A4F" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#2D6A4F" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0EBE1" />
                  <XAxis dataKey="date" stroke="#888888" fontSize={11} />
                  <YAxis stroke="#888888" fontSize={11} domain={['auto', 'auto']} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1B4332', borderRadius: '16px', color: '#fff', border: 'none' }}
                    formatter={(val, name) => [`₹${val}/qtl`, name === 'price' ? 'Modal Rate' : 'MSP']}
                  />
                  <ReferenceLine y={trendData[0]?.msp} stroke="#DC2626" strokeDasharray="4 4" label={{ value: 'MSP', fill: '#DC2626', fontSize: 10 }} />
                  <Area type="monotone" dataKey="price" stroke="#2D6A4F" strokeWidth={3} fillOpacity={1} fill="url(#priceGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Current Mandi Rates Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-forest-950 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-leaf-500" />
                <span>{lang === 'hi' ? 'मध्य प्रदेश मंडियों के वर्तमान भाव' : 'Live MP APMC Mandi Rates'}</span>
              </h3>
              <span className="text-xs text-slate-500">
                {lang === 'hi' ? 'प्रति क्विंटल (₹/Qtl)' : 'Per Quintal (₹/Qtl)'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mandiRates.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-3xl p-6 border border-cream-300 shadow-soft hover:shadow-soft-lg transition-all space-y-4"
                >
                  {/* Top Bar */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-extrabold text-forest-950 text-base">
                        {lang === 'hi' ? m.crop_hi : m.crop_en}
                      </h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-leaf-600" />
                        {m.mandi}
                      </p>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-xs font-black flex items-center gap-1 ${
                      m.is_up ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {m.is_up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                      <span>{m.change_amount > 0 ? `+₹${m.change_amount}` : `₹${m.change_amount}`}</span>
                    </span>
                  </div>

                  {/* Price Figures */}
                  <div className="p-4 rounded-2xl bg-cream-50 border border-cream-200 flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">
                        {lang === 'hi' ? 'मॉडल भाव (Modal)' : 'Modal Rate'}
                      </span>
                      <span className="text-2xl font-black text-forest-950">
                        ₹{m.modal_price.toLocaleString()}
                      </span>
                    </div>

                    <div className="text-right text-xs text-slate-600">
                      <span className="block">MSP: <b className="text-forest-900">₹{m.msp}</b></span>
                      <span className="block text-[11px] text-slate-500">दायरा: ₹{m.min_price} - ₹{m.max_price}</span>
                    </div>
                  </div>

                  {/* Market Action Advisory */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-500 text-[11px]">
                        {lang === 'hi' ? 'AI बाज़ार सलाह:' : 'AI Market Action:'}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                        m.best_action === 'HOLD'
                          ? 'bg-amber-100 text-amber-900'
                          : m.best_action === 'SELL_NOW'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-blue-100 text-blue-900'
                      }`}>
                        {m.best_action === 'HOLD' ? 'स्टॉक रोकें (HOLD)' : m.best_action === 'SELL_NOW' ? 'तुरंत बेचें (SELL)' : 'किश्तों में बेचें (STAGGER)'}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed font-medium">
                      {lang === 'hi' ? m.market_advisory_hi : m.market_advisory_en}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* =====================================================================
          TAB 2: CROP YIELD PREDICTOR
         ===================================================================== */}
      {activeTab === 'yield' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn">
          
          {/* Controls Column (1 col) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
            <div className="flex items-center justify-between border-b border-cream-200 pb-4">
              <div>
                <h3 className="font-extrabold text-forest-950 text-base">
                  {lang === 'hi' ? 'खेत एवं पोषण इनपुट' : 'Agronomic Inputs'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'hi' ? 'मिट्टी जांच व सिंचाई अनुसार' : 'Soil test & irrigation setup'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleAutofillFarmMemory}
                className="px-3 py-1.5 rounded-xl bg-leaf-100 text-forest-900 hover:bg-leaf-200 text-xs font-bold flex items-center gap-1 transition-colors"
                title="खेत मेमोरी से भरें"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'मेमोरी' : 'Auto-fill'}</span>
              </button>
            </div>

            <form onSubmit={handlePredictYield} className="space-y-4 text-xs">
              {/* Crop Selector */}
              <div className="space-y-1">
                <label className="font-bold text-forest-950">
                  {lang === 'hi' ? 'फसल (Crop)' : 'Target Crop'}
                </label>
                <select
                  value={yieldForm.crop}
                  onChange={(e) => setYieldForm({ ...yieldForm, crop: e.target.value })}
                  className="w-full p-3 rounded-2xl bg-cream-50 border border-cream-300 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-leaf-500"
                >
                  <option value="Soybean">सोयाबीन (Soybean)</option>
                  <option value="Wheat">गेहूं (Wheat)</option>
                  <option value="Gram">चना (Chickpea / Gram)</option>
                  <option value="Corn">मक्का (Maize / Corn)</option>
                  <option value="Mustard">सरसों (Mustard)</option>
                  <option value="Cotton">कपास (Cotton)</option>
                </select>
              </div>

              {/* Land Area */}
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-forest-950">
                  <span>{lang === 'hi' ? 'कुल रकबा (Acres):' : 'Land Area:'}</span>
                  <span className="text-leaf-600">{yieldForm.land_area_acres} Acres</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="50"
                  step="0.5"
                  value={yieldForm.land_area_acres}
                  onChange={(e) => setYieldForm({ ...yieldForm, land_area_acres: parseFloat(e.target.value) })}
                  className="w-full accent-leaf-600 cursor-pointer"
                />
              </div>

              {/* Soil Type */}
              <div className="space-y-1">
                <label className="font-bold text-forest-950">
                  {lang === 'hi' ? 'मिट्टी का प्रकार (Soil Type)' : 'Soil Classification'}
                </label>
                <select
                  value={yieldForm.soil_type}
                  onChange={(e) => setYieldForm({ ...yieldForm, soil_type: e.target.value })}
                  className="w-full p-3 rounded-2xl bg-cream-50 border border-cream-300 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-leaf-500"
                >
                  <option value="Deep Black Cotton Soil">गहरी काली कपास मिट्टी (Deep Black Soil)</option>
                  <option value="Medium Black Soil">मध्यम काली मिट्टी (Medium Black Soil)</option>
                  <option value="Alluvial Soil">जलोढ़ दोमट मिट्टी (Alluvial Loam)</option>
                  <option value="Red Loamy Soil">लाल दोमट मिट्टी (Red Loam)</option>
                  <option value="Sandy Loam Soil">बलुई दोमट मिट्टी (Sandy Loam)</option>
                </select>
              </div>

              {/* Irrigation */}
              <div className="space-y-1">
                <label className="font-bold text-forest-950">
                  {lang === 'hi' ? 'सिंचाई व्यवस्था (Irrigation)' : 'Irrigation Infrastructure'}
                </label>
                <select
                  value={yieldForm.irrigation_type}
                  onChange={(e) => setYieldForm({ ...yieldForm, irrigation_type: e.target.value })}
                  className="w-full p-3 rounded-2xl bg-cream-50 border border-cream-300 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-leaf-500"
                >
                  <option value="Full Irrigation (Tubewell/Canal)">पूर्ण सिंचित (नलकूप / नहर)</option>
                  <option value="Limited Irrigation (2-3 times)">सीमित सिंचाई (2-3 बार)</option>
                  <option value="Drip/Sprinkler Modern System">ड्रिप / स्प्रिंकलर आधुनिक प्रणाली</option>
                  <option value="Rainfed Only (Barani)">केवल वर्षा आधारित (बारानी)</option>
                </select>
              </div>

              {/* NPK Inputs */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <label className="font-bold text-slate-600 block">N (kg/ha)</label>
                  <input
                    type="number"
                    value={yieldForm.nitrogen}
                    onChange={(e) => setYieldForm({ ...yieldForm, nitrogen: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 rounded-xl bg-cream-50 border border-cream-300 text-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block">P (kg/ha)</label>
                  <input
                    type="number"
                    value={yieldForm.phosphorus}
                    onChange={(e) => setYieldForm({ ...yieldForm, phosphorus: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 rounded-xl bg-cream-50 border border-cream-300 text-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block">K (kg/ha)</label>
                  <input
                    type="number"
                    value={yieldForm.potassium}
                    onChange={(e) => setYieldForm({ ...yieldForm, potassium: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 rounded-xl bg-cream-50 border border-cream-300 text-slate-900 font-bold"
                  />
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={yieldLoading}
                className="w-full mt-4 py-3.5 rounded-2xl bg-forest-900 hover:bg-forest-800 text-white font-bold text-sm shadow-soft transition-all flex items-center justify-center gap-2"
              >
                {yieldLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{lang === 'hi' ? 'पैदावार का अनुमान लगाएं' : 'Compute Yield Projection'}</span>
              </button>
            </form>
          </div>

          {/* Results Column (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {yieldResult ? (
              <div className="space-y-6 animate-fadeIn">
                
                {/* Hero Stat Banner */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
                  <div className="flex items-center justify-between border-b border-cream-200 pb-4">
                    <div>
                      <span className="text-xs font-bold text-leaf-600 uppercase tracking-wider block">
                        {lang === 'hi' ? 'अनुमानित फसल उत्पादन परिणाम' : 'Yield Prediction Results'}
                      </span>
                      <h3 className="text-2xl font-black text-forest-950 mt-0.5">
                        {yieldResult.crop} • {yieldResult.land_area_acres} एकड़ खेत
                      </h3>
                    </div>

                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      R² {((yieldResult.model_metadata?.accuracy_r2 || 0.968) * 100).toFixed(1)}% Accuracy
                    </span>
                  </div>

                  {/* 3 Metric Big Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-5 rounded-2xl bg-cream-50 border border-cream-200 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase block">
                        {lang === 'hi' ? 'प्रति एकड़ पैदावार' : 'Yield Per Acre'}
                      </span>
                      <span className="text-3xl font-black text-forest-950 block">
                        {yieldResult.yield_per_acre_quintals} <span className="text-sm font-bold text-slate-600">q/acre</span>
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        दायरा: {yieldResult.yield_range?.min_per_acre} - {yieldResult.yield_range?.max_per_acre} q
                      </span>
                    </div>

                    <div className="p-5 rounded-2xl bg-leaf-50 border border-leaf-200 space-y-1">
                      <span className="text-[11px] font-bold text-leaf-800 uppercase block">
                        {lang === 'hi' ? 'कुल अनुमानित उपज' : 'Total Production'}
                      </span>
                      <span className="text-3xl font-black text-forest-950 block">
                        {yieldResult.total_production_quintals} <span className="text-sm font-bold text-slate-600">क्विंटल (q)</span>
                      </span>
                      <span className="text-[11px] text-leaf-700 block">
                        {yieldResult.land_area_acres} एकड़ कुल क्षेत्रफल पर
                      </span>
                    </div>

                    <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
                      <span className="text-[11px] font-bold text-amber-800 uppercase block">
                        {lang === 'hi' ? 'अनुमानित आय (MSP)' : 'Projected Gross Revenue'}
                      </span>
                      <span className="text-2xl sm:text-3xl font-black text-amber-950 block">
                        ₹{yieldResult.market_projection?.expected_revenue_inr?.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-amber-700 block">
                        @ ₹{yieldResult.market_projection?.mandi_rate_per_quintal}/qtl
                      </span>
                    </div>
                  </div>

                  {/* Recommendations and Limiting Factors */}
                  {yieldResult.recommendations && yieldResult.recommendations.length > 0 && (
                    <div className="p-5 rounded-2xl bg-white border border-cream-300 space-y-2">
                      <span className="text-xs font-bold text-forest-950 uppercase flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-leaf-500" />
                        {lang === 'hi' ? 'पैदावार बढ़ाने के वैज्ञानिक सुझाव (KVK Advice):' : 'Yield Optimization Strategy:'}
                      </span>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {yieldResult.recommendations.map((rec, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-leaf-600 font-bold">✓</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="bg-white rounded-3xl p-12 border border-cream-300 shadow-soft text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-forest-900 text-leaf-400 flex items-center justify-center mx-auto">
                  <Sprout className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-bold text-forest-950">
                  {lang === 'hi' ? 'पैदावार अनुमान तैयार करें' : 'Compute Your Yield Projection'}
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {lang === 'hi' ? 'बाएं फॉर्म में फसल व पोषण का चयन करके पैदावार की गणना करें।' : 'Select crop and soil test numbers on the left to project harvest & revenue.'}
                </p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* =====================================================================
          TAB 3: AGRO-MET WEATHER ADVISORY
         ===================================================================== */}
      {activeTab === 'weather' && weatherData && (
        <div className="space-y-6 animate-fadeIn">
          
          {/* Spraying Status Banner */}
          <div className={`p-6 sm:p-8 rounded-3xl border shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6 ${
            weatherData.spray_advisory?.is_favorable
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-amber-50 border-amber-200'
          }`}>
            <div className="space-y-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase inline-block ${
                weatherData.spray_advisory?.is_favorable
                  ? 'bg-emerald-200 text-emerald-950'
                  : 'bg-amber-200 text-amber-950'
              }`}>
                {weatherData.spray_advisory?.is_favorable 
                  ? (lang === 'hi' ? '✓ मौसम अनुकूल है (FAVORABLE)' : '✓ Favorable for Spraying')
                  : (lang === 'hi' ? '⚠️ छिड़काव टालें (UNFAVORABLE)' : '⚠️ Postpone Spraying')}
              </span>
              <h3 className="text-xl font-black text-forest-950">
                {lang === 'hi' ? weatherData.spray_advisory?.advice_hi : weatherData.spray_advisory?.advice_en}
              </h3>
              <p className="text-xs text-slate-600">
                {lang === 'hi' ? 'सर्वोत्तम छिड़काव समय:' : 'Optimal Spray Window:'} <b className="text-forest-900">{weatherData.spray_advisory?.best_window}</b>
              </p>
            </div>

            {/* Current Metrics */}
            <div className="flex items-center gap-4 bg-white/80 p-4 rounded-2xl border border-cream-300">
              <div className="text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">तापमान</span>
                <span className="text-xl font-black text-forest-950">{weatherData.current?.temperature}°C</span>
              </div>
              <div className="h-8 w-px bg-cream-300"></div>
              <div className="text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">नमी (Humidity)</span>
                <span className="text-xl font-black text-forest-950">{weatherData.current?.humidity}%</span>
              </div>
              <div className="h-8 w-px bg-cream-300"></div>
              <div className="text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">हवा (Wind)</span>
                <span className="text-xl font-black text-forest-950">{weatherData.current?.wind_speed_kmh} km/h</span>
              </div>
            </div>
          </div>

          {/* 5-Day Daily Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {weatherData.daily_forecast?.map((day, idx) => (
              <div
                key={idx}
                className="bg-white p-5 rounded-3xl border border-cream-300 shadow-soft text-center space-y-2 hover:border-leaf-400 transition-all"
              >
                <span className="text-xs font-bold text-forest-950 block">
                  {lang === 'hi' ? day.day_hi : day.day_name}
                </span>
                <CloudSun className="w-8 h-8 text-amber-500 mx-auto" />
                <span className="text-lg font-black text-forest-950 block">
                  {day.temp_max}° <span className="text-xs font-normal text-slate-400">/ {day.temp_min}°</span>
                </span>
                <span className="text-[11px] text-slate-500 block">
                  {lang === 'hi' ? day.condition_hi : day.condition}
                </span>
                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full inline-block">
                  💧 {day.rain_probability}% Rain
                </span>
              </div>
            ))}
          </div>

        </div>
      )}

    </div>
  );
}
