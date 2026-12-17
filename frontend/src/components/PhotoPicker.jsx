import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImageUp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { ErrorBox } from './ui.jsx';

/** Photo input with preview. Works by tap, by drop and from the keyboard. */
export default function PhotoPicker({ file, onPick, prompt }) {
  const { tr } = useLanguage();
  const input = useRef(null);
  const [url, setUrl] = useState(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!file) { setUrl(null); return undefined; }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const take = (f) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) { setError(tr('यह फोटो नहीं है। JPG या PNG चुनें।', 'That is not a photo. Choose a JPG or PNG.')); return; }
    setError(null);
    onPick(f);
  };

  return (
    <div className="space-y-3">
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />
      <button
        type="button"
        onClick={() => input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
        className={`block w-full overflow-hidden rounded-xl border-2 text-center transition-colors ${over ? 'border-leaf-700 bg-leaf-100' : url ? 'border-line bg-white' : 'border-dashed border-leaf-500/60 bg-leaf-50 hover:border-leaf-700'}`}
      >
        {url ? (
          <>
            <img src={url} alt={tr('चुनी हुई फोटो', 'Selected photo')} className="h-60 w-full object-cover" />
            <span className="flex min-h-[44px] items-center justify-center gap-2 font-semibold text-leaf-700"><ImageUp className="h-5 w-5" aria-hidden="true" />{tr('दूसरी फोटो चुनें', 'Choose another photo')}</span>
          </>
        ) : (
          <span className="flex min-h-[15rem] flex-col items-center justify-center gap-2 p-6">
            <Camera className="h-10 w-10 text-leaf-700" aria-hidden="true" />
            <span className="text-lg font-semibold text-leaf-800">{tr('फोटो लें या चुनें', 'Take or choose a photo')}</span>
            <span className="text-ink-soft">{prompt}</span>
          </span>
        )}
      </button>
      <ErrorBox error={error} />
    </div>
  );
}
