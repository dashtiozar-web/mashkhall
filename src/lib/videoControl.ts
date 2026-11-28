/*
 * Remote control for embedded videos on the home page: play, pause, sound,
 * and "this video has finished", for YouTube, Vimeo and Facebook players.
 */
import { VideoEmbed } from './video';

export interface PlayerControl {
  play: () => void;
  pause: () => void;
  mute: () => void;
  unmute: () => void;
}

/** Has the visitor tapped, clicked or typed on the page yet? Only then may sound start by itself. */
let activated = false;
if (typeof window !== 'undefined') {
  const mark = () => { activated = true; };
  ['pointerdown', 'keydown', 'touchend'].forEach((t) => window.addEventListener(t, mark, { capture: true, passive: true }));
}
export const soundAllowed = () =>
  activated || Boolean((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive);

/** The player address with its remote control switched on, starting muted or with sound. */
export const controllableSrc = (v: VideoEmbed, opts: { autoplay: boolean; muted: boolean; size?: { w: number; h: number } | null }) => {
  const u = new URL(v.src);
  if (v.provider === 'youtube') {
    u.searchParams.set('enablejsapi', '1');
    u.searchParams.set('origin', window.location.origin);
    u.searchParams.set('autoplay', opts.autoplay ? '1' : '0');
    u.searchParams.set('mute', opts.muted ? '1' : '0');
  } else if (v.provider === 'vimeo') {
    u.searchParams.set('autoplay', opts.autoplay ? '1' : '0');
    u.searchParams.set('muted', opts.muted ? '1' : '0');
    u.searchParams.set('playsinline', '1');
  } else {
    u.searchParams.set('autoplay', opts.autoplay ? 'true' : 'false');
    u.searchParams.set('mute', opts.muted ? 'true' : 'false');
    if (opts.size) { u.searchParams.set('width', String(opts.size.w)); u.searchParams.set('height', String(opts.size.h)); }
  }
  return u.toString();
};

/** Commands sent to a YouTube or Vimeo player inside an iframe. */
export const iframeControl = (frame: HTMLIFrameElement, provider: 'youtube' | 'vimeo'): PlayerControl => {
  const send = (msg: object) => { try { frame.contentWindow?.postMessage(JSON.stringify(msg), '*'); } catch { /* not ready */ } };
  if (provider === 'youtube') {
    const cmd = (func: string, args: unknown[] = []) => send({ event: 'command', func, args });
    return {
      play: () => cmd('playVideo'),
      pause: () => cmd('pauseVideo'),
      mute: () => cmd('mute'),
      unmute: () => { cmd('unMute'); cmd('setVolume', [100]); },
    };
  }
  return {
    play: () => send({ method: 'play' }),
    pause: () => send({ method: 'pause' }),
    mute: () => send({ method: 'setVolume', value: 0 }),
    unmute: () => send({ method: 'setVolume', value: 1 }),
  };
};

/** Ask the player to report its events (finished, errors) back to us. */
export const listenTo = (frame: HTMLIFrameElement, provider: 'youtube' | 'vimeo') => {
  const send = (msg: object) => { try { frame.contentWindow?.postMessage(JSON.stringify(msg), '*'); } catch { /* not ready */ } };
  if (provider === 'youtube') {
    send({ event: 'listening', id: 'mz-player', channel: 'widget' });
    send({ event: 'command', func: 'addEventListener', args: ['onStateChange'] });
    send({ event: 'command', func: 'addEventListener', args: ['onError'] });
  } else {
    send({ method: 'addEventListener', value: 'ended' });
    send({ method: 'addEventListener', value: 'error' });
  }
};

/** Reads a message from a player: 'ended', 'error' or null. */
export const playerEvent = (e: MessageEvent, provider: 'youtube' | 'vimeo'): 'ended' | 'error' | null => {
  const host = (() => { try { return new URL(e.origin).hostname; } catch { return ''; } })();
  if (provider === 'youtube' && !/youtube(-nocookie)?\.com$/.test(host)) return null;
  if (provider === 'vimeo' && !/vimeo\.com$/.test(host)) return null;
  let d: Record<string, unknown>;
  try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return null; }
  if (!d || typeof d !== 'object') return null;
  if (provider === 'youtube') {
    if (d.event === 'onStateChange' && d.info === 0) return 'ended';
    if (d.event === 'infoDelivery' && (d.info as { playerState?: number })?.playerState === 0) return 'ended';
    if (d.event === 'onError') return 'error';
    return null;
  }
  if (d.event === 'ended') return 'ended';
  if (d.event === 'error') return 'error';
  return null;
};

/* Facebook's video player script, loaded only when a Facebook video plays. */
interface FBVideo { play(): void; pause(): void; mute(): void; unmute(): void; subscribe(ev: string, cb: (e?: unknown) => void): { release: () => void } }
interface FBStatic {
  init(o: object): void;
  XFBML: { parse(el?: Element): void };
  Event: { subscribe(ev: string, cb: (msg: { type: string; id: string; instance: FBVideo }) => void): void; unsubscribe(ev: string, cb: unknown): void };
}
declare global { interface Window { FB?: FBStatic; fbAsyncInit?: () => void } }

let fbLoading: Promise<FBStatic> | null = null;
export const loadFacebook = (): Promise<FBStatic> => {
  if (window.FB) return Promise.resolve(window.FB);
  if (fbLoading) return fbLoading;
  fbLoading = new Promise((resolve, reject) => {
    window.fbAsyncInit = () => {
      window.FB!.init({ xfbml: false, version: 'v19.0' });
      resolve(window.FB!);
    };
    const s = document.createElement('script');
    s.src = 'https://connect.facebook.net/en_US/sdk.js';
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.onerror = () => { fbLoading = null; reject(new Error('Facebook player script did not load')); };
    document.body.appendChild(s);
  });
  return fbLoading;
};

/** Facebook's player script only handles ordinary video addresses; reels and others use the plain player. */
export const facebookScriptCanPlay = (url: string) => /facebook\.com\/(?:[^/]+\/videos\/|watch\/?\?v=|video\.php\?v=)/i.test(url);

/** Mounts a Facebook video with the script in `host` and returns its controls through the callbacks. */
export const mountFacebook = (host: HTMLElement, href: string, opts: {
  width: number; muted: boolean; autoplay: boolean;
  onReady: (c: PlayerControl) => void; onEnded: () => void; onError: () => void;
}) => {
  let cancelled = false;
  const id = `fbv-${Math.random().toString(36).slice(2)}`;
  host.innerHTML = '';
  const div = document.createElement('div');
  div.className = 'fb-video';
  div.id = id;
  div.setAttribute('data-href', href);
  div.setAttribute('data-width', String(Math.round(opts.width)));
  div.setAttribute('data-allowfullscreen', 'true');
  div.setAttribute('data-autoplay', opts.autoplay ? 'true' : 'false');
  div.setAttribute('data-show-text', 'false');
  host.appendChild(div);
  let subs: { release: () => void }[] = [];
  let FBref: FBStatic | null = null;
  const onReady = (msg: { type: string; id: string; instance: FBVideo }) => {
    if (cancelled || msg.type !== 'video' || msg.id !== id) return;
    const p = msg.instance;
    subs = [p.subscribe('finishedPlaying', () => !cancelled && opts.onEnded()), p.subscribe('error', () => !cancelled && opts.onError())];
    if (opts.muted) p.mute(); else p.unmute();
    if (opts.autoplay) p.play();
    opts.onReady({ play: () => p.play(), pause: () => p.pause(), mute: () => p.mute(), unmute: () => p.unmute() });
  };
  loadFacebook().then((FB) => {
    if (cancelled) return;
    FBref = FB;
    FB.Event.subscribe('xfbml.ready', onReady);
    FB.XFBML.parse(host);
  }).catch(() => !cancelled && opts.onError());
  return () => {
    cancelled = true;
    subs.forEach((s) => { try { s.release(); } catch { /* gone */ } });
    try { FBref?.Event.unsubscribe('xfbml.ready', onReady); } catch { /* gone */ }
    host.innerHTML = '';
  };
};

/** Facebook's own address for a video, without app tracking. */
export const facebookVideoHref = (v: VideoEmbed) => {
  try { return new URL(v.src).searchParams.get('href') || ''; } catch { return ''; }
};
