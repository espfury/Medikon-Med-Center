import { memo } from 'react';
import { Instagram, Play } from 'lucide-react';
import type { InstagramVideo } from '../types';
import { GlassCard } from './ui';

const FALLBACK_PROFILE = 'https://www.instagram.com/medikon_medcenter/';

function ReelCard({ video, index }: { video: InstagramVideo; index: number }) {
  const href = video.instagramUrl?.trim() || FALLBACK_PROFILE;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${video.title} — Instagramda ochish`}
      className="group block"
    >
      <GlassCard
        hover
        className="h-full p-1.5"
      >
        <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[20px] bg-brand/5">
          {video.thumbnail ? (
            <img
              src={video.thumbnail}
              alt={video.title}
              loading={index < 2 ? 'eager' : 'lazy'}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.07]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(150deg,#00429A_0%,#0069B8_55%,#009C77_100%)]">
              <Instagram size={30} className="text-white/70" />
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(4,16,32,0.30)_0%,rgba(4,16,32,0)_35%,rgba(4,16,32,0.10)_58%,rgba(4,16,32,0.82)_100%)]" />

          <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11.5px] font-bold text-white ">
            <Instagram size={11} /> Reels
          </div>

          <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-white/25 text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)]  transition-all duration-300 group-hover:scale-110 group-hover:bg-white/35">
            <Play size={18} className="ml-0.5" fill="currentColor" />
          </span>

          <div className="absolute inset-x-0 bottom-0 p-3">
            <div className="text-[14px] font-extrabold leading-snug text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
              {video.title}
            </div>
            {video.caption && (
              <div className="mt-1 text-[12.5px] leading-snug text-white/80">{video.caption}</div>
            )}
          </div>
        </div>
      </GlassCard>
    </a>
  );
}

export function InstagramFeedBase({ videos, profileUrl }: { videos: InstagramVideo[]; profileUrl: string }) {
  const profile = profileUrl?.trim() || FALLBACK_PROFILE;
  if (videos.length === 0) return null;

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {videos.map((video, i) => (
          <ReelCard key={video.id} video={video} index={i} />
        ))}
      </div>

      <div className="mt-5 flex flex-col items-center gap-2.5 sm:flex-row sm:justify-between">
        <p className="text-[13.5px] text-slate-500">
          Har bir video Instagram’da ochiladi — klinika hayoti, shifokor maslahatlari va qabul jarayoni.
        </p>
        <a
          href={profile}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-teal w-full shrink-0 !py-3 !text-[14.5px] sm:w-auto"
        >
          <Instagram size={16} /> Instagram sahifamizga o‘tish (@medikon_medcenter)
        </a>
      </div>
    </div>
  );
}

export const InstagramFeed = memo(InstagramFeedBase);
