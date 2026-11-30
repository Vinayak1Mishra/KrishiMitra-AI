import React, { useState } from 'react';
import { Sprout, Globe, User, LogOut, Menu, X, Mic, Brain, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ activePage, setActivePage, onOpenVoice }) {
  const { lang, toggleLang, t } = useLanguage();
  const { user, isAuthenticated, logout, openAuth } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'landing', label: t('nav_home') },
    { id: 'dashboard', label: t('nav_dashboard') },
    { id: 'crop-doctor', label: lang === 'hi' ? 'रोग पहचान' : 'Crop Doctor' },
    { id: 'produce-counter', label: lang === 'hi' ? 'उपज गणना' : 'Produce Counter' },
    { id: 'crop-advisor', label: lang === 'hi' ? 'फसल सलाहकार' : 'Crop Advisor' },
    { id: 'mandi-yield', label: lang === 'hi' ? 'मंडी व पैदावार' : 'Mandi & Yield' },
    { id: 'assistant', label: lang === 'hi' ? 'AI सहायक' : 'AI Assistant' },
    { id: 'farm-memory', label: lang === 'hi' ? 'खेत मेमोरी' : 'My Farm' },
    { id: 'admin', label: lang === 'hi' ? 'एडमिन' : 'Admin' },
  ];

  const handleNav = (id) => {
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-cream-300 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Brand */}
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => handleNav('landing')}
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-forest-800 to-forest-900 flex items-center justify-center shadow-soft group-hover:scale-105 transition-transform">
              <Sprout className="w-7 h-7 text-leaf-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-forest-950 font-sans">
                  {t('brand')}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-leaf-100 text-forest-800 border border-leaf-300">
                  AI 2.0
                </span>
              </div>
              <p className="text-xs text-earth-600 font-medium hidden sm:block">
                {t('tagline')}
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 bg-cream-100 p-1.5 rounded-2xl border border-cream-300">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  activePage === item.id
                    ? 'bg-forest-900 text-white shadow-soft'
                    : 'text-slate-700 hover:text-forest-900 hover:bg-white/80'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Controls: Language, Voice, Auth */}
          <div className="hidden md:flex items-center gap-3">
            {/* Language Switcher */}
            <button
              onClick={toggleLang}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold bg-white border border-cream-300 text-forest-900 hover:bg-cream-200 transition-colors shadow-soft"
              title="भाषा बदलें / Change Language"
            >
              <Globe className="w-4 h-4 text-leaf-500" />
              <span>{lang === 'hi' ? 'English' : 'हिंदी'}</span>
            </button>

            {/* Voice Prompt Button */}
            <button
              onClick={onOpenVoice}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-leaf-100 border border-leaf-300 text-forest-900 hover:bg-leaf-200 transition-all hover:scale-105"
            >
              <Mic className="w-4 h-4 text-forest-800 animate-pulse" />
              <span>{lang === 'hi' ? 'बोलकर पूछें' : 'Voice Assistant'}</span>
            </button>

            {/* User Profile / Auth */}
            {isAuthenticated ? (
              <div className="flex items-center gap-3 bg-cream-100 pl-3 pr-2 py-1.5 rounded-2xl border border-cream-300">
                <div 
                  className="flex items-center gap-2 cursor-pointer"
                  onClick={() => handleNav('farm-memory')}
                >
                  <div className="w-8 h-8 rounded-full bg-forest-800 text-white flex items-center justify-center text-xs font-bold">
                    {user?.name ? user.name[0].toUpperCase() : 'K'}
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-forest-950 leading-tight">
                      {user?.name || 'Farmer'}
                    </p>
                    <p className="text-[10px] text-earth-600 leading-tight">
                      {user?.village ? `${user.village}, MP` : 'Indore, MP'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-white transition-colors"
                  title={t('btn_logout')}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openAuth('login')}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-forest-900 hover:bg-cream-200 transition-colors"
                >
                  {t('btn_login')}
                </button>
                <button
                  onClick={() => openAuth('register')}
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-forest-900 text-white hover:bg-forest-800 shadow-soft transition-all"
                >
                  {t('btn_register')}
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={toggleLang}
              className="p-2 rounded-lg bg-cream-200 text-forest-900 text-xs font-bold"
            >
              {lang === 'hi' ? 'EN' : 'हि'}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl text-forest-950 hover:bg-cream-200"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-cream-300 bg-white px-4 pt-3 pb-6 space-y-3">
          <div className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-4 py-3 rounded-xl text-base font-semibold ${
                  activePage === item.id
                    ? 'bg-forest-900 text-white'
                    : 'text-slate-700 hover:bg-cream-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-cream-200 space-y-2">
            <button
              onClick={() => {
                onOpenVoice();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-leaf-100 text-forest-900 font-bold"
            >
              <Mic className="w-5 h-5 text-forest-800" />
              <span>{lang === 'hi' ? 'बोलकर पूछें (Voice)' : 'Voice Assistant'}</span>
            </button>

            {isAuthenticated ? (
              <button
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-50 text-rose-700 font-bold"
              >
                <LogOut className="w-5 h-5" />
                <span>{t('btn_logout')}</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => {
                    openAuth('login');
                    setMobileMenuOpen(false);
                  }}
                  className="py-3 rounded-xl border border-cream-300 text-forest-900 font-bold text-center"
                >
                  {t('btn_login')}
                </button>
                <button
                  onClick={() => {
                    openAuth('register');
                    setMobileMenuOpen(false);
                  }}
                  className="py-3 rounded-xl bg-forest-900 text-white font-bold text-center"
                >
                  {t('btn_register')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
