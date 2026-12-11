import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Phone, MapPin, Menu, X, LockKeyhole, Moon, Sun, Clock3, UserRound, LogIn, CalendarPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAccount } from '../context/AccountContext';
import { useTheme } from '../context/ThemeContext';
import { useSnow } from '../context/SnowContext';
import { Logo, CopyButton } from './ui';

const links = [
  { to: '/', label: 'Bosh sahifa' },
  { to: '/shifokorlar', label: 'Shifokorlar' },
  { to: '/laboratoriya', label: 'Laboratoriya' },
  { to: '/statsionar', label: 'Statsionar' },
];

/** One shared horizontal rhythm for the whole header. */
const HEADER_SHELL = 'mx-auto flex w-full max-w-[1360px] items-center px-4 lg:px-6';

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
  const { data } = useApp();
  const { open: autoOpen, nextChange: autoNext } = useClinicOpen();
  const status = data.clinicStatus ?? { mode: 'auto' as const, label: 'Klinika ochiq' };
  const mode = status.mode ?? 'auto';
  const isBreak = mode === 'break';
  const isOpen = mode === 'auto' ? autoOpen : mode === 'open';
  const label =
    (status.label || '').trim() ||
    (mode === 'open'
      ? 'Klinika ochiq'
      : mode === 'break'
        ? 'Tanaffusda'
        : mode === 'closed'
          ? 'Klinika yopiq'
          : autoOpen
            ? 'Klinika ochiq'
            : 'Klinika yopiq');
  const timeText = (data.clinicHoursStatus || '').trim() || (mode === 'auto' ? autoNext : '');

  const colorClass = isBreak
    ? 'border-amber-300/60 bg-amber-500/10 text-amber-600'
    : isOpen
      ? 'border-teal/25 bg-teal/10 text-teal'
      : 'border-slate-300/60 bg-slate-500/10 text-slate-500';
  const dotClass = isBreak
    ? 'bg-amber-500 text-amber-500'
    : isOpen
      ? 'live-dot live-dot-breathe bg-teal text-teal'
      : 'bg-slate-400 text-slate-400';

  return (
    <span
      className={`inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-[12px] font-bold ${colorClass}`}
      title={isBreak ? label : isOpen ? `${label}. ${timeText} da yopiladi.` : `${label}. ${timeText} da ochiladi.`}
    >
      <span className={`live-dot ${dotClass}`} />
      {label}
      {!compact && timeText && <span className="num font-semibold opacity-70">· {timeText}</span>}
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
      className={`relative flex h-10 w-[56px] shrink-0 items-center rounded-full border border-brand/15 bg-white/70 p-1 transition-colors duration-300 sm:w-[62px] dark:border-white/10 dark:bg-white/10 ${className}`}
    >
      <span className={`absolute left-1.5 text-slate-400 transition-opacity ${dark ? 'opacity-100' : 'opacity-40'}`}>
        <Sun size={11} />
      </span>
      <span className={`absolute right-1.5 text-slate-400 transition-opacity ${dark ? 'opacity-40' : 'opacity-100'}`}>
        <Moon size={11} />
      </span>
      <span
        className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)] transition-all duration-300 ${
          dark ? 'translate-x-[24px] sm:translate-x-[26px] bg-brand' : 'translate-x-0 bg-teal'
        }`}
      >
        {dark ? <Moon size={13} /> : <Sun size={13} />}
      </span>
    </button>
  );
}

export function SnowToggle({ className = '' }: { className?: string }) {
  const { snowEnabled, toggleSnow } = useSnow();
  return (
    <button
      onClick={toggleSnow}
      aria-label={snowEnabled ? "Qor yog'ishini o'chirish" : "Qor yog'ishini yoqish"}
      title={snowEnabled ? 'Qor: Yoqilgan' : "Qor: O'chirilgan"}
      className={`relative flex h-10 w-[56px] shrink-0 items-center rounded-full border border-brand/15 bg-white/70 p-1 transition-colors duration-300 sm:w-[62px] dark:border-white/10 dark:bg-white/10 whitespace-nowrap shrink-0 ${className}`}
    >
      <span className={`absolute left-1.5 text-[13px] transition-opacity ${snowEnabled ? 'opacity-100' : 'opacity-40'}`}>❄</span>
      <span className={`absolute right-1.5 text-[13px] transition-opacity ${snowEnabled ? 'opacity-40' : 'opacity-100'}`}>·</span>
      <span
        className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)] transition-all duration-300 ${
          snowEnabled ? 'translate-x-[24px] sm:translate-x-[26px] bg-brand' : 'translate-x-0 bg-slate-400'
        }`}
      >
        ❄
      </span>
    </button>
  );
}

/** “Profil / Kirish” pill: initials + name when signed in. Always one line, h-10. */
export function ProfileButton({ full = false }: { full?: boolean }) {
  const { user, loading, displayName, initials, openProfile, openAuth } = useAccount();

  if (loading) {
    return (
      <span className="h-10 w-[112px] shrink-0 animate-pulse rounded-full border border-brand/10 bg-white/60" />
    );
  }

  if (user) {
    return (
      <button
        onClick={openProfile}
        className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-brand/15 bg-white/80 pl-1 pr-3.5 text-[13.5px] font-semibold text-brand transition hover:bg-brand/5 dark:border-white/15 dark:bg-white/10 dark:text-[#8FB8EA] ${
          full ? 'w-full justify-start' : ''
        }`}
        title="Mening profilim"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-[12px] font-extrabold text-white">
          {initials}
        </span>
        <span className={`max-w-[120px] truncate ${full ? 'block' : 'hidden sm:block'}`}>{displayName}</span>
      </button>
    );
  }

  return (
    <button
      onClick={openAuth}
      className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-brand/15 bg-white/80 px-3.5 text-[13px] font-semibold text-brand transition hover:bg-brand/5 dark:border-white/15 dark:bg-white/10 dark:text-[#8FB8EA] ${
        full ? 'w-full justify-center' : ''
      }`}
      title="Kirish / Ro‘yxatdan o‘tish"
    >
      <LogIn size={14} className="shrink-0" />
      <span className={full ? 'inline' : 'hidden md:inline'}>Kirish / Ro‘yxat</span>
      <span className={full ? 'hidden' : 'inline md:hidden'}>Kirish</span>
    </button>
  );
}

export function TopBar() {
  const { data } = useApp();
  return (
    <div className="hidden bg-brand text-white md:block">
      <div className={`${HEADER_SHELL} h-9 justify-between text-[12.5px] font-medium`}>
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex items-center gap-1.5 whitespace-nowrap text-white/80">
            <MapPin size={12} /> {data.clinic.address}
          </span>
          <span className="text-white/60">·</span>
          <span className="flex items-center gap-1.5 whitespace-nowrap text-white/80">
            <Clock3 size={12} /> {data.clinic.hours}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <a href={`tel:${data.clinic.phone.replace(/\s/g, '')}`} className="flex items-center gap-1.5 whitespace-nowrap font-semibold hover:underline">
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
  const { openBooking, openProfile, user } = useAccount();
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <TopBar />
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'glass-strong' : 'glass'}`}
      >
        <div className={`${HEADER_SHELL} h-16 justify-between gap-3`}>
          {/* ── Left zone: logo + live status ── */}
          <div className="flex min-w-0 shrink-0 items-center gap-3">
            <Link to="/" aria-label="Medikon Med Center bosh sahifa" className="shrink-0">
              <span className="block sm:hidden">
                <Logo compact />
              </span>
              <span className="hidden sm:block">
                <Logo />
              </span>
            </Link>
            <span className="hidden 2xl:inline-flex">
              <ClinicStatusPill />
            </span>
          </div>

          {/* ── Center zone: page links (xl and wider only) ── */}
          <nav className="hidden shrink-0 items-center gap-1.5 xl:flex" aria-label="Asosiy menyu">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `relative inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 text-[13.5px] font-medium transition-colors duration-200 ${
                    isActive
                      ? 'bg-brand text-white shadow-[0_6px_18px_rgba(0,66,154,0.24)]'
                      : 'text-slate-600 hover:bg-brand/5 hover:text-brand dark:text-slate-300'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          {/* ── Right zone: account, theme, CTAs, admin, menu ── */}
          <div className="flex shrink-0 items-center gap-2">
            <ProfileButton />
            <ThemeToggle />
            <SnowToggle />
            <button
              onClick={() => openBooking()}
              className="hidden h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand px-4 text-[13.5px] font-semibold text-white shadow-[0_8px_24px_rgba(0,66,154,0.24)] transition hover:bg-[#003A88] active:scale-[0.98] lg:inline-flex"
            >
              <CalendarPlus size={15} className="shrink-0" /> Qabulga yozilish
            </button>
            <a
              href={`tel:${data.clinic.phone.replace(/\s/g, '')}`}
              aria-label="Qo‘ng‘iroq qilish"
              className="hidden h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-brand/15 bg-white/70 px-4 text-[13.5px] font-semibold text-brand transition hover:bg-brand/5 2xl:inline-flex dark:border-white/15 dark:bg-white/10 dark:text-[#8FB8EA]"
            >
              <Phone size={15} className="shrink-0" /> Qo‘ng‘iroq
            </a>
            <Link
              to="/admin"
              aria-label="Boshqaruv paneli"
              title="Boshqaruv paneli"
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand/10 bg-white/70 text-slate-400 transition hover:text-brand sm:inline-flex dark:border-white/15 dark:bg-white/10"
            >
              <LockKeyhole size={16} />
            </Link>
            <button
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
              aria-expanded={open}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand/10 bg-white/70 text-brand transition hover:bg-brand/5 xl:hidden dark:border-white/15 dark:bg-white/10"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* ── Drawer: everything that does not fit below 1280px ── */}
        {open && (
          <div className="border-t border-brand/10 bg-white/95 px-4 pb-4 pt-3 backdrop-blur-xl xl:hidden dark:border-white/10 dark:bg-[#0C1526]/95">
            <div className="mx-auto w-full max-w-[1360px]">
              <div className="pb-2">
                <ClinicStatusPill compact />
              </div>
              <div className="mb-2 flex items-center gap-2">
                <ThemeToggle className="flex-1" />
                <SnowToggle className="flex-1" />
              </div>
              <nav className="grid gap-1" aria-label="Mobil menyu">
                {links.map((l) => (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    className={({ isActive }) =>
                      `flex h-11 items-center whitespace-nowrap rounded-full px-4 text-[14px] font-semibold transition ${
                        isActive ? 'bg-brand text-white' : 'text-slate-600 hover:bg-brand/5 dark:text-slate-300'
                      }`
                    }
                  >
                    {l.label}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-2 grid gap-2 border-t border-brand/10 pt-3 dark:border-white/10">
                <button
                  onClick={() => openBooking()}
                  className="flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand px-4 text-[14px] font-semibold text-white"
                >
                  <CalendarPlus size={16} /> Qabulga yozilish
                </button>
                <a
                  href={`tel:${data.clinic.phone.replace(/\s/g, '')}`}
                  className="flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-brand/15 bg-white/70 px-4 text-[14px] font-semibold text-brand dark:border-white/15 dark:bg-white/10 dark:text-[#8FB8EA]"
                >
                  <Phone size={16} /> Qo‘ng‘iroq
                </a>
                {user && (
                  <button
                    onClick={openProfile}
                    className="flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold text-brand dark:text-[#8FB8EA]"
                  >
                    <UserRound size={16} /> Mening profilim
                  </button>
                )}
                <Link
                  to="/admin"
                  className="flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold text-slate-500 dark:text-slate-400"
                >
                  <LockKeyhole size={16} /> Boshqaruv paneli
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
