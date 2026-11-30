import React, { useState } from 'react';
import { 
  Camera, Upload, Sparkles, CheckCircle2, AlertCircle, 
  RefreshCw, Layers, TrendingUp, IndianRupee, Scale, 
  HelpCircle, Image as ImageIcon, Loader2, ArrowRight, Eye
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';

const CROPS = [
  { id: 'tomato', nameHi: 'टमाटर', nameEn: 'Tomato', emoji: '🍅', avgWeight: '90g', rate: '₹24/kg' },
  { id: 'apple', nameHi: 'सेब', nameEn: 'Apple', emoji: '🍎', avgWeight: '160g', rate: '₹85/kg' },
  { id: 'orange', nameHi: 'संतरा', nameEn: 'Orange', emoji: '🍊', avgWeight: '150g', rate: '₹42/kg' },
  { id: 'banana', nameHi: 'केला', nameEn: 'Banana', emoji: '🍌', avgWeight: '120g', rate: '₹22/kg' },
  { id: 'corn', nameHi: 'मक्का भुट्टा', nameEn: 'Corn Cob', emoji: '🌽', avgWeight: '220g', rate: '₹21/kg' },
  { id: 'pod', nameHi: 'सोयाबीन/चना फली', nameEn: 'Pods', emoji: '🌱', avgWeight: '15g', rate: '₹48/kg' }
];

export default function ProduceCounterPage() {
  const { lang } = useLanguage();

  const [selectedCrop, setSelectedCrop] = useState('tomato');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('annotated'); // 'annotated' | 'original'

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setError('');
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError(lang === 'hi' ? 'कृपया पहले फसल की तस्वीर चुनें!' : 'Please select an image first!');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('crop_hint', selectedCrop);

    try {
      const res = await api.detectProduce(formData);
      if (res?.data) {
        setResult(res.data);
      } else {
        throw new Error('No data received from detector');
      }
    } catch (err) {
      console.error(err);
      setError(err.message || (lang === 'hi' ? 'विश्लेषण में त्रुटि हुई' : 'Detection failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getSampleProduce();
      if (res?.data) {
        setResult(res.data);
        setSelectedCrop(res.data.crop || 'tomato');
      }
    } catch (err) {
      console.error(err);
      setError('Could not load sample scan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-emerald-50/20 to-stone-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Phase 11 • YOLOv8 Computer Vision Engine
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
                {lang === 'hi' ? 'उपज एवं फल गणना AI' : 'Produce & Fruit Counter AI'}
              </h1>
              <p className="mt-2 text-stone-600 text-sm sm:text-base max-w-2xl">
                {lang === 'hi'
                  ? 'फसलों व फलोद्यान की तस्वीर अपलोड करें। YOLOv8 AI द्वारा फलों/फलियों की संख्या, पकने की अवस्था, कुल वजन एवं मंडी मूल्य का त्वरित सटीक अनुमान लगाएं।'
                  : 'Upload orchard or field photos. YOLOv8 AI automatically counts fruit/produce, detects ripeness stages, and estimates harvest yield & mandi revenue.'}
              </p>
            </div>

            <button
              onClick={handleLoadSample}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-sm font-semibold rounded-xl border border-emerald-200 transition-all shadow-sm self-start md:self-auto"
            >
              <Sparkles className="w-4 h-4 text-emerald-600" />
              {lang === 'hi' ? 'डेमो सैंपल लोड करें' : 'Load Demo Sample'}
            </button>
          </div>
        </div>

        {/* Crop Selection Selector */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
            {lang === 'hi' ? '1. फसल / उत्पाद का प्रकार चुनें' : '1. Select Crop / Produce Type'}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {CROPS.map((c) => {
              const active = selectedCrop === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => { setSelectedCrop(c.id); setResult(null); }}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    active 
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm ring-2 ring-emerald-500/20' 
                      : 'border-stone-200 hover:border-stone-300 bg-white text-stone-700'
                  }`}
                >
                  <div className="text-2xl mb-1">{c.emoji}</div>
                  <div className="font-bold text-sm">{lang === 'hi' ? c.nameHi : c.nameEn}</div>
                  <div className="text-[11px] text-stone-500 mt-0.5">{c.rate}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Upload & Action Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                {lang === 'hi' ? '2. फोटो अपलोड करें' : '2. Upload Photo'}
              </label>

              {previewUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-900 aspect-video flex items-center justify-center group">
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <label className="px-3 py-1.5 bg-white/90 text-stone-900 rounded-lg text-xs font-semibold cursor-pointer hover:bg-white transition-colors">
                      {lang === 'hi' ? 'बदलें' : 'Change'}
                      <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </label>
                  </div>
                </div>
              ) : (
                <label className="border-2 border-dashed border-stone-300 hover:border-emerald-500 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer bg-stone-50/50 hover:bg-emerald-50/30 transition-all text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-semibold text-stone-800 text-sm block">
                      {lang === 'hi' ? 'फोटो खींचें या अपलोड करें' : 'Take or upload photo'}
                    </span>
                    <span className="text-xs text-stone-500 block mt-1">
                      JPG, PNG, WebP (Max 10MB)
                    </span>
                  </div>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              )}

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                onClick={handleAnalyze}
                disabled={loading || !selectedFile}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-300 text-white font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{lang === 'hi' ? 'YOLO विज़न विश्लेषण जारी...' : 'Analyzing with YOLOv8...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>{lang === 'hi' ? 'गणना व विश्लेषण शुरू करें' : 'Count & Analyze Produce'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results Display Area */}
          <div className="lg:col-span-7">
            {result ? (
              <div className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-sm space-y-6">
                
                {/* Visual Image View with View Mode Toggle */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      {lang === 'hi' ? 'कंप्यूटर विज़न बाउंडिंग बॉक्स' : 'YOLO Computer Vision Output'}
                    </span>
                    {previewUrl && (
                      <div className="inline-flex rounded-lg border border-stone-200 p-0.5 bg-stone-50 text-xs">
                        <button
                          onClick={() => setViewMode('annotated')}
                          className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                            viewMode === 'annotated' ? 'bg-white shadow-sm text-emerald-800' : 'text-stone-600'
                          }`}
                        >
                          {lang === 'hi' ? 'पहचान बॉक्स' : 'Detections'}
                        </button>
                        <button
                          onClick={() => setViewMode('original')}
                          className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                            viewMode === 'original' ? 'bg-white shadow-sm text-emerald-800' : 'text-stone-600'
                          }`}
                        >
                          {lang === 'hi' ? 'मूल फोटो' : 'Original'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl overflow-hidden border border-stone-200 bg-stone-900 aspect-video flex items-center justify-center relative">
                    <img
                      src={viewMode === 'annotated' ? result.annotated_image_url : (previewUrl || result.annotated_image_url)}
                      alt="Detections"
                      className="w-full h-full object-contain"
                    />
                    <div className="absolute top-2 right-2 bg-stone-900/80 backdrop-blur text-white text-[11px] px-2.5 py-1 rounded-full font-mono border border-white/10">
                      {result.model_engine || 'YOLOv8n'}
                    </div>
                  </div>
                </div>

                {/* 4 Metric Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 bg-emerald-50/70 border border-emerald-100 rounded-xl text-center">
                    <div className="text-xs text-emerald-700 font-semibold">{lang === 'hi' ? 'कुल संख्या' : 'Total Count'}</div>
                    <div className="text-2xl font-black text-emerald-900 mt-1">{result.total_count}</div>
                    <div className="text-[11px] text-emerald-600 mt-0.5">{result.crop_name_hi}</div>
                  </div>

                  <div className="p-3.5 bg-amber-50/70 border border-amber-100 rounded-xl text-center">
                    <div className="text-xs text-amber-700 font-semibold">{lang === 'hi' ? 'पकने की दर' : 'Harvest Ready'}</div>
                    <div className="text-2xl font-black text-amber-900 mt-1">{result.harvest_readiness_pct}%</div>
                    <div className="text-[11px] text-amber-600 mt-0.5">{result.maturity_breakdown?.ripe || 0} पके हुए</div>
                  </div>

                  <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl text-center">
                    <div className="text-xs text-blue-700 font-semibold">{lang === 'hi' ? 'अनुमानित वजन' : 'Est. Weight'}</div>
                    <div className="text-2xl font-black text-blue-900 mt-1">{result.estimated_weight_kg} <span className="text-xs font-normal">kg</span></div>
                    <div className="text-[11px] text-blue-600 mt-0.5">गुच्छा/शाखा</div>
                  </div>

                  <div className="p-3.5 bg-purple-50/70 border border-purple-100 rounded-xl text-center">
                    <div className="text-xs text-purple-700 font-semibold">{lang === 'hi' ? 'मंडी आय' : 'Mandi Value'}</div>
                    <div className="text-2xl font-black text-purple-900 mt-1">₹{result.estimated_market_value_inr}</div>
                    <div className="text-[11px] text-purple-600 mt-0.5">@ ₹{result.mandi_rate_per_kg}/kg</div>
                  </div>
                </div>

                {/* Ripeness Distribution Bar */}
                <div className="space-y-2 p-4 bg-stone-50 rounded-xl border border-stone-200">
                  <div className="flex justify-between items-center text-xs font-semibold text-stone-700">
                    <span>{lang === 'hi' ? 'परिपक्वता वितरण (Ripeness Breakdown)' : 'Ripeness Breakdown'}</span>
                    <span>{result.ideal_harvest_stage}</span>
                  </div>

                  <div className="h-3 w-full bg-stone-200 rounded-full overflow-hidden flex">
                    <div 
                      style={{ width: `${(result.maturity_breakdown.ripe / result.total_count) * 100}%` }} 
                      className="bg-red-500 h-full" 
                      title="Ripe" 
                    />
                    <div 
                      style={{ width: `${(result.maturity_breakdown.turning / result.total_count) * 100}%` }} 
                      className="bg-amber-400 h-full" 
                      title="Turning" 
                    />
                    <div 
                      style={{ width: `${(result.maturity_breakdown.unripe / result.total_count) * 100}%` }} 
                      className="bg-emerald-500 h-full" 
                      title="Unripe" 
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="flex items-center gap-1.5 text-red-700 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
                      {lang === 'hi' ? 'पका' : 'Ripe'}: {result.maturity_breakdown.ripe}
                    </span>
                    <span className="flex items-center gap-1.5 text-amber-700 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                      {lang === 'hi' ? 'अधपका' : 'Turning'}: {result.maturity_breakdown.turning}
                    </span>
                    <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                      {lang === 'hi' ? 'कच्चा' : 'Unripe'}: {result.maturity_breakdown.unripe}
                    </span>
                  </div>
                </div>

                {/* Harvesting Advisory Banner */}
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-emerald-950">
                    <div className="font-bold mb-0.5">
                      {lang === 'hi' ? 'तुड़ाई एवं विपणन सलाह' : 'Harvesting & Market Advisory'}
                    </div>
                    <div>{lang === 'hi' ? result.advisory_hi : result.advisory_en}</div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-white rounded-2xl p-10 border border-dashed border-stone-300 text-center flex flex-col items-center justify-center text-stone-500 h-full min-h-[380px]">
                <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
                  <ImageIcon className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-stone-800 text-base">
                  {lang === 'hi' ? 'कोई परिणाम लोड नहीं है' : 'No Analysis Loaded'}
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mt-1">
                  {lang === 'hi'
                    ? 'बाईं ओर फोटो अपलोड करें या तुरंत देखने के लिए "डेमो सैंपल लोड करें" बटन दबाएं।'
                    : 'Upload a crop photo on the left or click "Load Demo Sample" for an instant demonstration.'}
                </p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
