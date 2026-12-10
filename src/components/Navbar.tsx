import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Phone, MapPin, Menu, X, LockKeyhole, Moon, Sun, Clock3 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { Logo, CopyButton } from './ui';

const links = [
  { to: '/', label: 'Bosh sahifa' },
  { to: '/shifokorlar', label: 'Shifokorlar' },
  { to: '/laboratoriya', label: 'Laboratoriya' },
  { to: '/statsionar', label: 'Statsionar' },
];

/** Clinic is open Mon–Sat, 08:00–20:00. */
export function useClinicOpen() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const day = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const open = day !== 0 && minutes >= 8 * 60 && minutes < 20 * 60;
  const nextChange = open ? '20:00' : '08:00';
  return { open, now, nextChange };
}

export function ClinicStatusPill({ compact = false }: { compact?: boolean }) {
  const { open, nextChange } = useClinicOpen();
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[12px] font-bold ${
        open ? 'border-teal/25 bg-teal/10 text-teal' : 'border-slate-300/60 bg-slate-500/10 text-slate-500'
      }`}
      title={open ? `Klinika ochiq. ${nextChange} da yopiladi.` : `Klinika yopiq. ${nextChange} da ochiladi.`}
    >
      <span className={`live-dot ${open ? 'live-dot-breathe bg-teal text-teal' : 'bg-slate-400 text-slate-400'}`} />
      {open ? 'Klinika ochiq' : 'Klinika yopiq'}
      {!compact && <span className="num font-semibold opacity-70">· {nextChange}</span>}
    </span>
  );
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      onClick={toggleTheme}
      aria-label={dark ? 'Kunduzgi rejimga o‘tish' : 'Tungi rejimga o‘tish'}
      title={dark ? 'Kunduzgi rejim' : 'Tungi rejim'}
      className={`relative flex h-9 w-[62px] shrink-0 items-center rounded-full border border-brand/15 bg-white/70 p-1 transition-colors duration-300 dark:border-white/10 dark:bg-white/10 ${className}`}
    >
      <span className={`absolute left-1.5 text-slate-400 transition-opacity ${dark ? 'opacity-100' : 'opacity-40'}`}>
        <Sun size={11} />
      </span>
      <span className={`absolute right-1.5 text-slate-400 transition-opacity ${dark ? 'opacity-40' : 'opacity-100'}`}>
        <Moon size={11} />
      </span>
      <span
        className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)] transition-all duration-300 ${
          dark ? 'translate-x-[26px] bg-brand' : 'translate-x-0 bg-teal'
        }`}
      >
        {dark ? <Moon size={13} /> : <Sun size={13} />}
      </span>
    </button>
  );
}

export function TopBar() {
  const { data } = useApp();
  return (
    <div className="hidden bg-brand text-white md:block">
      <div className="section-pad flex h-9 items-center justify-between text-[12.5px] font-medium">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-white/80">
            <MapPin size={12} /> {data.clinic.address}
          </span>
          <span className="text-white/60">·</span>
          <span className="flex items-center gap-1.5 text-white/80">
            <Clock3 size={12} /> {data.clinic.hours}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <a href={`tel:${data.clinic.phone.replace(/\s/g, '')}`} className="flex items-center gap-1.5 font-semibold hover:underline">
            <Phone size={12} /> {data.clinic.phone}
          </a>
          <CopyButton value={data.clinic.phone} label="Nusxa" />
        </div>
      </div>
    </div>
  );
}

export function Navbar() {
  const { data } = useApp();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <TopBar />
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'glass-strong' : 'glass'}`}
      >
        <div className="section-pad flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/" aria-label="Medikon Med Center bosh sahifa" className="shrink-0">
              <Logo />
            </Link>
            <span className="hidden lg:block">
              <ClinicStatusPill />
            </span>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `relative rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
                    isActive
                      ? 'bg-brand text-white shadow-[0_6px_18px_rgba(0,66,154,0.24)]'
                      : 'text-slate-600 hover:bg-brand/5 hover:text-brand'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a
              href={`tel:${data.clinic.phone.replace(/\s/g, '')}`}
              className="hidden items-center gap-2 rounded-2xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,66,154,0.24)] transition hover:bg-[#003A88] lg:inline-flex"
            >
              <Phone size={15} /> Qo‘ng‘iroq
            </a>
            <Link
              to="/admin"
              aria-label="Boshqaruv paneli"
              className="hidden h-10 w-10 items-center justify-center rounded-2xl border border-brand/10 bg-white/70 text-slate-400 transition hover:text-brand sm:flex"
            >
              <LockKeyhole size={16} />
            </Link>
            <button
              onClick={() => setOpen((v) => !v)}
              aria-label="Menyu"
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-brand/10 bg-white/70 text-brand md:hidden"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-brand/10 bg-white/90 px-4 pb-4 pt-2 backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#0C1526]/95">
            <div className="px-2 pb-2">
              <ClinicStatusPill />
            </div>
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `block rounded-2xl px-4 py-3 text-sm font-semibold ${
                    isActive ? 'bg-brand/5 text-brand' : 'text-slate-600'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <Link to="/admin" className="mt-1 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-500">
              <LockKeyhole size={15} /> Boshqaruv paneli
            </Link>
          </div>
        )}
      </header>
    </>
  );
}
