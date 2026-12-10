import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

/** Theme-aware branded gradient with soft ambient light.
 *  Orbs drift slowly and also shift with the scroll position. */
export function AmbientBackdrop() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();

  const far = useTransform(scrollY, [0, 1400], [0, reduce ? 0 : 110]);
  const near = useTransform(scrollY, [0, 1400], [0, reduce ? 0 : -80]);
  const mid = useTransform(scrollY, [0, 1400], [0, reduce ? 0 : 60]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{ background: 'var(--page-gradient)' }}
      />

      <motion.div style={{ y: far }} className="absolute inset-0">
        <div className="ambient-orb -right-24 -top-32 h-[440px] w-[440px] bg-brand/[0.10] dark:bg-brand/[0.30]" />
        <div className="ambient-orb right-[28%] top-[6%] h-[260px] w-[260px] bg-teal/[0.09] dark:bg-teal/[0.20]" />
      </motion.div>

      <motion.div style={{ y: near }} className="absolute inset-0">
        <div
          className="ambient-orb -left-32 top-[28%] h-[400px] w-[400px] bg-teal/[0.09] dark:bg-teal/[0.24]"
          style={{ animationDelay: '-6s' }}
        />
      </motion.div>

      <motion.div style={{ y: mid }} className="absolute inset-0">
        <div
          className="ambient-orb bottom-[6%] right-[10%] h-[340px] w-[340px] bg-brand/[0.07] dark:bg-brand/[0.22]"
          style={{ animationDelay: '-11s' }}
        />
        <div
          className="ambient-orb bottom-[26%] left-[24%] h-[240px] w-[240px] bg-teal/[0.06] dark:bg-teal/[0.16]"
          style={{ animationDelay: '-3s' }}
        />
      </motion.div>

      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,transparent_42%,rgba(255,255,255,0.6)_100%)] dark:bg-[radial-gradient(120%_80%_at_50%_0%,transparent_38%,rgba(6,11,20,0.9)_100%)]" />
    </div>
  );
}
