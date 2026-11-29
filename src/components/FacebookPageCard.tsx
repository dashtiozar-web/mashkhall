import React, { useState } from 'react';
import { Check, ExternalLink, Facebook, Share2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { facebookLink } from './FacebookFeed';

/*
 * Our Facebook Page, shown like the Page itself: its cover photo and torch
 * profile picture, with a large Follow button. The cover drifts slowly, the
 * torch glows and sparks rise from it, and the Follow button pulses.
 */
const COVER = '/images/facebook/cover.jpg';
const PROFILE = '/images/facebook/profile.jpg';
const PAGE_NAME = 'مەشخەڵی ژیانەوە/ خەتیرا ڤەژینێ';
const MOTTO = 'کەسێتی باش، بزاوتی باش، حوکمڕانی باش';

const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  left: 8 + ((i * 37) % 84), delay: (i % 7) * 0.7, dur: 4 + (i % 4), size: 3 + (i % 3),
}));

export const FacebookPageCard: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { siteSettings } = useData();
  const href = facebookLink(siteSettings.facebookPageUrl);
  const [shared, setShared] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: PAGE_NAME, url: href }); return; }
      await navigator.clipboard.writeText(href);
      setShared(true);
      window.setTimeout(() => setShared(false), 2500);
    } catch { /* cancelled */ }
  };

  return (
    <div className="fb-card relative overflow-hidden rounded-3xl bg-[#18191A] text-white shadow-[0_30px_70px_-30px_rgba(0,0,0,0.75)] ring-1 ring-white/10">
      {/* Cover photo, drifting slowly, with sparks rising from the torch */}
      <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className="relative block aspect-[2.46/1] overflow-hidden">
        <img src={COVER} alt="" className="fb-cover absolute inset-0 h-full w-full object-cover" />
        <span className="fb-flare pointer-events-none absolute -top-[10%] right-[10%] h-[65%] w-[28%] rounded-full" />
        {SPARKS.map((s, i) => (
          <span key={i} className="fb-spark pointer-events-none absolute top-[26%] rounded-full bg-[#FFB347]"
            style={{ right: `${16 + (s.left % 14)}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }} />
        ))}
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#18191A] to-transparent" />
      </a>

      <div className={`relative ${compact ? 'px-5 pb-6' : 'px-6 pb-8 sm:px-10'}`}>
        {/* The torch profile picture inside a turning ring of fire */}
        <div className={`relative mx-auto ${compact ? '-mt-12 h-24 w-24' : '-mt-14 h-28 w-28 sm:-mt-24 sm:h-48 sm:w-48'}`}>
          <span className="fb-glow absolute -inset-6 rounded-full" aria-hidden="true" />
          <span className="fb-ring absolute -inset-1.5 rounded-full" aria-hidden="true" />
          <img src={PROFILE} alt="Mashkhally Zhyanawa’s torch logo" className="relative h-full w-full rounded-full border-4 border-[#18191A] object-cover" />
          <span className="absolute end-0 bottom-1 flex h-8 w-8 sm:end-1 sm:bottom-2 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-[#1877F2] ring-4 ring-[#18191A]" aria-hidden="true">
            <Facebook className="h-5 w-5" fill="currentColor" strokeWidth={0} />
          </span>
        </div>

        <div className="mt-4 text-center">
          <h3 className={`font-kurdish leading-snug font-bold text-white ${compact ? 'text-[1.5rem]' : 'text-[1.75rem] sm:text-[2.25rem]'}`} lang="ckb" dir="rtl" translate="no">{PAGE_NAME}</h3>
          <p className="mt-1 text-[0.9375rem] text-white/65">Our Facebook Page</p>
          {!compact && (
            <p className="mx-auto mt-4 w-fit rounded-full bg-white/[0.07] px-4 py-1.5 font-kurdish text-[1.0625rem] text-[#FFD27A] ring-1 ring-[#FFB347]/30" lang="ckb" dir="rtl" translate="no">{MOTTO}</p>
          )}
          <p className={`mx-auto text-white/80 ${compact ? 'mt-3 max-w-[36ch] text-[0.9375rem]' : 'mt-4 max-w-[52ch] text-[1.0625rem]'}`}>
            Our news, statements, events and campaigns are posted on Facebook first. Follow the Page so you never miss them.
          </p>
        </div>

        <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center">
          <a href={href} target="_blank" rel="noopener noreferrer"
            className="fb-follow relative inline-flex min-h-14 items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-[#1877F2] px-6 text-[1.1875rem] font-bold whitespace-nowrap text-white no-underline sm:px-8 hover:bg-[#166FE5] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white">
            <Facebook className="h-6 w-6" fill="currentColor" strokeWidth={0} aria-hidden="true" />
            Follow our Page
            <ExternalLink className="hidden h-4 w-4 opacity-80 sm:block" aria-hidden="true" />
          </a>
          <button type="button" onClick={share}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-white/10 px-6 text-[1.0625rem] font-semibold text-white ring-1 ring-white/20 hover:bg-white/15">
            {shared ? <Check className="h-5 w-5" aria-hidden="true" /> : <Share2 className="h-5 w-5" aria-hidden="true" />}
            {shared ? 'Link copied' : 'Share the Page'}
          </button>
        </div>
      </div>
    </div>
  );
};
