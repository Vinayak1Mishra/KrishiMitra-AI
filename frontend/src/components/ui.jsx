import React, { useEffect, useId, useRef } from 'react';
import { LoaderCircle, RotateCw, TriangleAlert, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export function Loading({ page, text }) {
  const { tr } = useLanguage();
  return (
    <div role="status" className={`flex items-center justify-center gap-3 text-ink-soft ${page ? 'min-h-[60vh]' : 'py-14'}`}>
      <LoaderCircle className="spin h-5 w-5" aria-hidden="true" />
      {text || tr('खुल रहा है…', 'Loading…')}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  const { tr } = useLanguage();
  if (!error) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-alert-100 px-4 py-3 text-alert-600">
      <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 font-medium">{typeof error === 'string' ? error : error.message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn border border-alert-600/40 bg-white text-alert-600 hover:border-alert-600">
          <RotateCw className="h-4 w-4" aria-hidden="true" />{tr('फिर कोशिश करें', 'Try again')}
        </button>
      )}
    </div>
  );
}

export function PageHead({ title, children, action }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-7 pt-8 sm:pt-10">
      <div className="max-w-2xl">
        <h1>{title}</h1>
        {children && <p className="mt-2 text-ink-soft">{children}</p>}
      </div>
      {action}
    </header>
  );
}

/** Labelled select. options: [value, Hindi, English] */
export function Select({ label, value, onChange, options }) {
  const { tr } = useLanguage();
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, hi, en]) => <option key={v} value={v}>{tr(hi, en)}</option>)}
      </select>
    </div>
  );
}

export function Input({ label, hint, onChange, ...props }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} className="field" onChange={(e) => onChange(e.target.value)} {...props} />
      {hint && <p className="mt-1 text-sm text-ink-soft">{hint}</p>}
    </div>
  );
}

/** Modal on the native <dialog>: focus stays inside and Esc closes it. */
export function Dialog({ title, onClose, children, wide }) {
  const { tr } = useLanguage();
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onMouseDown={(e) => e.target === ref.current && ref.current.close()}
      className={`on-light m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-hidden rounded-2xl bg-white p-0 text-ink ${wide ? 'max-w-2xl' : 'max-w-md'}`}
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line py-2 pl-5 pr-2">
          <h2 id={id} className="text-xl">{title}</h2>
          <button type="button" className="icon-btn" onClick={() => ref.current.close()} aria-label={tr('बंद करें', 'Close')}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Parts of a whole, each named with its share. parts: [{ label, value, colour }] */
export function ShareBar({ parts, format = (v, pct) => `${pct}%` }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div>
      <div className="flex h-5 gap-[2px] overflow-hidden rounded" aria-hidden="true">
        {parts.filter((p) => p.value > 0).map((p) => (
          <div key={p.label} style={{ flexGrow: p.value, background: p.colour }} title={`${p.label}: ${format(p.value, Math.round((p.value / total) * 100))}`} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm" style={{ background: p.colour }} aria-hidden="true" />
            {p.label} <b className="num font-semibold">{format(p.value, Math.round((p.value / total) * 100))}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
