import { useEffect, useMemo, useRef, useState } from 'react';
import { memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Armchair,
  BedDouble,
  Car,
  Clock,
  FlaskConical,
  MapPin,
  Phone,
  Pill,
  ShieldCheck,
  Stethoscope,
  Navigation,
  MousePointerClick,
  RotateCcw,
  Siren,
  Instagram,
} from 'lucide-react';
import { useApp, formatSom, specialtyName } from '../context/AppContext';
import { useAccount } from '../context/AccountContext';
import { GlassCard, SectionHeading, CopyButton, StatusPill, Reveal } from '../components/ui';
import { ClinicStatusPill } from '../components/Navbar';
import { HeroHeart } from '../components/HeroHeart';
import { EcgTrace } from '../components/EcgTrace';
import { HumanBody3D } from '../three/HumanBody';
import { InstagramFeed } from '../components/InstagramFeed';
import { InfographicsShowcase } from '../components/Infographics';

const facilityIcons: Record<string, React.ReactNode> = {
  car: <Car size={20} />,
  sofa: <Armchair size={20} />,
  pill: <Pill size={20} />,
  bed: <BedDouble size={20} />,
  flask: <FlaskConical size={20} />,
  stethoscope: <Stethoscope size={20} />,
};

function randomBpm() {
  return 75 + Math.floor(Math.random() * 15);
}

function Home() {
  const { data, updateAssets } = useApp();
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapNear, setMapNear] = useState(false);
  useEffect(() => {
    const el = mapRef.current;
    if (!el || mapNear) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMapNear(true);
          obs.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [mapNear]);
  const { openBooking } = useAccount();
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState<string | null>(null);
  const bpmRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const update = () => {
      if (bpmRef.current) bpmRef.current.textContent = `${75 + Math.floor(Math.random() * 15)} zarb/daq`;
    };
    update();
    const id = window.setInterval(update, 4000);
    return () => window.clearInterval(id);
  }, []);
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const glowDrift = useTransform(scrollY, [0, 900], [0, reduce ? 0 : 90]);
  const heroContentLift = useTransform(scrollY, [0, 900], [0, reduce ? 0 : -22]);

  const active = useMemo(
    () => data.hotspots.find((h) => h.id === activeId) ?? null,
    [activeId, data.hotspots],
  );

  const activeDoctors = data.doctors.filter((d) => d.specialtyId === active?.specialtyId);
  const activeDoctor = activeDoctors[0];
  const activePrice = activeDoctor?.price ?? 0;

  const specShort = (id: string) => data.specialties.find((s) => s.id === id)?.short ?? 'Mutaxassis';

  const onPick = (h: { specialtyId: string }) => {
    const first = data.doctors.find((d) => d.specialtyId === h.specialtyId);
    navigate(first ? `/shifokorlar?doctor=${first.id}` : `/shifokorlar?spec=${h.specialtyId}`);
  };

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <motion.div
            style={{ y: glowDrift }}
            className="absolute inset-x-0 -top-[18%] -bottom-[18%] bg-[radial-gradient(60%_55%_at_85%_5%,#EAF1FB_0%,rgba(255,255,255,0)_60%),radial-gradient(50%_45%_at_5%_20%,#E6F7F2_0%,rgba(255,255,255,0)_60%)] dark:bg-[radial-gradient(60%_55%_at_85%_5%,rgba(0,66,154,0.45)_0%,rgba(7,13,25,0)_60%),radial-gradient(50%_45%_at_5%_20%,rgba(0,156,119,0.28)_0%,rgba(7,13,25,0)_60%)]"
          />
          <div className="absolute -left-24 top-[34%] h-64 w-64 rounded-full bg-teal/10 blur-3xl dark:bg-teal/20" />
        </div>
        <div className="section-pad relative grid items-center gap-8 pb-4 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:pt-14">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            style={{ y: heroContentLift }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-white/70 px-3.5 py-1.5 text-[12.5px] font-bold uppercase tracking-wider text-teal ">
              <span className="live-dot live-dot-breathe bg-teal text-teal" /> Urganch · Medikon Med Center
            </div>
            <h1 className="display mt-4 text-[30px] uppercase leading-[1.06] text-slate-900 sm:text-[46px] dark:text-[#F1F6FD]">
              Sog‘lig‘ingiz uchun{' '}
              <span className="bg-gradient-to-r from-brand to-teal bg-clip-text text-transparent dark:from-[#8FBCF5] dark:to-[#4ADCB6]">
                ishonchli markaz
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-slate-500">
              {data.clinic.tagline}
            </p>

            <div className="mt-4">
              <ClinicStatusPill />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button onClick={() => openBooking()} className="btn-primary">
                Qabulga yozilish <ArrowRight size={17} />
              </button>
              <Link to="/laboratoriya" className="btn-ghost">
                <FlaskConical size={17} /> Analiz narxlari
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13.5px] font-semibold text-slate-500">
              <span className="flex items-center gap-1.5"><ShieldCheck size={15} className="text-teal" /> Litsenziyalangan klinika</span>
              <span className="flex items-center gap-1.5"><Clock size={15} className="text-brand" /> {data.clinic.hours}</span>
              <span className="flex items-center gap-1.5"><FlaskConical size={15} className="text-brand" /> O‘z laboratoriyamiz</span>
            </div>
          </motion.div>

          {/* heart emblem with orbital callouts */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <GlassCard className="p-2 sm:p-4">
              <HeroHeart />
              <div className="mt-1 rounded-2xl border border-brand/10 bg-white/60 px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-teal">
                  <span>Yurak ritmi</span>
                  <span ref={bpmRef} className="num tracking-normal text-slate-400">86 zarb/daq</span>
                </div>
                <EcgTrace delay={0.6} className="!h-9" />
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* contact strip */}
        <div className="section-pad relative pb-8">
          <div className="grid gap-3 sm:grid-cols-3">
            <Reveal delay={0.05}>
              <GlassCard hover className="flex h-full items-center justify-between gap-3 p-4">
                <div>
                  <div className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">Qabulxona</div>
                  <a href={`tel:${data.clinic.phone.replace(/\s/g, '')}`} className="num mt-1 block text-[17px] font-bold text-slate-800">
                    {data.clinic.phone}
                  </a>
                </div>
                <CopyButton value={data.clinic.phone} label="Nusxa" />
              </GlassCard>
            </Reveal>
            <Reveal delay={0.12}>
              <GlassCard hover className="flex h-full items-center justify-between gap-3 border-teal/20 bg-teal/5 p-4">
                <div>
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-teal">
                    <Siren size={13} /> Tez yordam
                  </div>
                  <a href={`tel:${data.clinic.emergency.replace(/\s/g, '')}`} className="num mt-1 block text-[17px] font-bold text-slate-800">
                    {data.clinic.emergency}
                  </a>
                </div>
                <a
                  href={`tel:${data.clinic.emergency.replace(/\s/g, '')}`}
                  className="rounded-full bg-teal px-3.5 py-2 text-[12.5px] font-bold text-white shadow-sm"
                >
                  Qo‘ng‘iroq
                </a>
              </GlassCard>
            </Reveal>
            <Reveal delay={0.19}>
              <GlassCard hover className="flex h-full items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-slate-400">
                    <MapPin size={13} className="text-brand" /> Manzil
                  </div>
                  <div className="mt-1 truncate text-[15px] font-bold text-slate-800">{data.clinic.address}</div>
                  <div className="truncate text-[13px] text-slate-500">{data.clinic.landmark}</div>
                </div>
                <a
                  href={data.clinic.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-full border border-brand/15 bg-white/80 px-3 py-1.5 text-[12.5px] font-bold text-brand dark:border-white/15 dark:bg-white/10 dark:text-[#8FBCF5]"
                >
                  Xarita
                </a>
              </GlassCard>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FACILITIES */}
      <section className="section-pad py-10">
        <SectionHeading
          eyebrow="Shart-sharoitlar"
          title="Klinika imkoniyatlari"
          subtitle="Barcha xizmatlar bitta manzilda: diagnostika, davolash va statsionar."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.facilities.map((f, i) => (
            <motion.div
              key={f.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: i * 0.05 }}
            >
              <GlassCard hover className="h-full p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/5 text-brand">
                  {facilityIcons[f.icon] ?? <ShieldCheck size={20} />}
                </div>
                <div className="mt-3.5 text-[18px] font-bold text-slate-800">{f.title}</div>
                <p className="mt-1.5 text-[15px] leading-relaxed text-slate-500">{f.description}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3D BODY */}
      <section className="section-pad py-8">
        <SectionHeading
          eyebrow="3D diagnostika"
          title="Qaysi shifokorga murojaat qilish kerak?"
          subtitle="Tanadagi qizil nuqtani bosing — kamera o‘sha sohaga yaqinlashadi va qaysi mutaxassisga borishni ko‘rasiz."
        />
        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <GlassCard className="overflow-hidden p-0">
            <HumanBody3D
              hotspots={data.hotspots}
              activeId={activeId}
              onSelect={(h) => setActiveId(h?.id ?? null)}
              modelUrl={data.assets.bodyModelUrl || undefined}
              onModelLinkChange={(url) => updateAssets({ bodyModelUrl: url })}
            />
            {/* zone legend — visible without clicking */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-t border-brand/10 px-3 py-2.5 no-scrollbar dark:border-white/10">
              <span className="mr-1 flex shrink-0 items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-400">
                <span className="h-2 w-2 rounded-full bg-[#EF4444]" /> Tez tanlash
              </span>
              {data.hotspots.map((h) => (
                <button
                  key={h.id}
                  onClick={() => setActiveId(h.id === activeId ? null : h.id)}
                  aria-pressed={h.id === activeId}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
                    h.id === activeId
                      ? 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444]'
                      : 'border-brand/10 bg-white/70 text-slate-500 hover:border-[#EF4444]/30 hover:text-[#EF4444] dark:border-white/10 dark:bg-white/5'
                  }`}
                >
                  {h.zone} <span className="opacity-60">/ {specShort(h.specialtyId)}</span>
                </button>
              ))}
            </div>
          </GlassCard>

          <div className="space-y-3">
            {!active ? (
              <GlassCard className="p-5">
                <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-teal">
                  <MousePointerClick size={14} /> Qanday ishlaydi
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                  Modelni aylantiring, yaqinlashtiring va qizil nuqtalardan birini bosing.
                  Har bir nuqta — tanadagi soha, unga mos shifokor va qabul narxi.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {data.hotspots.slice(0, 6).map((h) => (
                    <button
                      key={h.id}
                      onClick={() => setActiveId(h.id)}
                      className="rounded-xl border border-brand/10 bg-white/70 px-3 py-2.5 text-left text-[13.5px] font-semibold text-slate-600 transition hover:border-brand/30 hover:text-brand dark:border-white/10 dark:bg-white/5"
                    >
                      {h.zone}
                    </button>
                  ))}
                </div>
              </GlassCard>
            ) : (
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <GlassCard className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="chip border-red-200 bg-red-50 text-red-500">
                      <span className="live-dot bg-red-500 text-red-500" /> {active.zone}
                    </span>
                    <button
                      onClick={() => setActiveId(null)}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-400 hover:text-brand"
                    >
                      <RotateCcw size={13} /> Umumiy ko‘rinish
                    </button>
                  </div>
                  <h3 className="mt-3 text-[20px] font-extrabold leading-snug text-slate-900">{active.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{active.text}</p>

                  <div className="mt-4 rounded-2xl border border-brand/10 bg-white/70 p-3.5 dark:border-white/10 dark:bg-white/5">
                    <div className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
                      {specialtyName(data.specialties, active.specialtyId)}
                    </div>
                    {activeDoctor ? (
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[15px] font-bold text-slate-800">{activeDoctor.name}</div>
                          <div className="mt-0.5 text-[13px] text-slate-500">
                            {activeDoctor.schedule} · {activeDoctor.hours}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="num text-[15px] font-extrabold text-teal">{formatSom(activePrice)}</div>
                          <div className="text-[12px] text-slate-400">konsultatsiya</div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1 text-[14px] text-slate-500">Hozircha shifokor qo‘shilmagan.</div>
                    )}
                    {activeDoctor && (
                      <div className="mt-2.5">
                        <StatusPill status={activeDoctor.status} />
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => onPick(active)}
                    className="btn-teal mt-3 w-full !py-3 !text-[14.5px]"
                  >
                    {active.cta} <ArrowRight size={16} />
                  </button>
                </GlassCard>
              </motion.div>
            )}

            <GlassCard className="p-4">
              <div className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Barcha sohalar</div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {data.hotspots.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => setActiveId(h.id)}
                    className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${
                      h.id === activeId
                        ? 'border-red-300 bg-red-50 text-red-500'
                        : 'border-brand/10 bg-white/70 text-slate-500 hover:text-brand dark:border-white/10 dark:bg-white/5'
                    }`}
                  >
                    {h.zone}
                  </button>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* QUICK SPECIALTIES */}
      <section className="section-pad py-10">
        <SectionHeading
          eyebrow="Mutaxassisliklar"
          title="Tajribali shifokorlar"
          subtitle="Har bir mutaxassis bo‘yicha jonli holat va qabul narxi."
          right={
            <Link to="/shifokorlar" className="btn-ghost !py-2.5 !text-[14px]">
              Barcha shifokorlar <ArrowRight size={15} />
            </Link>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.doctors.slice(0, 4).map((d, i) => (
            <motion.div
              key={d.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: i * 0.05 }}
            >
              <Link to={`/shifokorlar?doctor=${d.id}`}>
                <GlassCard hover className="h-full p-4">
                  <div className="text-[16px] font-bold text-slate-800">{d.name}</div>
                  <div className="mt-1 text-[13.5px] text-slate-500">
                    {specialtyName(data.specialties, d.specialtyId)} · {d.experience} yil
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="num text-[15px] font-extrabold text-teal">{formatSom(d.price)}</span>
                    <span className="live-dot live-dot-breathe bg-teal text-teal" />
                  </div>
                </GlassCard>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* INSTAGRAM REELS */}
      <section className="section-pad py-10">
        <SectionHeading
          eyebrow="Instagram"
          title="Instagramdagi videolarimiz"
          subtitle="Klinika hayoti, shifokor maslahatlari va qabul jarayoni — qisqa videolarda."
          right={
            <a
              href={data.clinic.instagram || 'https://www.instagram.com/medikon_medcenter/'}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost !py-2.5 !text-[14px]"
            >
              <Instagram size={15} /> @medikon_medcenter
            </a>
          }
        />
        <InstagramFeed videos={data.videos} profileUrl={data.clinic.instagram} />
      </section>

      {/* INFOGRAPHICS */}
      <section className="section-pad py-10">
        <SectionHeading
          eyebrow="Bilib oling"
          title="Foydali infografikalar"
          subtitle="Tahlilga tayyorgarlik, belgi bo‘yicha mutaxassis tanlash va palatalar taqqoslashi. Kartani bosing — kattalashtirib ko‘rasiz."
        />
        <InfographicsShowcase items={data.infographics} />
      </section>

      {/* MAP */}
      <section className="section-pad pb-16 pt-4">
        <SectionHeading
          eyebrow="Manzil"
          title="Bizni xaritada toping"
          subtitle="Yandex Maps orqali yo‘nalish olishingiz mumkin."
        />
        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <GlassCard className="flex flex-col justify-between p-5">
            <div>
              <div className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Klinika manzili</div>
              <div className="mt-2 text-[19px] font-extrabold leading-snug text-slate-900">{data.clinic.address}</div>
              <div className="mt-1.5 text-[14.5px] text-slate-500">{data.clinic.landmark}</div>

              <div className="mt-4 space-y-2.5 text-[14.5px] text-slate-600">
                <div className="flex items-center gap-2"><Clock size={15} className="text-brand" /> {data.clinic.hours}</div>
                <div className="flex items-center gap-2">
                  <Phone size={15} className="text-brand" />
                  <a href={`tel:${data.clinic.phone.replace(/\s/g, '')}`} className="num font-semibold hover:text-brand">
                    {data.clinic.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin size={15} className="text-brand" />
                  <span className="num text-slate-500">{data.clinic.mapCoords}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <a href={data.clinic.mapUrl} target="_blank" rel="noreferrer" className="btn-primary w-full !text-[14.5px]">
                <Navigation size={16} /> Yandex Maps’da ochish
              </a>
              <div className="grid grid-cols-2 gap-2">
                <CopyButton value={data.clinic.address} label="Manzilni nusxalash" />
                <a
                  href={`tel:${data.clinic.phone.replace(/\s/g, '')}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-teal/25 bg-teal/5 px-3 py-2 text-[12.5px] font-semibold text-teal"
                >
                  <Phone size={13} /> Qo‘ng‘iroq
                </a>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="overflow-hidden p-0">
            <div ref={mapRef} className="h-[340px] w-full bg-surface sm:h-[420px]">
              {mapNear && data.clinic.mapEmbed ? (
                <iframe
                  title="Medikon Med Center xaritasi"
                  src={data.clinic.mapEmbed}
                  className="h-full w-full border-0"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[13px] font-semibold text-slate-500">
                  Xarita yuklanmoqda…
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </section>

      {/* CTA */}
      <section className="section-pad pb-4">
        <GlassCard className="relative overflow-hidden p-6 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-teal/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-brand/10 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div>
              <h3 className="display text-[24px] uppercase leading-snug text-slate-900 sm:text-[28px] dark:text-[#F1F6FD]">
                Qabulga yozilish uchun bir qadam qoldi
              </h3>
              <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-slate-500">
                Shifokorni tanlang, telefoningizni qoldiring — administrator 15 daqiqa ichida bog‘lanadi.
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => openBooking()} className="btn-primary">Qabulga yozilish</button>
              <Link to="/statsionar" className="btn-ghost">Statsionar</Link>
            </div>
          </div>
        </GlassCard>
      </section>
    </div>
  );
}

export default memo(Home);
