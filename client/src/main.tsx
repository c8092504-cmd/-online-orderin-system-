import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './style.css';
import './offer-modal.css';
import './admin-refresh.css';

class StoreErrorBoundary extends React.Component<React.PropsWithChildren, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[SIP TEA customer UI render error]', error, info.componentStack);
  }
  render() {
    if (this.state.failed) {
      return <main className="store-error-page">
        <div className="store-error-card">
          <img src="/assets/sip-tea-logo.png" alt="SIP TEA" />
          <span className="eyebrow">SIP TEA · GOOD TEA, GOOD MOOD</span>
          <h1>We’re refreshing the store.</h1>
          <p>Something unexpected stopped this page from loading. Your cart is saved in this browser. Please reload and try again.</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Reload store</button>
        </div>
      </main>;
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <StoreErrorBoundary><App /></StoreErrorBoundary>
    </BrowserRouter>
  </React.StrictMode>
);

import './customer.css';


