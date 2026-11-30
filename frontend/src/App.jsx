import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import VoiceButtonModal from './components/VoiceButtonModal';
import WhatsAppSimModal from './components/WhatsAppSimModal';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import FarmMemoryPage from './pages/FarmMemoryPage';
import CropAdvisorPage from './pages/CropAdvisorPage';
import CropDoctorPage from './pages/CropDoctorPage';
import AssistantPage from './pages/AssistantPage';
import MandiYieldPage from './pages/MandiYieldPage';
import AdminPage from './pages/AdminPage';
import ProduceCounterPage from './pages/ProduceCounterPage';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { Mic, MessageSquare } from 'lucide-react';

function MainApp() {
  const [activePage, setActivePage] = useState('landing');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const { lang } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col justify-between bg-cream">
      {/* Navigation */}
      <Navbar 
        activePage={activePage} 
        setActivePage={setActivePage} 
        onOpenVoice={() => setVoiceOpen(true)} 
      />

      {/* Main Page Content */}
      <main className="flex-grow">
        {activePage === 'landing' && (
          <LandingPage 
            onGoDashboard={() => setActivePage('dashboard')} 
            onOpenVoice={() => setVoiceOpen(true)}
          />
        )}
        {activePage === 'dashboard' && (
          <DashboardPage 
            onOpenVoice={() => setVoiceOpen(true)}
            onScanClick={() => setActivePage('crop-doctor')}
          />
        )}
        {activePage === 'crop-doctor' && (
          <CropDoctorPage />
        )}
        {activePage === 'produce-counter' && (
          <ProduceCounterPage />
        )}
        {activePage === 'farm-memory' && (
          <FarmMemoryPage 
            onNavigateAdvisor={() => setActivePage('crop-advisor')}
          />
        )}
        {activePage === 'crop-advisor' && (
          <CropAdvisorPage 
            onNavigateFarmMemory={() => setActivePage('farm-memory')}
          />
        )}
        {activePage === 'assistant' && (
          <AssistantPage />
        )}
        {activePage === 'mandi-yield' && (
          <MandiYieldPage />
        )}
        {activePage === 'admin' && (
          <AdminPage />
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* Authentication Modal */}
      <AuthModal />

      {/* Voice Assistant Modal */}
      <VoiceButtonModal 
        isOpen={voiceOpen} 
        onClose={() => setVoiceOpen(false)} 
      />

      {/* WhatsApp Cloud API Simulator Modal */}
      <WhatsAppSimModal
        isOpen={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
      />

      {/* Floating Action Triggers */}
      <div className="fixed bottom-6 right-6 z-30 flex flex-col items-end gap-3">
        {/* WhatsApp Cloud AI Trigger */}
        <button
          onClick={() => setWhatsappOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#075E54] hover:bg-[#128C7E] text-white font-bold shadow-soft-lg hover:shadow-glow transition-all hover:scale-105 border border-emerald-400/40"
          title="WhatsApp AI Assistant"
        >
          <div className="w-8 h-8 rounded-full bg-emerald-400 text-forest-950 flex items-center justify-center font-bold text-xs">
            WA
          </div>
          <span className="text-xs pr-1 hidden sm:inline">
            WhatsApp AI
          </span>
        </button>

        {/* Voice AI Trigger */}
        <button
          onClick={() => setVoiceOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-forest-900 hover:bg-forest-800 text-white font-bold shadow-soft-lg hover:shadow-glow transition-all hover:scale-105 border border-leaf-400/30"
          title={lang === 'hi' ? 'बोलकर पूछें' : 'Voice Assistant'}
        >
          <div className="w-8 h-8 rounded-full bg-leaf-500 text-forest-950 flex items-center justify-center animate-pulse">
            <Mic className="w-4 h-4" />
          </div>
          <span className="text-xs pr-1 hidden sm:inline">
            {lang === 'hi' ? 'बोलकर पूछें' : 'Voice AI'}
          </span>
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </LanguageProvider>
  );
}
