import React from 'react';

/** Shows a way forward when a page fails, including when an old tab asks for files from before a new deploy. */
export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const hi = document.documentElement.lang !== 'en';
    return (
      <div className="wrap py-20" role="alert">
        <h1>{hi ? 'यह पेज नहीं खुल पाया' : 'This page could not open'}</h1>
        <p className="mt-2 text-ink-soft">{hi ? 'पेज को फिर से खोलें। आपका डेटा सुरक्षित है।' : 'Reload the page. Your data is safe.'}</p>
        <button type="button" className="btn btn-primary mt-6" onClick={() => window.location.reload()}>{hi ? 'फिर से खोलें' : 'Reload'}</button>
      </div>
    );
  }
}
