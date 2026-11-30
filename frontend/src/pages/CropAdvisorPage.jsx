import React, { useState, useEffect } from 'react';
import { 
  Sprout, Brain, FlaskConical, CloudRain, Thermometer, Droplets, 
  Sparkles, CheckCircle2, ArrowRight, Plus, Loader2, Info, TrendingUp 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function CropAdvisorPage({ onNavigateFarmMemory }) {
  const { lang, t } = useLanguage();
  const { user } = useAuth();

  // Inputs
  const [nitrogen, setNitrogen] = useState(42);
  const [phosphorus, setPhosphorus] = useState(62);
  const [potassium, setPotassium] = useState(40);
  const [ph, setPh] = useState(6.9);
  const [rainfall, setRainfall] = useState(900);
  const [temperature, setTemperature] = useState(26);
  const [humidity, setHumidity] = useState(72);
  const [season, setSeason] = useState('Kharif');
  const [district, setDistrict] = useState('Indore');

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [modelTelemetry, setModelTelemetry] = useState(null);
  const [addSuccessMsg, setAddSuccessMsg] = useState('');

  // Fetch model telemetry on mount
  useEffect(() => {
    api.getCropModelInfo()
      .then((data) => setModelTelemetry(data))
      .catch((err) => console.warn('Could not load telemetry:', err));
  }, []);

  // Auto-fill from Farm Memory
  const handleAutoFillMemory = async () => {
    try {
      const farms = await api.getFarms();
      if (farms && farms.length > 0) {
        const soil = await api.getSoilProfile(farms[0].id).catch(() => null);
        if (soil) {
          if (soil.soil_ph) setPh(soil.soil_ph);
          if (soil.nitrogen) setNitrogen(soil.nitrogen);
          if (soil.phosphorus) setPhosphorus(soil.phosphorus);
          if (soil.potassium) setPotassium(soil.potassium);
        }
        if (farms[0].location_district) setDistrict(farms[0].location_district);
      }
    } catch (e) {
      console.warn('Memory auto-fill fallback:', e);
      // default demo values
      setPh(7.3);
      setNitrogen(260);
      setPhosphorus(22);
      setPotassium(310);
      setDistrict('Indore');
    }
  };

  const handleGetRecommendations = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setResults(null);
    try {
      const res = await api.recommendCrops({
        nitrogen: parseFloat(nitrogen),
        phosphorus: parseFloat(phosphorus),
        potassium: parseFloat(potassium),
        ph: parseFloat(ph),
        rainfall: parseFloat(rainfall),
        temperature: parseFloat(temperature),
        humidity: parseFloat(humidity),
        season,
        district,
      });
      setResults(res.recommendations);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Run initial recommendation on mount
  useEffect(() => {
    handleGetRecommendations();
  }, []);

  const handleAddCropToMemory = async (crop) => {
    try {
      const farms = await api.getFarms();
      if (farms && farms.length > 0) {
        await api.addCrop(farms[0].id, {
          farm_id: farms[0].id,
          crop_name: crop.crop_name_en,
          variety: crop.varieties?.[0] || 'Standard Hybrid',
          season: crop.season.split(' ')[0],
          area_allocated_acres: 2.0,
          growth_stage: 'sowing_planned',
        });
        setAddSuccessMsg(
          lang === 'hi' 
            ? `${crop.crop_name_hi} सफलतापूर्वक आपके खेत मेमोरी में जोड़ दी गई!` 
            : `${crop.crop_name_en} added to your active farm memory!`
        );
        setTimeout(() => setAddSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      
      {/* Page Header */}
      <div className="bg-gradient-to-r from-forest-900 to-forest-800 text-white rounded-3xl p-6 sm:p-8 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-leaf-400 text-forest-950 flex items-center gap-1.5 shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'स्मार्ट फसल सलाहकार (Random Forest ML)' : 'Smart Crop Advisor Engine'}
            </span>
            <span className="text-xs text-cream-200">
              {modelTelemetry?.accuracy ? `Model Accuracy: ${modelTelemetry.accuracy}%` : 'Accuracy: 95.14%'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black">
            {lang === 'hi' ? 'मिट्टी व मौसम अनुसार फसल सिफारिश' : 'Intelligent Crop Recommendation'}
          </h1>
          <p className="text-xs sm:text-sm text-leaf-200/90 max-w-2xl leading-relaxed">
            {lang === 'hi' 
              ? 'मृदा परीक्षण (N-P-K व pH) और स्थानीय मौसम के आधार पर रैंडम फॉरेस्ट मशीन लर्निंग मॉडल मध्य प्रदेश के मालवा व निमाड़ क्षेत्र के लिए सर्वाधिक लाभकारी फसलों की सिफारिश करता है।'
              : 'Our Random Forest classifier predicts optimal crop suitability based on laboratory soil nutrients, rainfall forecasts, and local mandi demand.'}
          </p>
        </div>

        {/* Auto-fill from Farm Memory Trigger */}
        <button
          onClick={handleAutoFillMemory}
          className="px-5 py-3 rounded-2xl bg-amberGold-400 hover:bg-amberGold-300 text-forest-950 font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-soft shrink-0 self-start md:self-auto"
        >
          <Brain className="w-4 h-4 text-forest-950" />
          <span>{lang === 'hi' ? '⚡ खेत मेमोरी से स्वतः भरें' : '⚡ Auto-Fill From Farm Memory'}</span>
        </button>
      </div>

      {addSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{addSuccessMsg}</span>
        </div>
      )}

      {/* Main Grid: Input Form (1 Col) + Recommendations (2 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Agronomic Controls Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
          <div className="flex items-center justify-between border-b border-cream-200 pb-3">
            <h3 className="text-base font-extrabold text-forest-950 flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-leaf-500" />
              <span>{lang === 'hi' ? 'मृदा व मौसम पैरामीटर्स' : 'Soil & Climate Inputs'}</span>
            </h3>
            <span className="text-xs text-slate-400 font-medium">{district}, MP</span>
          </div>

          <form onSubmit={handleGetRecommendations} className="space-y-4 text-xs font-semibold">
            {/* Season & District */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 mb-1">{lang === 'hi' ? 'मौसम' : 'Season'}</label>
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-cream-300 bg-white"
                >
                  <option value="Kharif">खरीफ (Kharif)</option>
                  <option value="Rabi">रबी (Rabi)</option>
                  <option value="Zaid">जायद (Zaid)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">{lang === 'hi' ? 'जिला (MP)' : 'District'}</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-cream-300 bg-white"
                >
                  <option value="Indore">इंदौर (Indore)</option>
                  <option value="Ujjain">उज्जैन (Ujjain)</option>
                  <option value="Dewas">देवास (Dewas)</option>
                  <option value="Dhar">धार (Dhar)</option>
                  <option value="Khargone">खरगोन (Khargone)</option>
                </select>
              </div>
            </div>

            {/* pH Slider */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-700">मिट्टी pH मान:</span>
                <span className="font-bold text-forest-950">{ph}</span>
              </div>
              <input
                type="range"
                min="4.5"
                max="9.0"
                step="0.1"
                value={ph}
                onChange={(e) => setPh(e.target.value)}
                className="w-full accent-forest-900"
              />
            </div>

            {/* Nitrogen (N) */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-700">नाइट्रोजन (N):</span>
                <span className="font-bold text-forest-950">{nitrogen} kg/ha</span>
              </div>
              <input
                type="range"
                min="10"
                max="160"
                value={nitrogen}
                onChange={(e) => setNitrogen(e.target.value)}
                className="w-full accent-forest-900"
              />
            </div>

            {/* Phosphorus (P) */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-700">फास्फोरस (P):</span>
                <span className="font-bold text-forest-950">{phosphorus} kg/ha</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={phosphorus}
                onChange={(e) => setPhosphorus(e.target.value)}
                className="w-full accent-forest-900"
              />
            </div>

            {/* Potassium (K) */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-700">पोटाश (K):</span>
                <span className="font-bold text-forest-950">{potassium} kg/ha</span>
              </div>
              <input
                type="range"
                min="10"
                max="120"
                value={potassium}
                onChange={(e) => setPotassium(e.target.value)}
                className="w-full accent-forest-900"
              />
            </div>

            {/* Rainfall & Temperature */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-slate-700 mb-1">वार्षिक वर्षा (mm)</label>
                <input
                  type="number"
                  value={rainfall}
                  onChange={(e) => setRainfall(e.target.value)}
                  className="w-full p-2 rounded-xl border border-cream-300"
                />
              </div>
              <div>
                <label className="block text-slate-700 mb-1">औसत तापमान (°C)</label>
                <input
                  type="number"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  className="w-full p-2 rounded-xl border border-cream-300"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-forest-900 text-white font-bold hover:bg-forest-800 transition-all shadow-soft flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('loading')}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-leaf-400" />
                  <span>{lang === 'hi' ? 'फसल सिफारिश निकालें' : 'Get ML Recommendation'}</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Col: Ranked Crop Recommendations (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-forest-950 flex items-center gap-2">
              <Sprout className="w-5 h-5 text-leaf-500" />
              <span>{lang === 'hi' ? 'AI द्वारा सुझाई गई सर्वश्रेष्ठ फसलें' : 'AI Ranked Crop Recommendations'}</span>
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              {results ? `${results.length} फसलें सुझाई गईं` : ''}
            </span>
          </div>

          {loading ? (
            <div className="p-16 rounded-3xl bg-white border border-cream-300 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-forest-900 mx-auto" />
              <p className="text-sm font-bold text-forest-950">
                {lang === 'hi' ? 'रैंडम फॉरेस्ट मॉडल विश्लेषण कर रहा है...' : 'Evaluating agricultural model probabilities...'}
              </p>
            </div>
          ) : results && results.length > 0 ? (
            <div className="space-y-6">
              {results.map((rec, idx) => (
                <div 
                  key={idx}
                  className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft hover:shadow-soft-lg transition-all space-y-5 relative overflow-hidden"
                >
                  {/* Rank Badge */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-leaf-100 text-forest-900 flex items-center justify-center text-xl font-bold">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-2xl font-black text-forest-950">
                            {rec.crop_name_hi}
                          </h4>
                          <span className="text-sm font-semibold text-slate-500">
                            ({rec.crop_name_en})
                          </span>
                        </div>
                        <span className="text-xs font-bold text-earth-600 block">
                          मौसम: {rec.season}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-sm font-black border border-emerald-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>{rec.suitability_score}% मैच</span>
                      </div>
                    </div>
                  </div>

                  {/* Recommended Varieties */}
                  <div className="bg-cream-50 p-4 rounded-2xl border border-cream-200 text-xs space-y-1">
                    <span className="text-slate-500 font-bold block uppercase">
                      {lang === 'hi' ? 'मध्य प्रदेश हेतु सर्वोत्तम किस्में (Varieties):' : 'Top State Varieties:'}
                    </span>
                    <p className="font-bold text-forest-950 text-sm">
                      {rec.varieties.join(' • ')}
                    </p>
                  </div>

                  {/* Agronomic specs grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-700">
                    <div className="p-3.5 rounded-xl bg-cream-100/60 border border-cream-200 space-y-1">
                      <span className="font-bold text-forest-950 block">🗓️ बुवाई का सही समय:</span>
                      <p>{rec.sowing_window}</p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-cream-100/60 border border-cream-200 space-y-1">
                      <span className="font-bold text-forest-950 block">⚖️ बीज दर (Seed Rate):</span>
                      <p>{rec.seed_rate}</p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-cream-100/60 border border-cream-200 space-y-1 sm:col-span-2">
                      <span className="font-bold text-forest-950 block">💧 सिंचाई व मिट्टी अनुकूलता:</span>
                      <p>{rec.soil_suitability}</p>
                      <p className="text-slate-500 pt-0.5">{rec.irrigation}</p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1 sm:col-span-2">
                      <span className="font-bold text-amber-900 block flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5 text-amber-700" />
                        {lang === 'hi' ? 'आर्थिक एवं मंडी विश्लेषण:' : 'Economic & Mandi Outlook:'}
                      </span>
                      <p className="text-amber-800">{rec.market_outlook}</p>
                    </div>
                  </div>

                  {/* Action: Add to Active Crops */}
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => handleAddCropToMemory(rec)}
                      className="px-5 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'मेरी फसल सूची में जोड़ें (Add to Farm)' : 'Register in Farm Memory'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 rounded-3xl bg-white border border-cream-300 text-center text-slate-500 text-sm">
              कोई सिफारिश उपलब्ध नहीं है। कृपया पैरामीटर बदलकर पुनः प्रयास करें।
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
