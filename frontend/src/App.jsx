import React, { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import AuthModal from './components/AuthModal.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Layout from './components/Layout.jsx';
import { Loading } from './components/ui.jsx';
import HomePage from './pages/HomePage.jsx';

const FarmPage = lazy(() => import('./pages/FarmPage.jsx'));
const FarmDetailsPage = lazy(() => import('./pages/FarmDetailsPage.jsx'));
const AdvisorPage = lazy(() => import('./pages/AdvisorPage.jsx'));
const DoctorPage = lazy(() => import('./pages/DoctorPage.jsx'));
const CounterPage = lazy(() => import('./pages/CounterPage.jsx'));
const MandiPage = lazy(() => import('./pages/MandiPage.jsx'));
const YieldPage = lazy(() => import('./pages/YieldPage.jsx'));
const WeatherPage = lazy(() => import('./pages/WeatherPage.jsx'));
const AssistantPage = lazy(() => import('./pages/AssistantPage.jsx'));
const StatusPage = lazy(() => import('./pages/StatusPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);

  return (
    <Layout>
      <ErrorBoundary key={pathname}>
      <Suspense fallback={<Loading page />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/farm" element={<FarmPage />} />
          <Route path="/farm/details" element={<FarmDetailsPage />} />
          <Route path="/advisor" element={<AdvisorPage />} />
          <Route path="/doctor" element={<DoctorPage />} />
          <Route path="/counter" element={<CounterPage />} />
          <Route path="/mandi" element={<MandiPage />} />
          <Route path="/yield" element={<YieldPage />} />
          <Route path="/weather" element={<WeatherPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      </ErrorBoundary>
      <AuthModal />
    </Layout>
  );
}
