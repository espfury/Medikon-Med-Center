import { useEffect, useState } from 'react';
import { IntroSplash } from './components/IntroSplash';
import type { ReactNode } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AccountProvider } from './context/AccountContext';
import { SnowProvider } from './context/SnowContext';
import { SnowfallCanvas } from './components/SnowfallCanvas';
import { AuthModal } from './components/AuthModal';
import { OnboardingModal } from './components/OnboardingModal';
import { BookingModal } from './components/BookingModal';
import { ProfileDrawer } from './components/ProfileDrawer';
import { resolveTabLogo, syncBrandTab } from './utils/favicon';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import Home from './pages/Home';
import Doctors from './pages/Doctors';
import Laboratory from './pages/Laboratory';
import Wards from './pages/Wards';
import Admin from './admin/Admin';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, search]);
  return null;
}

/** Updates the browser tab title on every route change. */
function TabTitle() {
  const { pathname } = useLocation();
  const { data } = useApp();
  useEffect(() => {
    syncBrandTab({ logo: resolveTabLogo(data.clinic.logo), pathname });
  }, [pathname, data.clinic.logo]);
  return null;
}

function TelegramInit() {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mod = await import('@twa-dev/sdk');
        const tg = mod.default;
        if (cancelled) return;
        tg.ready();
        tg.expand();
        tg.setHeaderColor('#FFFFFF');
        tg.setBackgroundColor('#FFFFFF');
      } catch {
        /* Not inside Telegram — web mode keeps working. */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}

function Shell() {
  return (
    <div className="relative flex min-h-screen flex-col transition-colors duration-300 dark:bg-night">
      <AmbientBackdrop />
      <ScrollToTop />
      <TabTitle />
      <TelegramInit />
      <Navbar />
      <main className="relative z-10 flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shifokorlar" element={<Doctors />} />
          <Route path="/laboratoriya" element={<Laboratory />} />
          <Route path="/statsionar" element={<Wards />} />
          <Route path="/admin" element={<Admin />} />
          <Route
            path="*"
            element={
              <div className="section-pad py-24 text-center">
                <div className="display text-2xl text-brand">404</div>
                <p className="mt-2 text-sm text-slate-500">Sahifa topilmadi.</p>
                <a href="#/" className="btn-primary mt-5">Bosh sahifa</a>
              </div>
            }
          />
        </Routes>
      </main>
      <Footer />
      <AuthModal />
      <OnboardingModal />
      <BookingModal />
      <ProfileDrawer />
    </div>
  );
}

/**
 * Hydrates from localStorage immediately; cloud sync continues in the
 * background. No blocking loading screen is shown to visitors.
 */
function CloudBoot({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export default function App() {
  const [introDone, setIntroDone] = useState(false);
  return (
    <AppProvider>
      <AccountProvider>
        <SnowProvider>
          <CloudBoot>
            <HashRouter>
              <Shell />
            </HashRouter>
          </CloudBoot>
          <SnowfallCanvas />
          {!introDone && <IntroSplash onDone={() => setIntroDone(true)} />}
        </SnowProvider>
      </AccountProvider>
    </AppProvider>
  );
}
