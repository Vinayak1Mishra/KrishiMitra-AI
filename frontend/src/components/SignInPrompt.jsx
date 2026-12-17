import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { DemoButton } from './AuthModal.jsx';
import { ErrorBox } from './ui.jsx';

export default function SignInPrompt() {
  const { tr } = useLanguage();
  const { openAuth } = useAuth();
  const [error, setError] = useState(null);
  return (
    <div className="wrap max-w-2xl py-16">
      <h1>{tr('अपना खेत देखने के लिए लॉग इन करें', 'Log in to see your farm')}</h1>
      <p className="mt-3 text-ink-soft">{tr('यहाँ आपकी जमीन, मिट्टी की जांच और फसलें दर्ज रहती हैं। पहले देखना हो तो नमूना खेत खोलें।', 'Your land, soil test and crops are kept here. To look around first, open the sample farm.')}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <DemoButton onError={setError} />
        <button type="button" className="btn btn-outline" onClick={() => openAuth('login')}>{tr('लॉग इन', 'Log in')}</button>
      </div>
      <div className="mt-4"><ErrorBox error={error} /></div>
    </div>
  );
}
