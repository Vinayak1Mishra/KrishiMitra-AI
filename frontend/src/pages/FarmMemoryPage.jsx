import React, { useState, useEffect } from 'react';
import { 
  Brain, Sprout, MapPin, Layers, Droplets, FlaskConical, 
  Plus, Trash2, Edit3, Save, CheckCircle2, AlertCircle, RefreshCw, X 
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function FarmMemoryPage({ onNavigateAdvisor }) {
  const { lang, t } = useLanguage();
  const { user } = useAuth();

  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [soil, setSoil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [error, setError] = useState('');

  // Crop Modal state
  const [addCropModal, setAddCropModal] = useState(false);
  const [newCropName, setNewCropName] = useState('Soybean');
  const [newVariety, setNewVariety] = useState('JS 20-34');
  const [newSeason, setNewSeason] = useState('Kharif');
  const [newArea, setNewArea] = useState('2.5');
  const [newStage, setNewStage] = useState('flowering');

  // Soil Edit state
  const [editingSoil, setEditingSoil] = useState(false);
  const [soilPh, setSoilPh] = useState(7.3);
  const [soilN, setSoilN] = useState(260);
  const [soilP, setSoilP] = useState(22);
  const [soilK, setSoilK] = useState(310);
  const [soilOC, setSoilOC] = useState(0.62);

  const loadData = async () => {
    setLoading(true);
    try {
      const farmsRes = await api.getFarms();
      setFarms(farmsRes || []);
      if (farmsRes && farmsRes.length > 0) {
        const farmId = farmsRes[0].id;
        const [cropsRes, soilRes] = await Promise.all([
          api.getCrops(farmId).catch(() => []),
          api.getSoilProfile(farmId).catch(() => null),
        ]);
        setCrops(cropsRes || []);
        if (soilRes) {
          setSoil(soilRes);
          setSoilPh(soilRes.soil_ph || 7.3);
          setSoilN(soilRes.nitrogen || 260);
          setSoilP(soilRes.phosphorus || 22);
          setSoilK(soilRes.potassium || 310);
          setSoilOC(soilRes.organic_carbon_percent || 0.62);
        }
      }
    } catch (err) {
      console.warn('Fallback memory mode active:', err);
      // Demo fallback
      setFarms([{
        id: 'f-demo',
        name: 'Ramesh Patel Farm (Sanwer)',
        location_village: user?.village || 'Sanwer',
        location_district: user?.district || 'Indore',
        location_state: 'Madhya Pradesh',
        total_land_area: user?.land_area_acres || 4.5,
        land_unit: 'acre',
        soil_type: user?.soil_type || 'Deep Black Cotton Soil',
        irrigation_type: 'Tubewell',
        irrigation_available: true,
      }]);
      setCrops([
        { id: 'c1', crop_name: 'Soybean', variety: 'JS 20-34', season: 'Kharif', growth_stage: 'flowering', area_allocated_acres: 2.5 },
        { id: 'c2', crop_name: 'Wheat (Sharbati)', variety: 'GW 322', season: 'Rabi', growth_stage: 'sowing_planned', area_allocated_acres: 2.0 }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const primaryFarm = farms[0] || {};

  const handleSaveSoil = async () => {
    if (!primaryFarm.id) return;
    try {
      setError('');
      await api.saveSoilProfile(primaryFarm.id, {
        farm_id: primaryFarm.id,
        soil_type: primaryFarm.soil_type || 'Deep Black Soil',
        soil_ph: parseFloat(soilPh),
        nitrogen: parseFloat(soilN),
        phosphorus: parseFloat(soilP),
        potassium: parseFloat(soilK),
        organic_carbon_percent: parseFloat(soilOC),
      });
      setEditingSoil(false);
      setSaveSuccess(lang === 'hi' ? 'मिट्टी की जांच जानकारी सफलतापूर्वक सहेजी गई!' : 'Soil profile updated in Farm Memory!');
      loadData();
      setTimeout(() => setSaveSuccess(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to update soil');
    }
  };

  const handleAddCrop = async (e) => {
    e.preventDefault();
    if (!primaryFarm.id) return;
    try {
      await api.addCrop(primaryFarm.id, {
        farm_id: primaryFarm.id,
        crop_name: newCropName,
        variety: newVariety,
        season: newSeason,
        area_allocated_acres: parseFloat(newArea) || 1.0,
        growth_stage: newStage,
      });
      setAddCropModal(false);
      setSaveSuccess(lang === 'hi' ? 'नई फसल सफलतापूर्वक खेत मेमोरी में जोड़ी गई!' : 'Crop cycle added to Farm Memory!');
      loadData();
      setTimeout(() => setSaveSuccess(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to add crop');
    }
  };

  const handleDeleteCrop = async (cropId) => {
    try {
      await api.deleteCrop(cropId);
      setCrops((prev) => prev.filter((c) => c.id !== cropId));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      
      {/* Page Title & Context Banner */}
      <div className="bg-gradient-to-r from-forest-900 to-forest-800 text-white rounded-3xl p-6 sm:p-8 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amberGold-400 text-forest-950 flex items-center gap-1.5 shadow-sm">
              <Brain className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'पर्सनल फार्म मेमोरी' : 'Personal Farm Memory Engine'}
            </span>
            <span className="text-xs text-cream-200">
              {primaryFarm.location_district || 'Indore'}, MP
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black">
            {lang === 'hi' ? 'मेरा खेत और मिट्टी प्रोफाइल' : 'My Farm & Soil Profile'}
          </h1>
          <p className="text-xs sm:text-sm text-leaf-200/90 max-w-2xl leading-relaxed">
            {lang === 'hi' 
              ? 'यहाँ दर्ज की गई जानकारी को कृषि मित्र AI हमेशा याद रखता है। रोग निदान, खाद सुझाव और फसल सलाह देते समय AI सीधे इस मेमोरी का उपयोग करता है।'
              : 'This agricultural context is automatically leveraged across AI conversations, diagnostic scans, and ML crop advisories without asking repetitive questions.'}
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition-colors self-start md:self-auto"
          title="Refresh Memory"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid: Farm Profile + Soil Test Lab */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Farm Details (1 Col) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
          <div className="flex items-center justify-between border-b border-cream-200 pb-4">
            <h3 className="text-lg font-extrabold text-forest-950 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-leaf-500" />
              <span>{lang === 'hi' ? 'खेत का विवरण' : 'Farm Details'}</span>
            </h3>
            <span className="text-xs font-bold text-forest-800 bg-leaf-100 px-2.5 py-1 rounded-full">
              {primaryFarm.total_land_area || 4.5} {primaryFarm.land_unit || 'Acre'}
            </span>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <span className="text-xs text-earth-600 font-semibold block uppercase">
                {lang === 'hi' ? 'खेत का नाम / पहचान' : 'Farm Name'}
              </span>
              <p className="font-bold text-forest-950 text-base">{primaryFarm.name || 'My Primary Farm'}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <span className="text-xs text-earth-600 font-semibold block uppercase">
                  {lang === 'hi' ? 'गांव' : 'Village'}
                </span>
                <p className="font-bold text-slate-800">{primaryFarm.location_village || 'Sanwer'}</p>
              </div>
              <div>
                <span className="text-xs text-earth-600 font-semibold block uppercase">
                  {lang === 'hi' ? 'जिला / राज्य' : 'District'}
                </span>
                <p className="font-bold text-slate-800">{primaryFarm.location_district || 'Indore'}, MP</p>
              </div>
            </div>

            <div className="pt-2">
              <span className="text-xs text-earth-600 font-semibold block uppercase">
                {lang === 'hi' ? 'मिट्टी का प्रकार' : 'Soil Category'}
              </span>
              <p className="font-bold text-slate-800">{primaryFarm.soil_type || 'काली मिट्टी (Deep Black Soil)'}</p>
            </div>

            <div className="pt-2">
              <span className="text-xs text-earth-600 font-semibold block uppercase">
                {lang === 'hi' ? 'सिंचाई की सुविधा' : 'Irrigation Mode'}
              </span>
              <p className="font-bold text-slate-800">{primaryFarm.irrigation_type || 'ट्यूवबेल / ड्रिप सिंचाई'}</p>
            </div>
          </div>
        </div>

        {/* Right Col: Soil Health Test Card (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
          <div className="flex items-center justify-between border-b border-cream-200 pb-4">
            <div>
              <h3 className="text-lg font-extrabold text-forest-950 flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-leaf-500" />
                <span>{lang === 'hi' ? 'मृदा स्वास्थ्य कार्ड (Soil Health Test)' : 'Soil Health Metrics'}</span>
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'hi' ? 'कृषि विज्ञान केंद्र (KVK) परीक्षण के अनुसार NPK व pH मान' : 'Laboratory chemical nutrient test records'}
              </p>
            </div>

            {!editingSoil ? (
              <button
                onClick={() => setEditingSoil(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-forest-900 bg-cream-200 hover:bg-cream-300 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'मान बदलें' : 'Edit Values'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditingSoil(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-cream-200"
                >
                  {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  onClick={handleSaveSoil}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-forest-900 text-white hover:bg-forest-800 shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'सहेजें' : 'Save'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Soil Nutrient Parameters Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-cream-50 border border-cream-300 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">
                pH मान (Acidity)
              </span>
              {editingSoil ? (
                <input
                  type="number"
                  step="0.1"
                  value={soilPh}
                  onChange={(e) => setSoilPh(e.target.value)}
                  className="w-full p-2 border rounded-lg text-sm font-bold text-forest-950 bg-white"
                />
              ) : (
                <p className="text-2xl font-black text-forest-950">{soilPh}</p>
              )}
              <span className="text-[10px] text-emerald-700 font-bold block">
                {soilPh >= 6.5 && soilPh <= 7.5 ? 'सामान्य (Neutral/Ideal)' : 'जांच आवश्यक'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-cream-50 border border-cream-300 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">
                नाइट्रोजन (N)
              </span>
              {editingSoil ? (
                <input
                  type="number"
                  value={soilN}
                  onChange={(e) => setSoilN(e.target.value)}
                  className="w-full p-2 border rounded-lg text-sm font-bold text-forest-950 bg-white"
                />
              ) : (
                <p className="text-2xl font-black text-forest-950">{soilN} <span className="text-xs font-medium text-slate-500">kg/ha</span></p>
              )}
              <span className="text-[10px] text-slate-500 block">मानक: 240-280 kg/ha</span>
            </div>

            <div className="p-4 rounded-2xl bg-cream-50 border border-cream-300 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">
                फास्फोरस (P)
              </span>
              {editingSoil ? (
                <input
                  type="number"
                  value={soilP}
                  onChange={(e) => setSoilP(e.target.value)}
                  className="w-full p-2 border rounded-lg text-sm font-bold text-forest-950 bg-white"
                />
              ) : (
                <p className="text-2xl font-black text-forest-950">{soilP} <span className="text-xs font-medium text-slate-500">kg/ha</span></p>
              )}
              <span className="text-[10px] text-slate-500 block">मानक: 18-25 kg/ha</span>
            </div>

            <div className="p-4 rounded-2xl bg-cream-50 border border-cream-300 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase block">
                पोटाश (K)
              </span>
              {editingSoil ? (
                <input
                  type="number"
                  value={soilK}
                  onChange={(e) => setSoilK(e.target.value)}
                  className="w-full p-2 border rounded-lg text-sm font-bold text-forest-950 bg-white"
                />
              ) : (
                <p className="text-2xl font-black text-forest-950">{soilK} <span className="text-xs font-medium text-slate-500">kg/ha</span></p>
              )}
              <span className="text-[10px] text-slate-500 block">मानक: 280-320 kg/ha</span>
            </div>
          </div>

          {/* Quick Call to Action to Crop Advisor */}
          <div className="p-4 rounded-2xl bg-leaf-50 border border-leaf-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs space-y-0.5">
              <span className="font-bold text-forest-950 block text-sm">
                {lang === 'hi' ? 'इस मिट्टी प्रोफाइल अनुसार फसलें देखना चाहते हैं?' : 'Want AI Crop Recommendations for this soil?'}
              </span>
              <p className="text-slate-600">
                {lang === 'hi' ? 'हमारा रैंडम फॉरेस्ट ML मॉडल 95.14% सटीकता से सर्वश्रेष्ठ फसल सुझाएगा।' : 'Our Random Forest ML engine will rank the highest-yielding crops.'}
              </p>
            </div>
            <button
              onClick={onNavigateAdvisor}
              className="px-5 py-2.5 rounded-xl bg-forest-900 text-white font-bold text-xs hover:bg-forest-800 transition-all shrink-0 shadow-sm"
            >
              {lang === 'hi' ? 'फसल सिफारिश देखें →' : 'Smart Crop Advisor →'}
            </button>
          </div>
        </div>

      </div>

      {/* =====================================================================
          ACTIVE REGISTERED CROPS (FARM MEMORY CROP CYCLES)
         ===================================================================== */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-cream-300 shadow-soft space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cream-200 pb-4">
          <div>
            <h3 className="text-xl font-extrabold text-forest-950 flex items-center gap-2">
              <Sprout className="w-6 h-6 text-leaf-500" />
              <span>{lang === 'hi' ? 'खेत में सक्रिय फसलें (Registered Crops)' : 'Active Farm Crops'}</span>
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'hi' ? 'AI सहायक इन फसलों की वर्तमान अवस्था को याद रखकर उपचार बताता है।' : 'The AI automatically uses these active crops for follow-up questions and diagnoses.'}
            </p>
          </div>

          <button
            onClick={() => setAddCropModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-forest-900 text-white font-bold text-sm hover:bg-forest-800 transition-all shadow-soft self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'hi' ? 'नई फसल जोड़ें' : 'Register New Crop'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {crops.map((c, i) => (
            <div 
              key={c.id || i}
              className="p-6 rounded-2xl border border-cream-300 bg-cream-50/70 hover:border-leaf-400 hover:shadow-soft transition-all space-y-4 relative group"
            >
              <button
                onClick={() => handleDeleteCrop(c.id)}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100"
                title="Remove Crop"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-leaf-100 text-forest-900 flex items-center justify-center font-bold text-lg">
                  🌱
                </div>
                <div>
                  <h4 className="text-lg font-bold text-forest-950">{c.crop_name}</h4>
                  <span className="text-xs text-earth-600 font-semibold">{c.variety || 'Standard Hybrid'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-cream-200">
                <div>
                  <span className="text-slate-500 block">मौसम (Season):</span>
                  <span className="font-bold text-slate-800">{c.season}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">रकाबा (Area):</span>
                  <span className="font-bold text-slate-800">{c.area_allocated_acres || 2.0} Acres</span>
                </div>
                <div className="col-span-2 pt-1">
                  <span className="text-slate-500 block">अवस्था (Growth Stage):</span>
                  <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full bg-leaf-100 text-forest-900 font-bold">
                    {c.growth_stage || 'Vegetative'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* =====================================================================
          ADD CROP MODAL
         ===================================================================== */}
      {addCropModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-cream-300 p-6 space-y-4">
            <button
              onClick={() => setAddCropModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-xl bg-cream-200 hover:bg-cream-300 text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-forest-950">
              {lang === 'hi' ? 'खेत में नई फसल दर्ज करें' : 'Add Crop to Farm Memory'}
            </h3>

            <form onSubmit={handleAddCrop} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'hi' ? 'फसल का नाम (Crop Name)' : 'Crop Name'} *
                </label>
                <select
                  value={newCropName}
                  onChange={(e) => setNewCropName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-cream-300 bg-white font-medium"
                >
                  <option value="Soybean">सोयाबीन (Soybean)</option>
                  <option value="Wheat (Sharbati)">गेहूं शरबती (Wheat)</option>
                  <option value="Chickpea / Gram">चना (Gram/Chana)</option>
                  <option value="Maize">मक्का (Corn/Maize)</option>
                  <option value="Mustard">सरसों (Mustard)</option>
                  <option value="Cotton">कपास (Cotton)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'hi' ? 'किस्म / वैरायटी (Variety)' : 'Variety'}
                </label>
                <input
                  type="text"
                  value={newVariety}
                  onChange={(e) => setNewVariety(e.target.value)}
                  placeholder="e.g. JS 20-34 or GW 322"
                  className="w-full p-2.5 rounded-xl border border-cream-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'hi' ? 'मौसम (Season)' : 'Season'}
                  </label>
                  <select
                    value={newSeason}
                    onChange={(e) => setNewSeason(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-cream-300 bg-white"
                  >
                    <option value="Kharif">खरीफ (Kharif)</option>
                    <option value="Rabi">रबी (Rabi)</option>
                    <option value="Zaid">जायद (Zaid)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'hi' ? 'रकबा (Acres)' : 'Area (Acres)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-cream-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'hi' ? 'विकास अवस्था (Growth Stage)' : 'Growth Stage'}
                </label>
                <select
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-cream-300 bg-white"
                >
                  <option value="sowing_planned">बुवाई की योजना (Sowing Planned)</option>
                  <option value="vegetative">वानस्पतिक वृद्धि (Vegetative)</option>
                  <option value="flowering">फूल आने की अवस्था (Flowering)</option>
                  <option value="pod_grain_fill">दाना / फली भराव (Grain Filling)</option>
                  <option value="maturity_harvest">परिपक्वता / कटाई (Harvesting)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-forest-900 text-white font-bold hover:bg-forest-800 transition-all mt-2"
              >
                {lang === 'hi' ? 'मेमोरी में सहेजें' : 'Save to Farm Memory'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
