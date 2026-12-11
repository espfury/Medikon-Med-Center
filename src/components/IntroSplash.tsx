import { useEffect, useState } from 'react';

export function IntroSplash({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<'in' | 'out'>('in');

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const showMs = reduced ? 600 : 1200;
    const fadeMs = reduced ? 200 : 400;

    const t1 = window.setTimeout(() => setPhase('out'), showMs);
    const t2 = window.setTimeout(() => onDone(), showMs + fadeMs);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);

  const skip = () => {
    setPhase('out');
    window.setTimeout(onDone, 200);
  };

  return (
    <div
      role="presentation"
      onClick={skip}
      className={`fixed inset-0 z-[200] flex items-center justify-center bg-white dark:bg-slate-950 transition-opacity duration-[400ms] ${
        phase === 'out' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ transitionProperty: 'opacity' }}
    >
      <div className="relative flex flex-col items-center">
        <div className="medikon-intro-aura" aria-hidden />
        <img
          src="/medikon-logo.png"
          alt="Medikon Med Center"
          className="medikon-intro-logo h-20 w-auto sm:h-24"
          draggable={false}
        />
      </div>
    </div>
  );
}