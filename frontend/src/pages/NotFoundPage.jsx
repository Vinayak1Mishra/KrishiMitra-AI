import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function NotFoundPage() {
  const { tr } = useLanguage();
  return (
    <div className="wrap py-20">
      <h1>{tr('यह पेज नहीं मिला', 'This page was not found')}</h1>
      <p className="mt-2 text-ink-soft">{tr('पता गलत है या पेज हटा दिया गया है।', 'The address is wrong or the page has moved.')}</p>
      <Link to="/" className="btn btn-primary mt-6">{tr('मुख्य पेज पर जाएं', 'Go to the home page')}</Link>
    </div>
  );
}
