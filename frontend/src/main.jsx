import React, { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const root = createRoot(document.getElementById('root'));
const Page = window.location.pathname.startsWith('/demo')
  ? lazy(() => import('./pages/DemoSite.jsx'))
  : lazy(() => import('./pages/App.jsx'));
root.render(<React.StrictMode><Suspense fallback={<div className="loading-screen">Loading MarketPulse…</div>}><Page /></Suspense></React.StrictMode>);

