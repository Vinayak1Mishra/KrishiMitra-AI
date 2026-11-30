import React, { useState } from 'react';
import { X, User, Lock, Mail, Phone, MapPin, Layers, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function AuthModal() {
  const { authModalOpen, authMode, closeAuth, openAuth, login, register } = useAuth();
  const { lang, t } = useLanguage();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('Sanwer');
  const [district, setDistrict] = useState('Indore');
  const [landArea, setLandArea] = useState('3.5');
  const [soilType, setSoilType] = useState('Deep Black Soil (Regur)');

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (authMode === 'login') {
        await login({ email, password });
      } else {
        await register({
          name,
          email,
          phone,
          password,
          preferred_language: lang,
          village,
          district,
          state: 'Madhya Pradesh',
          land_area_acres: parseFloat(landArea) || 2.0,
          soil_type: soilType,
          irrigation_available: true,
        });
      }
    } catch (err) {
      setError(err.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  // Quick demo filler for presentations/viva
  const fillDemoAccount = () => {
    setEmail('ramesh.patel@krishimitra.ai');
    setPassword('FarmerSecret@123');
    if (authMode === 'register') {
      setName('Ramesh Patel');
      setPhone('9876543210');
      setVillage('Sanwer');
      setDistrict('Indore');
      setLandArea('4.5');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-cream-300 overflow-hidden">
        
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-forest-900 to-forest-800 p-6 text-white relative">
          <button
            onClick={closeAuth}
            className="absolute top-5 right-5 p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <h3 className="text-2xl font-black tracking-tight">
            {authMode === 'login' 
              ? (lang === 'hi' ? 'किसान लॉगिन' : 'Farmer Login')
              : (lang === 'hi' ? 'नया किसान खाता बनाएं' : 'Create Farmer Account')}
          </h3>
          <p className="text-xs text-leaf-200 mt-1">
            {authMode === 'login'
              ? (lang === 'hi' ? 'अपने खेत की मेमोरी और डायग्नोसिस देखने के लिए प्रवेश करें।' : 'Access your farm memory and crop health history.')
              : (lang === 'hi' ? 'रजिस्टर करें और पर्सनल फार्म मेमोरी का लाभ उठाएं।' : 'Register to unlock tailored farm memory and AI guidance.')}
          </p>

          {/* Tab buttons */}
          <div className="flex bg-black/20 p-1 rounded-xl mt-4 max-w-xs">
            <button
              type="button"
              onClick={() => { openAuth('login'); setError(''); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                authMode === 'login' ? 'bg-white text-forest-950 shadow-sm' : 'text-cream-200 hover:text-white'
              }`}
            >
              {lang === 'hi' ? 'लॉग इन' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => { openAuth('register'); setError(''); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                authMode === 'register' ? 'bg-white text-forest-950 shadow-sm' : 'text-cream-200 hover:text-white'
              }`}
            >
              {lang === 'hi' ? 'नया खाता' : 'Register'}
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {authMode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'hi' ? 'किसान का पूरा नाम' : 'Farmer Full Name'} *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Patel"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'hi' ? 'मोबाइल नंबर' : 'Phone Number'} *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-400"
                  />
                </div>
              </div>

              {/* Village & District */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'hi' ? 'गांव (Village)' : 'Village'}
                  </label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="Sanwer"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'hi' ? 'जिला (District - MP)' : 'District'}
                  </label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Indore"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-400"
                  />
                </div>
              </div>

              {/* Land Area & Soil Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'hi' ? 'जमीन (Acre)' : 'Land Area (Acres)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={landArea}
                    onChange={(e) => setLandArea(e.target.value)}
                    placeholder="3.5"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'hi' ? 'मिट्टी का प्रकार' : 'Soil Type'}
                  </label>
                  <select
                    value={soilType}
                    onChange={(e) => setSoilType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-400 bg-white"
                  >
                    <option value="Deep Black Soil (Regur)">काली मिट्टी (Black Soil)</option>
                    <option value="Alluvial Soil">जलोढ़ मिट्टी (Alluvial)</option>
                    <option value="Red and Yellow Soil">लाल-पीली मिट्टी (Red-Yellow)</option>
                    <option value="Loamy Sand">दोमट मिट्टी (Loamy)</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'hi' ? 'ईमेल आईडी' : 'Email Address'} *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ramesh.patel@krishimitra.ai"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'hi' ? 'पासवर्ड' : 'Password'} *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-leaf-400"
              />
            </div>
          </div>

          {/* Quick Viva / Demo Credentials Fill Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={fillDemoAccount}
              className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold text-leaf-500 bg-leaf-50 border border-leaf-200 hover:bg-leaf-100 transition-colors flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? '⚡ डेमो खाता ऑटो-भरें (Viva / Demo)' : '⚡ Auto-fill Sample Credentials'}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-forest-900 text-white font-bold hover:bg-forest-800 transition-all shadow-soft flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('loading')}</span>
              </>
            ) : (
              <span>
                {authMode === 'login'
                  ? (lang === 'hi' ? 'लॉग इन करें' : 'Sign In to Dashboard')
                  : (lang === 'hi' ? 'खाता बनाएं एवं शुरुआत करें' : 'Create Account & Continue')}
              </span>
            )}
          </button>
        </form>

      </div>
    </div>
  );
}
