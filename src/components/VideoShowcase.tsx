import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Play, Volume2, VolumeX } from 'lucide-react';
import { Article } from '../types';
import { formatDate, Logo } from './ui';
import { MediaImage } from './MediaImage';
import { PlayBadge } from './PlayBadge';
import { isFacebookShareLink, videoEmbed, videoThumbnail } from '../lib/video';
import {
  controllableSrc, facebookScriptCanPlay, facebookVideoHref, iframeControl, listenTo, mountFacebook, PlayerControl, playerEvent, soundAllowed,
} from '../lib/videoControl';
import { Counter, dateOf, ForwardIcon, GlideStrip, hrefOf, NavButton, PauseButton, useReducedMotion, useRtl, useSwipe } from './Showcase';

/**
 * The home page's video section: a large player that starts by itself when
 * half of it is on screen, plays the next video when one ends, pauses when
 * scrolled away, and a gliding strip of every video beneath it.
 */
export const VideoShowcase: React.FC<{ videos: Article[] }> = ({ videos }) => {
  const reduce = useReducedMotion();
  const rtl = useRtl();
  const n = videos.length;
  const [i, setI] = useState(0);
  const [inView, setInView] = useState(false);
  const [started, setStarted] = useState(false); // the player has been put on the page
  const [userPaused, setUserPaused] = useState(false);
  const [sound, setSound] = useState(false);
  const [fbFallback, setFbFallback] = useState(false); // Facebook's script failed: use the plain player
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const fbHost = useRef<HTMLDivElement>(null);
  const control = useRef<PlayerControl | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  const v = videos[Math.min(i, n - 1)];
  const embed = videoEmbed(v?.videoUrl);
  const shareLink = isFacebookShareLink(v?.videoUrl);
  const fbScript = embed?.provider === 'facebook' && !fbFallback && facebookScriptCanPlay(facebookVideoHref(embed));
  const want = started && inView && !userPaused && (typeof document === 'undefined' || document.visibilityState !== 'hidden');

  const go = useCallback((d: number) => { setFbFallback(false); setI((x) => (x + d + n) % n); }, [n]);
  const next = useCallback(() => go(1), [go]);
  const swipe = useSwipe((d) => go(d), rtl);
  useEffect(() => { if (i >= n) setI(0); }, [i, n]);

  // Start when at least half of the player is on screen; pause when scrolled away.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio >= 0.5), { threshold: [0, 0.5, 1] });
    io.observe(el);
    const onVis = () => setInView((x) => x); // re-evaluate `want`
    document.addEventListener('visibilitychange', onVis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  useEffect(() => { if (inView && !reduce && !started) { setStarted(true); setSound(soundAllowed()); } }, [inView, reduce, started]);

  // Measure the player so Facebook fits the whole video in it.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const m = () => { const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight); if (w && h) setSize((o) => (o && Math.abs(o.w - w) < 24 ? o : { w, h })); };
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Play or pause the current player as the visitor scrolls or presses pause.
  useEffect(() => {
    const c = control.current;
    if (!c) return;
    if (want) c.play(); else c.pause();
  }, [want]);
  useEffect(() => { const c = control.current; if (c) { if (sound) c.unmute(); else c.mute(); } }, [sound]);

  // YouTube and Vimeo: listen for "finished" and errors.
  useEffect(() => {
    if (!started || !embed || embed.provider === 'facebook') return;
    const provider = embed.provider;
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const ev = playerEvent(e, provider);
      if (ev === 'ended' && !reduce) next();
      if (ev === 'error') next();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [started, embed?.src, embed?.provider, next, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  // Facebook: its own player script, which reports when a video finishes.
  useEffect(() => {
    control.current = null;
    if (!started || !embed || !fbScript || !fbHost.current || !size) return;
    let ready = false;
    const timer = window.setTimeout(() => { if (!ready) setFbFallback(true); }, 10_000);
    const stop = mountFacebook(fbHost.current, facebookVideoHref(embed), {
      width: size.w, muted: !sound, autoplay: want,
      onReady: (c) => { ready = true; control.current = c; if (!want) c.pause(); },
      onEnded: () => { if (!reduce) next(); },
      onError: () => next(),
    });
    return () => { window.clearTimeout(timer); stop(); };
    // Re-mount only for a new video or a new player size.
  }, [started, embed?.src, fbScript, size?.w]); // eslint-disable-line react-hooks/exhaustive-deps

  // A Facebook share link cannot play here: show it briefly, then move on.
  useEffect(() => {
    if (!started || !shareLink || !want || reduce || n < 2) return;
    const t = window.setTimeout(next, 5000);
    return () => window.clearTimeout(t);
  }, [started, shareLink, want, reduce, n, next]);

  // The player's address is fixed when a video is put on the page (later play,
  // pause and sound changes go by remote control, not by reloading it). The
  // plain Facebook player has no remote control, so it reloads for sound.
  const live = useRef({ want, sound });
  live.current = { want, sound };
  const plainFb = embed?.provider === 'facebook';
  const iframeSrc = useMemo(
    () => (started && embed && !fbScript && !shareLink ? controllableSrc(embed, { autoplay: live.current.want, muted: !live.current.sound, size }) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [started, embed?.src, fbScript, shareLink, plainFb ? size?.w : 0, plainFb ? sound : 0],
  );

  if (!n || !v) return null;
  const upNext = n > 1 ? videos[(i + 1) % n] : null;
  const thumb = v.coverImageUrl || videoThumbnail(v.videoUrl);
  const date = formatDate(dateOf(v));
  const pick = (k: number) => { setFbFallback(false); setI(k); setStarted(true); setUserPaused(false); setSound(true); };

  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-8">
        <div>
          <div ref={box} className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] ring-1 ring-white/10" {...swipe}>
            {!started ? (
              <button type="button" onClick={() => pick(i)} className="group absolute inset-0 block h-full w-full cursor-pointer" aria-label={`Play: ${v.title}`}>
                {thumb ? <MediaImage src={thumb} alt="" className="h-full w-full object-cover" /> : <span className="sc-pattern flex h-full w-full items-center justify-center"><Logo size={64} /></span>}
                <PlayBadge />
              </button>
            ) : shareLink ? (
              <a href={v.videoUrl} target="_blank" rel="noopener noreferrer" className="sc-pattern flex h-full w-full flex-col items-center justify-center gap-3 text-white no-underline">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1877F2]"><Play className="ms-1 h-7 w-7" fill="currentColor" aria-hidden="true" /></span>
                <span className="inline-flex items-center gap-1.5 text-[1.0625rem] font-semibold">Watch this video on Facebook <ExternalLink className="h-4 w-4" aria-hidden="true" /></span>
              </a>
            ) : fbScript ? (
              <div ref={fbHost} key={`fb-${v.id}`} className="flex h-full w-full items-center justify-center [&_iframe]:max-h-full" />
            ) : (
              <iframe ref={frame} key={iframeSrc} src={iframeSrc} title={v.title}
                className="absolute inset-0 h-full w-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" allowFullScreen loading="eager"
                referrerPolicy="strict-origin-when-cross-origin"
                onLoad={(e) => {
                  const f = e.currentTarget;
                  if (embed && embed.provider !== 'facebook') {
                    control.current = iframeControl(f, embed.provider);
                    // The player needs a moment before it listens.
                    [300, 1200].forEach((ms) => window.setTimeout(() => {
                      listenTo(f, embed.provider as 'youtube' | 'vimeo');
                      const c = control.current; if (!c) return;
                      if (sound) c.unmute(); else c.mute();
                      if (want) c.play(); else c.pause();
                    }, ms));
                  }
                }} />
            )}
            {/* Sound may only start after a tap: offer it plainly */}
            {started && !sound && !shareLink && (
              <button type="button" onClick={() => setSound(true)}
                className="sc-pulse absolute top-1/2 left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-[#B3261E] px-6 py-3.5 text-[1.0625rem] font-bold text-white shadow-[0_10px_30px_rgba(0,0,0,0.5)] ring-2 ring-white">
                <Volume2 className="h-6 w-6" aria-hidden="true" /> Tap for sound
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
            <NavButton dark dir="prev" onClick={() => { setSound(true); go(-1); }} />
            <PauseButton dark video paused={!started || userPaused} onClick={() => { setSound(true); if (!started) pick(i); else setUserPaused((p) => !p); }} />
            <Counter dark i={i} n={n} />
            <NavButton dark dir="next" onClick={() => { setSound(true); go(1); }} />
            <button type="button" onClick={() => setSound((s) => !s)} aria-pressed={sound} aria-label={sound ? 'Turn the sound off' : 'Turn the sound on'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              {sound ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
        <div className="flex min-w-0 flex-col">
          {date && <p className="text-[0.875rem] font-semibold text-[#F2C14E]"><bdi><time dateTime={dateOf(v)}>{date}</time></bdi></p>}
          <h3 dir="auto" className="mt-2 line-clamp-4 text-start text-[1.5rem] leading-tight font-semibold text-white sm:text-[1.875rem]">{v.title}</h3>
          {v.excerpt && v.excerpt !== v.title && <p dir="auto" className="mt-3 line-clamp-4 text-start text-[1.0625rem] leading-relaxed text-white/80">{v.excerpt}</p>}
          <div className="mt-5">
            <a href={hrefOf(v)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 font-semibold text-[#7A0F0F] no-underline hover:bg-[#FFE9E3]">
              Open the video page <ForwardIcon className="h-4 w-4" />
            </a>
          </div>
          {upNext && (
            <button type="button" onClick={() => pick((i + 1) % n)} className="mt-6 flex items-center gap-3 rounded-xl bg-white/[0.06] p-3 text-start ring-1 ring-white/10 hover:ring-[#F2C14E]/60 lg:mt-auto">
              <span className="relative block h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-black">
                {(upNext.coverImageUrl || videoThumbnail(upNext.videoUrl)) ? <MediaImage src={upNext.coverImageUrl || videoThumbnail(upNext.videoUrl)} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="sc-pattern block h-full w-full" />}
              </span>
              <span className="min-w-0">
                <span className="block text-[0.8125rem] font-semibold tracking-wide text-[#F2C14E] uppercase">Up next</span>
                <span dir="auto" className="mt-0.5 line-clamp-2 block text-[0.9375rem] font-semibold text-white">{upNext.title}</span>
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-8">
        <GlideStrip dark label="All videos" items={videos} keyOf={(x) => x.id} render={(x, idx, copy) => {
          const t = x.coverImageUrl || videoThumbnail(x.videoUrl);
          const now = idx === i;
          return (
            <button type="button" tabIndex={copy ? -1 : undefined} onClick={() => pick(idx)} aria-current={now || undefined}
              className={`group flex h-full w-full gap-3 rounded-2xl p-3 text-start ring-1 transition-colors ${now ? 'bg-[#B3261E]/25 ring-2 ring-[#F2C14E]' : 'bg-white/[0.06] ring-white/10 hover:ring-[#F2C14E]/60'}`}>
              <span className="relative block h-20 w-32 shrink-0 overflow-hidden rounded-lg bg-black">
                {t ? <MediaImage src={t} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="sc-pattern block h-full w-full" />}
                <PlayBadge size="sm" />
              </span>
              <span className="flex min-w-0 flex-col">
                {now ? <span className="text-[0.75rem] font-bold tracking-wide text-[#F2C14E] uppercase">Now playing</span>
                  : <span className="text-[0.75rem] text-white/60"><bdi>{formatDate(dateOf(x))}</bdi></span>}
                <span dir="auto" className="mt-1 line-clamp-3 text-[0.9375rem] leading-snug font-semibold text-white">{x.title}</span>
              </span>
            </button>
          );
        }} />
      </div>
      <p className="mt-4 text-[0.8125rem] text-white/55">Videos play from YouTube, Vimeo or Facebook, which may set their own cookies.</p>
    </div>
  );
};
