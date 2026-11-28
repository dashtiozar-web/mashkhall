import React, { useEffect, useState } from 'react';
import { Download, Maximize2, Megaphone, Share2, X } from 'lucide-react';
import { Container } from './ui';

/**
 * The People's Seal campaign poster (کەمپینی مۆری خەڵک). Shown on the home
 * page, in a pop-up once a day for every visitor and member, and from a small
 * pulsing button on every page. It carries no link to the referendum.
 * To take the campaign down: set CAMPAIGN_ON to false.
 */
export const CAMPAIGN_ON = true;
const POSTER = '/images/campaign/peoples-seal-poster.jpg';
const SEEN_KEY = 'mz_campaign_seen';
const OPEN_EVENT = 'mz-campaign-open';

const KU_TITLE = 'کەمپینی مۆری خەڵک';
const KU_CALL = 'بەڵێ بۆ دوورکەوتنەوەی پارتی و یەکێتی لە دەسەڵات';

const today = () => new Date().toISOString().slice(0, 10);

const savePoster = () => {
  const a = document.createElement('a');
  a.href = POSTER;
  a.download = 'peoples-seal-campaign.jpg';
  document.body.appendChild(a);
  a.click();
  a.remove();
};

/** Shares the poster picture itself where the phone allows it; otherwise saves it. */
const sharePoster = async () => {
  try {
    const blob = await (await fetch(POSTER)).blob();
    const file = new File([blob], 'peoples-seal-campaign.jpg', { type: 'image/jpeg' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: KU_TITLE, text: KU_CALL });
      return;
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return;
  }
  savePoster();
};

const Actions: React.FC<{ onView?: () => void; compact?: boolean }> = ({ onView, compact }) => {
  const btn = `inline-flex items-center justify-center gap-2 rounded-xl font-bold no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${compact ? 'px-4 py-2.5 text-[0.9375rem]' : 'px-6 py-3.5 text-[1.0625rem]'}`;
  return (
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={sharePoster} className={`${btn} bg-white text-[#7A0F0F] hover:bg-[#FFE9E3]`}>
        <Share2 className="h-5 w-5" aria-hidden="true" /> Share the poster
      </button>
      <button type="button" onClick={savePoster} className={`${btn} border border-white/70 text-white hover:bg-white/10`}>
        <Download className="h-5 w-5" aria-hidden="true" /> Save the poster
      </button>
      {onView && (
        <button type="button" onClick={onView} className={`${btn} border border-white/40 text-white/90 hover:bg-white/10`}>
          <Maximize2 className="h-5 w-5" aria-hidden="true" /> View full size
        </button>
      )}
    </div>
  );
};

const openCampaign = () => window.dispatchEvent(new Event(OPEN_EVENT));

/** The big campaign section on the home page, straight under the cover. */
export const CampaignSection: React.FC = () => {
  if (!CAMPAIGN_ON) return null;
  return (
    <section aria-labelledby="campaign-heading" className="campaign-bg relative isolate overflow-hidden border-b-4 border-[#E3262A] text-white">
      <div className="campaign-rays pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
      <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(300px,460px)] lg:gap-16">
        <div className="order-2 lg:order-1">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-1.5 text-[0.875rem] font-bold tracking-[0.08em] text-white uppercase ring-1 ring-white/30">
            <span className="campaign-dot h-2.5 w-2.5 rounded-full bg-[#FF3B3B]" aria-hidden="true" />
            Campaign
          </p>
          <h2 id="campaign-heading" className="mt-5 w-fit font-kurdish text-[2.5rem] leading-[1.25] font-bold text-white [text-shadow:0_3px_20px_rgba(0,0,0,0.45)] sm:text-[3.25rem]" lang="ckb" dir="rtl" translate="no">
            {KU_TITLE}
          </h2>
          <p className="mt-4 w-fit rounded-lg bg-[#B3161B] px-4 py-2 font-kurdish text-[1.5rem] leading-snug font-semibold text-white shadow-lg sm:text-[1.875rem]" lang="ckb" dir="rtl" translate="no">
            {KU_CALL}
          </p>
          <p className="mt-5 max-w-[56ch] text-[1.125rem] leading-relaxed text-white/90">
            The People’s Seal campaign. Share the poster with your family, friends and groups, and help spread the word.
          </p>
          <div className="mt-8"><Actions onView={openCampaign} /></div>
        </div>
        <button type="button" onClick={openCampaign} aria-label="View the campaign poster full size"
          className="campaign-float order-1 mx-auto block w-full max-w-[460px] cursor-zoom-in rounded-2xl focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white lg:order-2">
          <span className="campaign-glow block overflow-hidden rounded-2xl ring-4 ring-white/85">
            <img src={POSTER} alt={`${KU_TITLE}: ${KU_CALL}`} width={1080} height={1350} className="block h-auto w-full" loading="eager" />
          </span>
        </button>
      </Container>
    </section>
  );
};

/**
 * The poster in a pop-up: opens by itself once a day for each visitor, and
 * whenever the campaign button or the home poster is pressed.
 */
export const CampaignPopup: React.FC = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!CAMPAIGN_ON) return;
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    let seen = '';
    try { seen = localStorage.getItem(SEEN_KEY) || ''; } catch { /* storage blocked */ }
    const t = seen === today() ? 0 : window.setTimeout(() => setOpen(true), 2500);
    return () => { window.removeEventListener(OPEN_EVENT, onOpen); if (t) clearTimeout(t); };
  }, []);
  useEffect(() => {
    if (!open) return;
    try { localStorage.setItem(SEEN_KEY, today()); } catch { /* storage blocked */ }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);
  if (!CAMPAIGN_ON) return null;
  return (
    <>
      {/* A pulsing button on every page that brings the poster back */}
      {!open && (
        <button type="button" onClick={() => setOpen(true)} aria-label={`${KU_TITLE}: view the poster`}
          className="campaign-fab fixed start-4 bottom-4 z-[60] flex items-center gap-2 rounded-full bg-[#C8161D] p-1.5 text-white sm:pe-4 shadow-[0_10px_30px_-6px_rgba(200,22,29,0.7)] ring-2 ring-white">
          <img src={POSTER} alt="" className="h-11 w-11 rounded-full object-cover object-top" />
          <span className="hidden font-kurdish text-[1rem] font-bold sm:inline" lang="ckb" dir="rtl" translate="no">{KU_TITLE}</span>
          <Megaphone className="hidden h-4 w-4 sm:block" aria-hidden="true" />
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label={KU_TITLE}
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="campaign-pop relative flex max-h-full w-full max-w-[540px] flex-col items-center gap-4">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" autoFocus
              className="absolute -top-1 end-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#7A0F0F] shadow-lg hover:bg-[#FFE9E3] sm:-end-14 sm:top-0">
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
            <img src={POSTER} alt={`${KU_TITLE}: ${KU_CALL}`} className="campaign-glow block max-h-[calc(100vh-150px)] w-auto max-w-full rounded-2xl ring-4 ring-white/85" />
            <Actions compact />
          </div>
        </div>
      )}
    </>
  );
};
