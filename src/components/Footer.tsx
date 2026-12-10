import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, LockKeyhole, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Logo, LogoWordmark, CopyButton } from './ui';

export function Footer() {
  const { data } = useApp();
  return (
    <footer className="relative z-10 mt-20 border-t border-brand/10 bg-surface/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#0A1220]/85">
      <div className="section-pad grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <LogoWordmark />
          <p className="mt-4 max-w-xs text-[16px] leading-relaxed text-slate-500">
            {data.clinic.tagline}
          </p>
          <div className="mt-4 flex gap-2">
            <span className="chip">
              <Send size={13} /> Telegram Mini App
            </span>
          </div>
        </div>

        <div>
          <h4 className="text-[15px] font-bold uppercase tracking-wider text-slate-400">Bo‘limlar</h4>
          <ul className="mt-3 space-y-2.5 text-[16px] font-medium text-slate-600">
            <li><Link to="/" className="transition hover:text-brand">Bosh sahifa</Link></li>
            <li><Link to="/shifokorlar" className="transition hover:text-brand">Shifokorlar</Link></li>
            <li><Link to="/laboratoriya" className="transition hover:text-brand">Laboratoriya</Link></li>
            <li><Link to="/statsionar" className="transition hover:text-brand">Statsionar</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[15px] font-bold uppercase tracking-wider text-slate-400">Aloqa</h4>
          <ul className="mt-3 space-y-3 text-[16px] text-slate-600">
            <li className="flex items-start gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0 text-brand" />
              <span>{data.clinic.address}<br /><span className="text-slate-400">{data.clinic.landmark}</span></span>
            </li>
            <li className="flex items-center gap-2">
              <Phone size={16} className="shrink-0 text-brand" />
              <a href={`tel:${data.clinic.phone.replace(/\s/g, '')}`} className="num hover:text-brand">{data.clinic.phone}</a>
            </li>
            <li className="flex items-center gap-2">
              <Clock size={16} className="shrink-0 text-brand" />
              <span>{data.clinic.hours}</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-[15px] font-bold uppercase tracking-wider text-slate-400">Tezkor</h4>
          <div className="mt-3 space-y-2">
            <a href={`tel:${data.clinic.emergency.replace(/\s/g, '')}`} className="btn-teal w-full !py-2.5 !text-[15.5px]">
              <Phone size={15} /> Qabul: {data.clinic.emergency}
            </a>
            <CopyButton value={data.clinic.phone} label="Telefon raqamini nusxalash" />
            <Link to="/admin" className="flex items-center gap-2 pt-2 text-[15.5px] font-medium text-slate-400 hover:text-brand">
              <LockKeyhole size={14} /> Boshqaruv paneli
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-brand/10 py-5 text-center text-[15px] text-slate-400 dark:border-white/10">
        © {new Date().getFullYear()} {data.clinic.name}. Barcha huquqlar himoyalangan.
      </div>
    </footer>
  );
}
