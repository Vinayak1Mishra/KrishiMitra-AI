import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { IndianRupee, Languages, LogOut, Menu, Mic, ScanSearch, Sprout, Tractor } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { stopSpeaking } from '../lib/speech.js';
import Chat from './Chat.jsx';
import { Dialog } from './ui.jsx';

const PAGES = [
  ['/farm', 'मेरा खेत', 'My farm'],
  ['/advisor', 'फसल सलाह', 'Crop advice'],
  ['/doctor', 'पत्ती जांच', 'Leaf check'],
  ['/counter', 'उपज गिनती', 'Produce count'],
  ['/mandi', 'मंडी भाव', 'Mandi prices'],
  ['/yield', 'पैदावार', 'Yield'],
  ['/weather', 'मौसम', 'Weather'],
  ['/assistant', 'सहायक', 'Assistant'],
];

function Brand() {
  const { tr } = useLanguage();
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 rounded-lg py-1 pr-2 font-display text-[1.375rem] font-bold text-ink">
      <img src="/favicon.svg" alt="" className="h-9 w-9" />
      {tr('कृषिमित्र', 'KrishiMitra')}
    </Link>
  );
}

function LanguageButton() {
  const { lang, toggleLang } = useLanguage();
  return (
    <button type="button" onClick={toggleLang} lang={lang === 'hi' ? 'en' : 'hi'} className="btn btn-quiet">
      <Languages className="h-5 w-5" aria-hidden="true" />{lang === 'hi' ? 'English' : 'हिंदी'}
    </button>
  );
}

function Header() {
  const { tr } = useLanguage();
  const { user, openAuth, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="on-light sticky top-0 z-30 border-b border-line bg-white">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Brand />
        <nav aria-label={tr('मुख्य मेनू', 'Main menu')} className="mx-auto hidden lg:flex">
          {PAGES.map(([to, hi, en]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center whitespace-nowrap rounded-lg px-2.5 text-[0.9875rem] font-semibold transition-colors xl:px-3 ${isActive ? 'bg-leaf-100 text-leaf-800' : 'text-ink-soft hover:text-ink'}`}
            >
              {tr(hi, en)}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <LanguageButton />
          {user ? (
            <button type="button" className="icon-btn hidden text-ink-soft lg:inline-flex" onClick={() => { logout(); navigate('/'); }} aria-label={tr(`${user.name}, लॉग आउट करें`, `Log out ${user.name}`)} title={tr('लॉग आउट', 'Log out')}>
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn btn-primary hidden px-4 sm:inline-flex" onClick={() => openAuth('login')}>{tr('लॉग इन', 'Log in')}</button>
          )}
        </div>
      </div>
    </header>
  );
}

function BottomBar({ onVoice }) {
  const { tr } = useLanguage();
  const [more, setMore] = useState(false);
  const { user, openAuth, logout } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => setMore(false), [pathname]);

  const item = (to, Icon, label) => (
    <NavLink to={to} className={({ isActive }) => `flex flex-1 flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-semibold ${isActive ? 'text-leaf-700' : 'text-ink-soft'}`}>
      <Icon className="h-6 w-6" aria-hidden="true" />{label}
    </NavLink>
  );
  return (
    <>
      <nav aria-label={tr('मोबाइल मेनू', 'Mobile menu')} className="on-light fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="flex h-16">
          {item('/farm', Tractor, tr('खेत', 'Farm'))}
          {item('/doctor', ScanSearch, tr('जांच', 'Check'))}
          <div className="flex flex-1 justify-center">
            <button type="button" onClick={onVoice} aria-label={tr('बोलकर पूछें', 'Ask by voice')} className="-mt-5 flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-leaf-700 text-white">
              <Mic className="h-7 w-7" aria-hidden="true" />
            </button>
          </div>
          {item('/mandi', IndianRupee, tr('मंडी', 'Mandi'))}
          <button type="button" onClick={() => setMore(true)} className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-semibold text-ink-soft">
            <Menu className="h-6 w-6" aria-hidden="true" />{tr('और', 'More')}
          </button>
        </div>
      </nav>
      {more && (
        <Dialog title={tr('सभी सेवाएं', 'All services')} onClose={() => setMore(false)}>
          <div className="overflow-y-auto p-3">
            {PAGES.map(([to, hi, en]) => (
              <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-[48px] items-center rounded-lg px-4 font-semibold ${isActive ? 'bg-leaf-100 text-leaf-800' : 'hover:bg-leaf-50'}`}>
                {tr(hi, en)}
              </NavLink>
            ))}
            <div className="mt-3 border-t border-line pt-3">
              {user ? (
                <button type="button" className="btn btn-outline w-full" onClick={() => { setMore(false); logout(); }}><LogOut className="h-5 w-5" aria-hidden="true" />{tr('लॉग आउट', 'Log out')}</button>
              ) : (
                <button type="button" className="btn btn-primary w-full" onClick={() => { setMore(false); openAuth('login'); }}>{tr('लॉग इन', 'Log in')}</button>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

function Footer() {
  const { tr } = useLanguage();
  return (
    <footer className="mt-20 bg-soil-900 text-soil-300">
      <div className="wrap grid gap-8 py-12 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <p className="flex items-center gap-2 font-display text-xl font-bold text-white"><Sprout className="h-6 w-6 text-sarson-400" aria-hidden="true" />{tr('कृषिमित्र AI', 'KrishiMitra AI')}</p>
          <p className="mt-2">{tr('मध्य प्रदेश के किसानों के लिए खेती का साथी। यह बी.टेक परियोजना है, सरकारी सेवा नहीं।', 'A farming companion for Madhya Pradesh. This is a B.Tech project, not a government service.')}</p>
        </div>
        <div>
          <p className="font-semibold text-white">{tr('किसान कॉल सेंटर', 'Kisan Call Centre')}</p>
          <a href="tel:18001801551" className="mt-1 inline-block text-lg font-semibold text-sarson-300 underline-offset-4 hover:underline">1800-180-1551</a>
          <p>{tr('टोल फ्री, अपनी भाषा में', 'Toll free, in your language')}</p>
        </div>
        <nav aria-label={tr('फुटर', 'Footer')}>
          <p className="font-semibold text-white">{tr('परियोजना', 'Project')}</p>
          <Link to="/status" className="mt-1 block py-1 underline-offset-4 hover:text-white hover:underline">{tr('यह कैसे काम करता है', 'How it works')}</Link>
          <a href="/api/docs" className="block py-1 underline-offset-4 hover:text-white hover:underline">{tr('API दस्तावेज़', 'API documentation')}</a>
        </nav>
      </div>
    </footer>
  );
}

export default function Layout({ children }) {
  const { tr } = useLanguage();
  const { pathname } = useLocation();
  const [voice, setVoice] = useState(false);
  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#main" className="sr-only z-50 bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-2 focus:top-2">{tr('सीधे मुख्य भाग पर जाएं', 'Skip to content')}</a>
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      <BottomBar onVoice={() => setVoice(true)} />
      {pathname !== '/assistant' && (
        <button type="button" onClick={() => setVoice(true)} className="btn btn-primary on-light fixed bottom-6 right-5 z-20 hidden h-14 min-w-14 rounded-full px-4 shadow-lg lg:inline-flex" aria-label={tr('बोलकर पूछें', 'Ask by voice')} title={tr('बोलकर पूछें', 'Ask by voice')}>
          <Mic className="h-6 w-6" aria-hidden="true" /><span className="hidden min-[1500px]:inline">{tr('बोलकर पूछें', 'Ask by voice')}</span>
        </button>
      )}
      {voice && (
        <Dialog title={tr('बोलकर पूछें', 'Ask by voice')} wide onClose={() => { setVoice(false); stopSpeaking(); }}>
          <Chat voice className="h-[70dvh]" />
        </Dialog>
      )}
    </div>
  );
}
