import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Article } from '../types';
import { categoryLabel, formatDate, Logo } from './ui';
import { MediaImage } from './MediaImage';
import { isRtl, useLang } from '../i18n/lang';

/*
 * Shared pieces for the home page's article banner and video section:
 * a gliding strip of cards, swipe handling, and the reduced-motion check.
 */

export const useReducedMotion = () => {
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  useEffect(() => {
    let mq: MediaQueryList | undefined;
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)'); } catch { return; }
    const on = () => setReduce(Boolean(mq?.matches));
    mq.addEventListener?.('change', on);
    return () => mq?.removeEventListener?.('change', on);
  }, []);
  return reduce;
};

/** Right-to-left when the website is in Kurdish or Arabic. */
export const useRtl = () => { const lang = useLang(); return isRtl(lang); };

export const dateOf = (a: Article) => a.publishedAt || a.createdAt;
export const hrefOf = (a: Article) => `/news/${encodeURIComponent(a.slug || a.id)}`;
export const kindOf = (a: Article) => (a.isOfficialNews ? 'Statement' : categoryLabel(a.category));

/** Swiping left or right on a phone: calls back with +1 (next) or −1 (previous), mirrored in right-to-left. */
export const useSwipe = (onStep: (d: 1 | -1) => void, rtl: boolean) => {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => { const t = e.touches[0]; start.current = { x: t.clientX, y: t.clientY }; },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current; start.current = null;
      if (!s) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x, dy = t.clientY - s.y;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const forward = dx < 0; // finger moved to the left
      onStep((forward !== rtl ? 1 : -1));
    },
  };
};

/** An arrow pointing forward in the reading direction (left in Kurdish and Arabic). */
export const ForwardIcon: React.FC<{ className?: string }> = ({ className }) => {
  const rtl = useRtl();
  const Icon = rtl ? ChevronLeft : ChevronRight;
  return <Icon className={className} aria-hidden="true" />;
};

export const NavButton: React.FC<{ dir: 'prev' | 'next'; onClick: () => void; dark?: boolean }> = ({ dir, onClick, dark }) => {
  // Chevrons follow reading direction: in right-to-left the "next" arrow points left.
  const rtl = useRtl();
  const Icon = (dir === 'next') !== rtl ? ChevronRight : ChevronLeft;
  return (
    <button type="button" onClick={onClick} aria-label={dir === 'next' ? 'Next' : 'Previous'}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${dark ? 'border-white/40 text-white hover:bg-white/15 focus-visible:outline-white' : 'border-line bg-surface text-ink hover:bg-stone focus-visible:outline-navy'}`}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
};

export const PauseButton: React.FC<{ paused: boolean; onClick: () => void; dark?: boolean; video?: boolean }> = ({ paused, onClick, dark, video }) => (
  <button type="button" onClick={onClick} aria-label={video ? (paused ? 'Play the video' : 'Pause the video') : (paused ? 'Play the slideshow' : 'Pause the slideshow')} aria-pressed={paused}
    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${dark ? 'border-white/40 text-white hover:bg-white/15 focus-visible:outline-white' : 'border-line bg-surface text-ink hover:bg-stone focus-visible:outline-navy'}`}>
    {paused ? <Play className="h-5 w-5" aria-hidden="true" /> : <Pause className="h-5 w-5" aria-hidden="true" />}
  </button>
);

export const Counter: React.FC<{ i: number; n: number; dark?: boolean }> = ({ i, n, dark }) => (
  <span dir="ltr" className={`min-w-[4.5rem] text-center text-[0.9375rem] font-semibold tabular-nums ${dark ? 'text-white/85' : 'text-ink-soft'}`} aria-live="polite">
    {i + 1} / {n}
  </span>
);

/**
 * An endless strip of cards gliding slowly across the page. It stops while
 * pointed at or touched; with reduced motion it simply scrolls by hand.
 */
export const GlideStrip = <T,>({ items, render, keyOf, dark, label }: {
  items: T[]; render: (item: T, index: number, copy: boolean) => React.ReactNode; keyOf: (item: T) => string; dark?: boolean; label: string;
}) => {
  const reduce = useReducedMotion();
  const [held, setHeld] = useState(false);
  const release = useRef<number | undefined>(undefined);
  const hold = () => { window.clearTimeout(release.current); setHeld(true); };
  const letGo = (ms = 0) => { window.clearTimeout(release.current); release.current = window.setTimeout(() => setHeld(false), ms); };
  useEffect(() => () => window.clearTimeout(release.current), []);
  if (!items.length) return null;
  const glide = !reduce && items.length > 1;
  const list = (copy: boolean) => items.map((it, i) => (
    <li key={`${copy ? 'b' : 'a'}-${keyOf(it)}`} className="w-[290px] shrink-0 sm:w-[330px]" aria-hidden={copy || undefined}>
      {render(it, i, copy)}
    </li>
  ));
  return (
    <div className={`sc-strip relative ${glide ? 'overflow-hidden' : 'overflow-x-auto'} py-2`} aria-label={label} role="region"
      style={glide ? { maskImage: 'linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)' } : undefined}
      onMouseEnter={hold} onMouseLeave={() => letGo()} onTouchStart={hold} onTouchEnd={() => letGo(2500)} onFocus={hold} onBlur={() => letGo()}>
      <ul className={`flex w-max gap-4 ${glide ? 'sc-glide' : ''} ${dark ? '' : ''}`}
        style={glide ? { animationDuration: `${Math.max(30, items.length * 7)}s`, animationPlayState: held ? 'paused' : 'running' } : undefined}>
        {list(false)}
        {glide && list(true)}
      </ul>
    </div>
  );
};

/** The patterned picture used for an article without one. */
export const NoPicture: React.FC<{ className?: string; logo?: number }> = ({ className = '', logo = 64 }) => (
  <div className={`sc-pattern flex items-center justify-center ${className}`} aria-hidden="true"><Logo size={logo} /></div>
);

const SLIDE_MS = 6500;

/** Every published article, newest first, in a large sliding banner with a gliding strip beneath. */
export const ArticleShowcase: React.FC<{ articles: Article[] }> = ({ articles }) => {
  const reduce = useReducedMotion();
  const rtl = useRtl();
  const [i, setI] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [stopped, setStopped] = useState(false);
  const n = articles.length;
  const step = useCallback((d: 1 | -1) => setI((x) => (x + d + n) % n), [n]);
  const swipe = useSwipe(step, rtl);
  useEffect(() => { if (i >= n) setI(0); }, [i, n]);
  if (!n) return null;
  const a = articles[Math.min(i, n - 1)];
  const auto = !reduce && !stopped && n > 1;
  const date = formatDate(dateOf(a));

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-[#1F100B] text-white shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)]"
        role="region" aria-roledescription="carousel" aria-label="Articles"
        onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
        onFocus={() => setHovering(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHovering(false); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(rtl ? -1 : 1);
          if (e.key === 'ArrowLeft') step(rtl ? 1 : -1);
        }}
        onTouchStart={(e) => { setHovering(true); swipe.onTouchStart(e); }}
        onTouchEnd={(e) => { swipe.onTouchEnd(e); window.setTimeout(() => setHovering(false), 2500); }}>
        <div key={a.id} className={`grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] ${reduce ? '' : 'sc-slide-in'}`} aria-roledescription="slide" aria-label={`${i + 1} / ${n}`}>
          <a href={hrefOf(a)} className="relative block aspect-[16/10] overflow-hidden md:aspect-auto md:min-h-[400px]" tabIndex={-1} aria-hidden="true">
            {a.coverImageUrl ? (
              <MediaImage src={a.coverImageUrl} alt="" className={`absolute inset-0 h-full w-full object-cover ${reduce ? '' : 'sc-zoom'}`} />
            ) : <NoPicture className="absolute inset-0 h-full w-full" logo={80} />}
            <span className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent md:bg-gradient-to-r md:rtl:bg-gradient-to-l md:from-transparent md:via-transparent md:to-[#1F100B]/80" />
          </a>
          <div className="flex min-w-0 flex-col p-6 sm:p-8 lg:p-10">
            <p className="text-[0.875rem] font-semibold tracking-wide text-[#F2C14E]">
              <span>{kindOf(a)}</span>
              {date && <>{' · '}<bdi><time dateTime={dateOf(a)}>{date}</time></bdi></>}
            </p>
            <h3 dir="auto" className="mt-3 line-clamp-4 text-start text-[1.625rem] leading-tight font-semibold text-white sm:text-[2rem] lg:text-[2.25rem]">
              <a href={hrefOf(a)} className="text-white no-underline hover:underline hover:decoration-1 hover:underline-offset-4">{a.title}</a>
            </h3>
            {a.excerpt && <p dir="auto" className="mt-4 line-clamp-3 text-start text-[1.0625rem] leading-relaxed text-white/80">{a.excerpt}</p>}
            {a.authorDisplayName && <p className="mt-4 text-[0.9375rem] text-white/65">By <span dir="auto">{a.authorDisplayName}</span></p>}
            <div className="mt-auto pt-6">
              <a href={hrefOf(a)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 font-semibold text-[#7A0F0F] no-underline hover:bg-[#FFE9E3]">
                Read the article <ForwardIcon className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
        {/* When the banner will move on */}
        {auto && (
          <span className="absolute inset-x-0 top-0 h-1 bg-white/15" aria-hidden="true">
            <span key={`${a.id}-${i}`} className="sc-progress block h-full bg-[#F2C14E]"
              style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: hovering ? 'paused' : 'running' }}
              onAnimationEnd={() => step(1)} />
          </span>
        )}
      </div>
      {n > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <NavButton dir="prev" onClick={() => step(-1)} />
          {!reduce && <PauseButton paused={stopped} onClick={() => setStopped((s) => !s)} />}
          <Counter i={i} n={n} />
          <NavButton dir="next" onClick={() => step(1)} />
        </div>
      )}
      <div className="mt-6">
        <GlideStrip label="All articles" items={articles} keyOf={(x) => x.id} render={(x, idx, copy) => (
          <a href={hrefOf(x)} tabIndex={copy ? -1 : undefined} onMouseEnter={() => setI(idx)} onFocus={() => setI(idx)}
            className={`flex h-full gap-3 rounded-2xl border bg-surface p-3 no-underline transition-shadow hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] ${idx === i ? 'border-[#B3261E] ring-2 ring-[#B3261E]/25' : 'border-line'}`}>
            {x.coverImageUrl ? <MediaImage src={x.coverImageUrl} alt="" className="h-20 w-24 shrink-0 rounded-lg object-cover" loading="lazy" />
              : <NoPicture className="h-20 w-24 shrink-0 rounded-lg" logo={30} />}
            <span className="flex min-w-0 flex-col">
              <span className="text-[0.75rem] text-muted"><span className="font-semibold text-navy">{kindOf(x)}</span>{formatDate(dateOf(x)) && <> · <bdi>{formatDate(dateOf(x))}</bdi></>}</span>
              <span dir="auto" className="mt-1 line-clamp-3 text-start text-[0.9375rem] leading-snug font-semibold text-ink">{x.title}</span>
            </span>
          </a>
        )} />
      </div>
    </div>
  );
};
