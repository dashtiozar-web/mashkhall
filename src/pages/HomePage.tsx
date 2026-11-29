import React, { Suspense, lazy, useMemo } from 'react';
import { HandHeart, Landmark, Scale, BookOpen, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { videoEmbed } from '../lib/video';
import { Button, Container, EmptyState, SectionHeading, TextLink } from '../components/ui';
import { CouncilRanking } from '../components/UKCouncilMap';

const MembersMaps = lazy(() => import('../components/MembersMaps'));
import { MemberCount } from '../components/MemberCount';
import { VisitorAnalytics } from '../components/VisitorAnalytics';
import { ReferendumCall, REFERENDUM_PUBLIC, REFERENDUM_URL } from '../components/ReferendumCall';
import { Facebook, Vote } from 'lucide-react';
import { MZ_DEFINITION } from './AboutPage';
import { KurdistanCover } from '../components/KurdistanCover';
import { CampaignSection } from '../components/CampaignPoster';
import { embeddablePage, FacebookFeed } from '../components/FacebookFeed';
import { ArticleShowcase } from '../components/Showcase';
import { FacebookPageCard } from '../components/FacebookPageCard';
import { VideoShowcase } from '../components/VideoShowcase';
import { TorchEmblem } from '../components/TorchEmblem';

interface HomePageProps {
  onNavigate: (tab: string, param?: string) => void;
  onOpenAuth: () => void;
}

/** The identity's bold element: the painted torch of Mashkhally Zhyanawa
 *  (مەشخەڵی ژیانەوە, "the torch of revival"), its flame alive, in front of
 *  falling fire, with the name in both scripts. */
const Emblem: React.FC = () => (
  <figure className="mx-auto w-full max-w-[360px] lg:mx-0 lg:ms-auto">
    <div className="overflow-hidden rounded-2xl border border-white/15 shadow-[0_28px_60px_-30px_rgba(0,0,0,0.75)]">
      <TorchEmblem className="aspect-[4/5] w-full" />
      <div className="border-t border-white/10 bg-[#1F100B] px-6 pt-3 pb-5 text-center">
        <p className="font-serif text-[1.625rem] font-semibold text-white" translate="no">Mashkhally Zhyanawa</p>
        <p className="mt-1 font-kurdish text-[1.375rem] text-[#F2C14E]" lang="ckb" dir="rtl" translate="no">مەشخەڵی ژیانەوە</p>
      </div>
    </div>
  </figure>
);

const AREA_ICONS = [Scale, Landmark, Users, BookOpen];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { siteSettings, chapters, articles } = useData();

  const published = useMemo(
    () =>
      articles
        .filter((a) => a.status === 'published')
        .sort((a, b) => (b.publishedAt || b.createdAt || '').localeCompare(a.publishedAt || a.createdAt || '')),
    [articles],
  );
  /** The ten newest written pieces, and separately the ten newest videos, on the home page. */
  // Every article (newest first) for the banner, and every playable video for the video section.
  const latest = published.filter((a) => a.contentType !== 'video_speech');
  const latestVideos = published.filter((a) => a.contentType === 'video_speech' && videoEmbed(a.videoUrl));
  const areas = siteSettings.areasOfWork || [];
  const hasFeed = Boolean(embeddablePage(siteSettings.facebookPageUrl));

  return (
    <>
      {/* Hero: rotating council landmarks behind the welcome */}
      <section className="relative isolate overflow-hidden">
        <KurdistanCover />
        <Container className="relative z-10 grid items-center gap-14 pt-12 pb-20 sm:pt-16 sm:pb-24 lg:grid-cols-[1.3fr_1fr] lg:gap-16 lg:pt-20 lg:pb-24">
          <div className="text-white">
            <p className="flex flex-wrap items-baseline gap-x-3 text-[1.0625rem] text-[#F2C14E]">
              <span className="font-kurdish text-[1.5rem] leading-none" lang="ckb" dir="rtl">بەخێربێن</span>
              <span className="font-medium">Welcome</span>
            </p>
            <h1 className="mt-5 max-w-[21ch] text-[2.5rem] leading-[1.1] font-semibold text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] sm:text-[3.25rem]">
              Carrying the torch of revival, together.
            </h1>
            <p className="mt-4 text-[1.1875rem] font-semibold text-[#F2C14E] [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">Good character, good movement, good governance</p>
            <p className="mt-6 max-w-[52ch] text-[1.1875rem] leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.35)]">
              A roadmap for restoring trust and self-confidence to our society, through self-education and self-organisation.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => onNavigate('apply')}>Become a member</Button>
              <Button size="lg" variant="inverse" onClick={() => onNavigate('about')}>What Mashkhally Zhyanawa is</Button>
              {REFERENDUM_PUBLIC && (
              <a href={REFERENDUM_URL} target="_blank" rel="noopener"
                className="inline-flex items-center gap-2 rounded-lg bg-[#F2C14E] px-6 py-3.5 text-[1.0625rem] font-bold text-[#2A110A] no-underline hover:bg-[#FFD36B]">
                <Vote className="h-5 w-5" aria-hidden="true" /> Civil Referendum 2026<span className="sr-only"> (opens in a new tab)</span>
              </a>
              )}
            </div>
          </div>
          <Emblem />
        </Container>
        <div className="rule-fire relative z-10" aria-hidden="true" />
      </section>

      {/* The People's Seal campaign poster, the first thing under the cover */}
      <CampaignSection />

      {/* Civil Referendum 2026 (hidden until announced) */}
      <ReferendumCall />

      {/* Mission */}
      <section className="border-b border-line bg-surface">
        <Container className="grid gap-6 py-10 sm:py-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
          <h2 className="flex items-center gap-3 font-sans text-[0.875rem] font-semibold tracking-[0.08em] text-crimson uppercase">
            <span className="h-[3px] w-8 bg-crimson" aria-hidden="true" /> Our message
          </h2>
          <div className="border-s-4 border-navy ps-5 sm:ps-7">
            <p className="font-serif text-[1.375rem] leading-snug text-ink sm:text-[1.625rem]">
              {MZ_DEFINITION}
            </p>
            <TextLink className="mt-5" onClick={() => onNavigate('about')}>
              Read more about Mashkhally Zhyanawa
            </TextLink>
          </div>
        </Container>
      </section>

      {/* In memory of Rebin Shamamki */}
      <section className="border-b border-white/10 bg-[#120A07] text-white">
        <Container className="py-10">
          <a href="/rebin-shamamki" className="group mx-auto flex max-w-3xl flex-col gap-6 rounded-xl border border-white/12 bg-white/[0.04] p-6 no-underline hover:border-white/30 sm:flex-row sm:items-center">
            <img src="/images/rebin-shamamki.jpg" alt="" width={120} height={136} loading="lazy" className="h-[136px] w-[120px] shrink-0 rounded-lg object-cover object-top" />
            <div className="min-w-0">
              <p className="text-[0.8125rem] font-semibold tracking-[0.1em] text-[#F2C14E] uppercase">In memory</p>
              <p className="mt-1 font-serif text-[1.625rem] leading-snug font-semibold text-white">Rebin Shamamki</p>
              <p className="mt-2 text-white/75">Rebin Shamamki (1965–2026): veteran Peshmerga, lawyer for the wronged, and committed writer.</p>
              <span className="mt-4 inline-block h-[2px] w-12 bg-[#B3261E]" aria-hidden="true" />
              <p className="mt-2 font-semibold text-white group-hover:underline">Read about his life</p>
            </div>
          </a>
        </Container>
      </section>

      {/* Our Membership: live count of approved members */}
      <section>
        <Container className="pt-12 sm:pt-16">
          <MemberCount onNavigate={onNavigate} />
        </Container>
      </section>

      {/* What we do */}
      {areas.length > 0 && (
        <section>
          <Container className="py-12 sm:py-16">
            <SectionHeading title="What we do" intro="Four strands of work, carried out by our volunteers in Kurdistan and abroad." />
            <div className="grid gap-5 md:grid-cols-2">
              {areas.map((area, i) => {
                const Icon = AREA_ICONS[i % AREA_ICONS.length];
                return (
                  <div key={area.id} className="flex gap-5 rounded-2xl border border-line bg-surface p-6 sm:p-7">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-tint text-navy">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-[1.3125rem] leading-snug font-semibold">{area.title}</h3>
                      <p className="mt-2 text-[1.0313rem] text-ink-soft">{area.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Container>
        </section>
      )}

      {/* Our Facebook Page: follow it, then see its latest posts */}
      <section className="fb-section relative overflow-hidden border-y border-[#2a1a10]">
        <Container className="relative py-14 sm:py-20">
          <div className="text-center">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#1877F2]/15 px-4 py-1.5 text-[0.9375rem] font-semibold text-[#8AB8FF] ring-1 ring-[#1877F2]/40">
              <Facebook className="h-4 w-4" aria-hidden="true" /> Follow us on Facebook
            </p>
            <h2 className="mt-4 text-[2rem] leading-tight font-semibold text-white sm:text-[2.75rem]">Join us on our Facebook Page</h2>
            <p className="mx-auto mt-3 max-w-[56ch] text-[1.0625rem] text-white/75">
              Demonstrations, workshops, commemorations and online meetings, shared as they happen. One tap on Follow and our news comes to you.
            </p>
          </div>
          {/* With the Page's own address saved, its latest posts show beside the card. */}
          <div className={`mt-10 grid gap-8 ${hasFeed ? 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,500px)] lg:items-start' : 'mx-auto max-w-[780px]'}`}>
            <div className={hasFeed ? 'lg:sticky lg:top-28' : ''}>
              <FacebookPageCard />
              <div className="mt-5 flex justify-center">
                <Button variant="secondary" onClick={() => onNavigate('activities')}>See all activities</Button>
              </div>
            </div>
            {hasFeed && <FacebookFeed height={760} />}
          </div>
        </Container>
      </section>

      {/* Latest publications */}
      <section className="border-t border-line">
        <Container className="py-12 sm:py-16">
          <SectionHeading
            title="Latest from Mashkhally Zhyanawa"
            intro="Statements, research and reports from our members."
            action={
              published.length > 0 ? (
                <Button variant="secondary" onClick={() => onNavigate('news')}>All news and reports</Button>
              ) : undefined
            }
          />

          {latest.length > 0 ? (
            <ArticleShowcase articles={latest} />
          ) : (
            <EmptyState
              title="Our first reports are on their way"
              body="Statements and research from our members will be published here after editorial review. Members can submit articles from their account."
              action={<Button variant="secondary" onClick={() => onNavigate('member-dashboard')}>Submit an article</Button>}
            />
          )}
        </Container>
      </section>

      {/* Latest videos, apart from the articles */}
      {latestVideos.length > 0 && (
        <section className="border-t border-line bg-[#1F100B] text-white">
          <Container className="py-12 sm:py-16">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="block h-0.5 w-10 bg-[#F2C14E]" aria-hidden="true" />
                <h2 className="mt-4 text-[1.75rem] font-semibold text-white sm:text-[2rem]">Videos</h2>
                <p className="mt-2 max-w-[60ch] text-white/75">Talks, statements and reports on video, playing one after another here on our website.</p>
              </div>
              <button type="button" onClick={() => onNavigate('videos')} className="shrink-0 cursor-pointer self-start rounded-lg border border-white/40 px-4 py-2 font-semibold text-white hover:bg-white/10 sm:self-auto">All videos</button>
            </div>
            <VideoShowcase videos={latestVideos} />
          </Container>
        </section>
      )}

      {/* Members: the five provinces of Kurdistan and the countries abroad */}
      <section className="border-y border-line bg-stone">
        <Container className="py-12 sm:py-16">
          <SectionHeading
            title="Our members, in Kurdistan and abroad"
            intro="Members join from the five provinces of Kurdistan and from Britain, Australia, Canada, Germany and the USA. Choose a place to see its members."
            action={<Button variant="secondary" onClick={() => onNavigate('directory')}>All members</Button>}
          />
          <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-3xl bg-stone-deep" aria-hidden="true" />}>
            <MembersMaps onOpen={(slug) => onNavigate('chapter', slug)} />
          </Suspense>
          <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:items-start">
            <CouncilRanking />
            <div className="flex flex-col gap-4 rounded-3xl border border-line bg-navy-tint p-6">
              <div>
                <h2 className="text-[1.375rem] font-semibold">Our structure</h2>
                <p className="mt-1 text-ink-soft">The Board of Directors, the leaders and teams of each province and country, and the Production Team.</p>
              </div>
              <div><Button onClick={() => onNavigate('structure')}>See the organisation chart</Button></div>
            </div>
          </div>
        </Container>
      </section>

      {/* Visitors from around the world */}
      <section>
        <Container className="pt-12 sm:pt-16">
          <VisitorAnalytics mode="public" />
        </Container>
      </section>

      {/* Get involved */}
      <section>
        <Container className="py-12 sm:py-16">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="band-texture rounded-2xl p-8 text-white sm:p-10">
              <Users className="h-8 w-8 text-amber" aria-hidden="true" />
              <h2 className="mt-5 text-[1.875rem] font-semibold text-white">Become a member</h2>
              <p className="mt-3 max-w-[44ch] text-[1.0625rem] text-white/85">
                Membership is open to anyone who shares our commitment to non-violence, human rights and freedom of
                expression. Your details stay private unless you choose otherwise.
              </p>
              <Button variant="inverse" size="lg" className="mt-8" onClick={() => onNavigate('apply')}>
                Apply to join
              </Button>
            </div>
            <div className="rounded-2xl border border-line border-t-4 border-t-ember bg-surface p-8 sm:p-10">
              <HandHeart className="h-8 w-8 text-navy" aria-hidden="true" />
              <h2 className="mt-5 text-[1.875rem] font-semibold">Support our work</h2>
              <p className="mt-3 max-w-[44ch] text-[1.0625rem] text-ink-soft">
                We are funded by our members and supporters, not by any government or political party. Your donation
                keeps our documentation and community work independent.
              </p>
              <Button size="lg" className="mt-8" onClick={() => onNavigate('donate')}>
                Make a donation
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
};
