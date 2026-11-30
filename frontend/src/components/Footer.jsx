import React from 'react';
import { Sprout, Phone, MapPin, Mail, ExternalLink, ShieldCheck, Heart } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { lang, t } = useLanguage();

  return (
    <footer className="bg-forest-950 text-cream-200 border-t border-forest-900 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          
          {/* Col 1: Brand & Mission */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-forest-800 flex items-center justify-center">
                <Sprout className="w-6 h-6 text-leaf-400" />
              </div>
              <span className="text-2xl font-black text-white">
                {t('brand')}
              </span>
            </div>
            <p className="text-sm text-leaf-200/80 leading-relaxed">
              {lang === 'hi' 
                ? 'मध्य प्रदेश के लाखों किसानों के लिए समर्पित डिजिटल कृषि मित्र। प्रारंभिक रोग पहचान, व्यक्तिगत खेत मेमोरी और आधुनिक AI सलाह।'
                : 'Empowering Indian farmers with real-time AI disease diagnostics, personal farm memory, and personalized agronomy advice.'}
            </p>
            <div className="flex items-center gap-2 text-xs text-amberGold-400 bg-forest-900/80 px-3 py-2 rounded-xl border border-forest-800">
              <ShieldCheck className="w-4 h-4" />
              <span>ICAR & KVK प्रमाणित कृषि वैज्ञानिक सिद्धांतों पर आधारित</span>
            </div>
          </div>

          {/* Col 2: Government & KVK Helplines */}
          <div className="space-y-4">
            <h4 className="text-base font-bold text-white tracking-wide uppercase border-b border-forest-800 pb-2">
              {lang === 'hi' ? 'महत्वपूर्ण किसान हेल्पलाइन' : 'Agricultural Helplines'}
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-leaf-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white block">1800-180-1551</span>
                  <span className="text-xs text-leaf-200/70">किसान कॉल सेंटर (Kisan Call Centre - Toll Free)</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-leaf-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white block">कृषि विज्ञान केंद्र (KVK) कस्तूरबाग्राम</span>
                  <span className="text-xs text-leaf-200/70">इंदौर, मध्य प्रदेश - 452020</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-leaf-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-white block">1962</span>
                  <span className="text-xs text-leaf-200/70">पशुपालन एवं पशुधन हेल्पलाइन</span>
                </div>
              </li>
            </ul>
          </div>

          {/* Col 3: Supported Crops */}
          <div className="space-y-4">
            <h4 className="text-base font-bold text-white tracking-wide uppercase border-b border-forest-800 pb-2">
              {lang === 'hi' ? 'समर्थित मुख्य फसलें' : 'Supported Crops'}
            </h4>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-lg bg-forest-900 border border-forest-800 text-leaf-300 font-semibold">
                🌱 सोयाबीन (Soybean JS 20-34)
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-forest-900 border border-forest-800 text-leaf-300 font-semibold">
                🌾 गेहूं (Wheat Sharbati GW 322)
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-forest-900 border border-forest-800 text-leaf-300 font-semibold">
                🌿 चना / ग्राम (Desi & Kabuli Gram)
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-forest-900 border border-forest-800 text-leaf-300 font-semibold">
                🍅 टमाटर (Tomato Hybrid)
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-forest-900 border border-forest-800 text-leaf-300 font-semibold">
                🥔 आलू (Potato Kufri)
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-forest-900 border border-forest-800 text-leaf-300 font-semibold">
                🌽 मक्का (Corn / Maize)
              </span>
            </div>
          </div>

          {/* Col 4: Tech & Academic Details */}
          <div className="space-y-4">
            <h4 className="text-base font-bold text-white tracking-wide uppercase border-b border-forest-800 pb-2">
              {lang === 'hi' ? 'प्रौद्योगिकी एवं वास्तुकला' : 'Engineering Stack'}
            </h4>
            <p className="text-xs text-leaf-200/80 leading-relaxed">
              B.Tech Major Capstone Platform. Built with Python FastAPI, MongoDB Motor, MobileNetV2 / EfficientNet-B0 transfer learning, and Meta WhatsApp Cloud API.
            </p>
            <div className="pt-2 text-xs text-leaf-400 font-mono">
              v1.0.0 | Indore, Madhya Pradesh
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-forest-900 flex flex-col sm:flex-row items-center justify-between text-xs text-leaf-200/60 gap-4">
          <p>© 2026 {t('brand')} — सर्वाधिकार सुरक्षित (All Rights Reserved).</p>
          <div className="flex items-center gap-1 text-leaf-300">
            <span>Made with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 mx-0.5" />
            <span>for Indian Farmers</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
