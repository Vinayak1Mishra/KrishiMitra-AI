import React, { useState } from 'react';
import { Tractor } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { DISTRICTS, SOILS } from '../lib/farm.js';
import { Dialog, ErrorBox, Input, Select } from './ui.jsx';

export function DemoButton({ className = 'btn-mustard', onError }) {
  const { tr } = useLanguage();
  const { loginDemo } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy} className={`btn ${className}`} onClick={async () => {
      setBusy(true);
      try { await loginDemo(); navigate('/farm'); } catch (e) { onError?.(e); setBusy(false); }
    }}>
      <Tractor className="h-5 w-5" aria-hidden="true" />{busy ? tr('खुल रहा है…', 'Opening…') : tr('डेमो खेत खोलें', 'Open the demo farm')}
    </button>
  );
}

function AuthForm() {
  const { lang, tr } = useLanguage();
  const { authMode, openAuth, login, register } = useAuth();
  const navigate = useNavigate();
  const isNew = authMode === 'register';
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '', village: '', district: 'Indore', land: '', soil: SOILS[0][0] });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setF((s) => ({ ...s, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (isNew) {
        await register({
          name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim(), password: f.password, preferred_language: lang,
          village: f.village.trim(), district: f.district, state: 'Madhya Pradesh', land_area_acres: Number(f.land), soil_type: f.soil, irrigation_available: true,
        });
      } else {
        await login({ email: f.email.trim(), password: f.password });
      }
      navigate('/farm');
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 overflow-y-auto p-5">
      {!isNew && (
        <div className="rounded-lg bg-sarson-100 p-4">
          <p className="mb-3">{tr('सिर्फ देखना है? बिना खाता बनाए नमूना खेत खोलें।', 'Just looking? Open a sample farm without an account.')}</p>
          <DemoButton className="btn-mustard w-full" onError={setError} />
        </div>
      )}
      <ErrorBox error={error} />
      {isNew && (
        <>
          <Input label={tr('आपका नाम', 'Your name')} value={f.name} onChange={set('name')} required minLength={2} autoComplete="name" />
          <Input label={tr('मोबाइल नंबर', 'Mobile number')} value={f.phone} onChange={set('phone')} required type="tel" inputMode="numeric" pattern="[0-9+ ]{10,15}" title={tr('10 अंकों का मोबाइल नंबर', 'A 10-digit mobile number')} autoComplete="tel" />
        </>
      )}
      <Input label={tr('ईमेल', 'Email')} value={f.email} onChange={set('email')} required type="email" autoComplete="email" />
      <Input label={tr('पासवर्ड', 'Password')} value={f.password} onChange={set('password')} required type="password" minLength={6} maxLength={72} autoComplete={isNew ? 'new-password' : 'current-password'} hint={isNew ? tr('कम से कम 6 अक्षर', 'At least 6 characters') : undefined} />
      {isNew && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Input label={tr('गांव', 'Village')} value={f.village} onChange={set('village')} required />
            <Select label={tr('जिला', 'District')} value={f.district} onChange={set('district')} options={DISTRICTS} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label={tr('जमीन (एकड़)', 'Land (acres)')} value={f.land} onChange={set('land')} required type="number" min="0.1" step="0.1" inputMode="decimal" />
            <Select label={tr('मिट्टी', 'Soil')} value={f.soil} onChange={set('soil')} options={SOILS} />
          </div>
        </>
      )}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? tr('रुकिए…', 'One moment…') : isNew ? tr('खाता बनाएं', 'Create account') : tr('लॉग इन', 'Log in')}</button>
      <button type="button" className="btn btn-quiet w-full" onClick={() => { setError(null); openAuth(isNew ? 'login' : 'register'); }}>
        {isNew ? tr('पहले से खाता है? लॉग इन करें', 'Have an account? Log in') : tr('नया खाता बनाएं', 'Create a new account')}
      </button>
    </form>
  );
}

export default function AuthModal() {
  const { tr } = useLanguage();
  const { authMode, closeAuth } = useAuth();
  if (!authMode) return null;
  return (
    <Dialog title={authMode === 'register' ? tr('नया खाता बनाएं', 'Create an account') : tr('लॉग इन', 'Log in')} onClose={closeAuth}>
      <AuthForm />
    </Dialog>
  );
}
