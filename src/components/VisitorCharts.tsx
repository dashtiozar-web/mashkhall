import React, { useEffect, useMemo, useRef, useState } from 'react';
import { geoCentroid, GeoPermissibleObjects } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import world from 'world-atlas/countries-110m.json';
import { Globe3D, GlobePlace } from './Globe3D';
import { ZoomControls } from './MapZoom';
import { Flag } from './Flag';
import { placeName } from '../lib/visits';
import { localeOf } from '../i18n/lang';
import { ISO_NUMERIC, SMALL_PLACES } from '../data/isoNumeric';

/*
 * The visitors' globe and the visits-per-day chart: the same realistic,
 * moving style as the members' maps on the home page, with zoom buttons.
 */

export interface VisitDatum { code: string; visits: number; people: number }

/** From few visits (gold) to many (deep red); a log scale keeps one busy country from washing out the rest. */
const HEAT = ['#F7D774', '#F2B04A', '#E8742A', '#D2452A', '#A8161E'];
const heat = (v: number, max: number) => HEAT[Math.min(HEAT.length - 1, Math.floor((Math.log(v + 1) / Math.log(max + 1)) * HEAT.length))];

/** Better marker points than the shape's centre, for countries with far-off islands or territories. */
const POINTS: Record<string, [number, number]> = {
  US: [-98, 39.5], FR: [2.4, 46.6], GB: [-1.8, 53.2], NO: [9, 61], NL: [5.4, 52.2], DK: [9.3, 56], RU: [60, 57], CA: [-100, 56.5],
  AU: [134, -25.5], NZ: [172.5, -41.5], CL: [-71, -34], ES: [-3.7, 40.2], PT: [-8.2, 39.6], IQ: [43.5, 32.5], IT: [12.5, 42.8],
};
const KURDISTAN: [number, number] = [44.2, 36.3];

const centroids = (() => {
  const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
  const fs = (feature(topo, topo.objects.countries) as unknown as { features: { id?: string; properties: { name: string } }[] }).features;
  const m = new Map<string, [number, number]>();
  fs.forEach((f) => { const id = f.id || (f.properties.name === 'Kosovo' ? 'XK' : ''); if (id) m.set(id, geoCentroid(f as unknown as GeoPermissibleObjects) as [number, number]); });
  return m;
})();

const pointOf = (code: string): [number, number] | null =>
  POINTS[code] || SMALL_PLACES[code] || (ISO_NUMERIC[code] && centroids.get(ISO_NUMERIC[code])) || null;

export const VisitorGlobe: React.FC<{ data: VisitDatum[]; selected: string | null; onSelect: (code: string | null) => void }> = ({ data, selected, onSelect }) => {
  const [hover, setHover] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const setZ = (k: number) => setZoom(Math.min(4, Math.max(1, Math.round(k * 100) / 100)));
  const kr = data.find((d) => d.code === 'IQ-KR');
  const rows = data.filter((d) => d.code !== 'IQ-KR' && d.visits > 0);
  const max = Math.max(1, ...data.map((d) => d.visits));
  const places: GlobePlace[] = rows.flatMap((d) => {
    const pt = pointOf(d.code);
    return pt ? [{ id: d.code, name: placeName(d.code), lng: pt[0], lat: pt[1], iso: ISO_NUMERIC[d.code], members: d.visits, colour: heat(d.visits, max) }] : [];
  });
  const focus = hover || selected;
  const focused = focus ? data.find((d) => d.code === (focus === 'kurdistan' ? 'IQ-KR' : focus)) : undefined;
  const focusCode = focus === 'kurdistan' ? 'IQ-KR' : focus;

  return (
    <figure className="relative m-0 overflow-hidden rounded-2xl border border-[#1c3450] bg-[radial-gradient(ellipse_at_center,#13263a_0%,#07111c_72%)] p-2 text-white sm:p-3">
      <ZoomControls onIn={() => setZ(zoom * 1.5)} onOut={() => setZ(zoom / 1.5)} onReset={() => setZoom(1)} canIn={zoom < 4} canOut={zoom > 1} zoomed={zoom > 1} />
      {focusCode && (
        <div className="pointer-events-none absolute start-3 top-3 z-10 rounded-xl border border-[#F2C14E]/40 bg-black/65 px-3 py-2 text-[0.875rem] shadow-lg backdrop-blur-sm">
          <p className="font-semibold"><span aria-hidden="true"><Flag code={focusCode} /></span> {placeName(focusCode)}</p>
          {focused ? (
            <p className="tabular-nums text-white/85"><span>{focused.visits.toLocaleString('en-GB')}</span> <span>visits</span> · <span>{focused.people.toLocaleString('en-GB')}</span> <span>visitors</span></p>
          ) : <p className="text-white/70">No visits in this period</p>}
        </div>
      )}
      <Globe3D zoom={zoom} places={places} unit="visits" labelTop={zoom > 1.4 ? 10 : 2}
        ariaLabel={`Globe of visits by country: ${places.length} countries. Drag to turn it.`}
        home={{ name: 'Kurdistan Region', lng: KURDISTAN[0], lat: KURDISTAN[1], members: kr?.visits || 0 }}
        focusId={focus} onHover={setHover}
        onPick={(id) => { const code = id === 'kurdistan' ? 'IQ-KR' : id; onSelect(selected === code ? null : code); }} />
      <figcaption className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 px-2 pb-1 text-[0.8125rem] text-white/75">
        <span>Fewer</span>
        <span className="flex overflow-hidden rounded-sm" aria-hidden="true">{HEAT.map((c) => <span key={c} className="h-2.5 w-7" style={{ background: c }} />)}</span>
        <span>More visits</span>
        <span className="ms-auto">Drag to turn; + and − to zoom. Estimated from network location; not exact.</span>
      </figcaption>
    </figure>
  );
};

const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(localeOf(), { day: 'numeric', month: 'short' });

/** Visits (golden columns) and visitors (a glowing line) per day, rising into place. */
export const VisitTrend: React.FC<{ days: { day: string; people: number; visits: number }[] }> = ({ days }) => {
  const [zoom, setZoom] = useState(1);
  const [tip, setTip] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // Draw at the real width of the screen, so the text stays readable on phones.
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.max(280, Math.round(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Start at the newest days whenever the chart is zoomed.
  useEffect(() => { const el = box.current; if (el) el.scrollLeft = el.scrollWidth; }, [zoom, days.length]);
  const geo = useMemo(() => {
    const H = width < 500 ? 230 : 260, top = 22, bottom = 30, left = 34;
    const W = Math.max(width, days.length * 14) * zoom;
    const max = Math.max(1, ...days.map((d) => d.visits));
    // Round steps (1, 2 or 5 × 10ⁿ), four of them up to the top.
    const raw = max / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const unit = [1, 2, 5, 10].map((m) => m * mag).find((u) => u >= raw) || mag * 10;
    const step = Math.max(1, Math.ceil(unit));
    const nice = step * Math.ceil(max / step);
    const slot = (W - left - 10) / Math.max(1, days.length);
    const y = (v: number) => H - bottom - (v / nice) * (H - top - bottom);
    const x = (i: number) => left + slot * i + slot / 2;
    return { H, W, top, bottom, left, nice, step, slot, y, x };
  }, [days, zoom, width]);
  if (days.length < 2) return null;
  const { H, W, nice, step, slot, y, x, left, bottom } = geo;
  const bw = Math.max(4, Math.min(70, slot * 0.62));
  const d3 = Math.min(9, bw * 0.22); // depth of the columns
  const line = days.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.people)}`).join(' ');
  const area = `${line} L${x(days.length - 1)},${H - bottom} L${x(0)},${H - bottom} Z`;
  const ticks = Array.from({ length: Math.round(nice / step) + 1 }, (_, i) => i * step);
  const showDates = days.map((_, i) => i).filter((i) => i === 0 || i === days.length - 1 || (slot > 46 && i % Math.ceil(60 / slot) === 0));
  const max = Math.max(...days.map((d) => d.visits));

  return (
    <figure className="relative m-0 overflow-hidden rounded-2xl border border-[#3a2a12] bg-[radial-gradient(ellipse_at_50%_0%,#2b1a10_0%,#140b07_70%)] p-3 text-white sm:p-4">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-[1rem] font-semibold">Visits per day</span>
        <span className="flex items-center gap-3 text-[0.8125rem] text-white/75">
          <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm bg-[linear-gradient(#F7D774,#C2401F)]" aria-hidden="true" />Visits</span>
          <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 rounded bg-[#7FD3FF] shadow-[0_0_6px_#7FD3FF]" aria-hidden="true" />Visitors</span>
        </span>
        <span className="ms-auto"><ZoomControls inline onIn={() => setZoom((z) => Math.min(8, z * 1.6))} onOut={() => setZoom((z) => Math.max(1, z / 1.6))} onReset={() => setZoom(1)}
          canIn={zoom < 8} canOut={zoom > 1} zoomed={zoom > 1} /></span>
      </figcaption>
      <div ref={box} className="mt-3 overflow-x-auto" dir="ltr">
        <svg key={`${days.length}-${days[0].day}`} viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block"
          role="img" aria-label={`Visits per day over ${days.length} days, up to ${max} a day`} onMouseLeave={() => setTip(null)}>
          <defs>
            <linearGradient id="vt-front" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F7D774" />
              <stop offset="0.55" stopColor="#E8742A" />
              <stop offset="1" stopColor="#8E1A1A" />
            </linearGradient>
            <linearGradient id="vt-side" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#B9822E" />
              <stop offset="1" stopColor="#4A0E0E" />
            </linearGradient>
            <linearGradient id="vt-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7FD3FF" stopOpacity="0.35" />
              <stop offset="1" stopColor="#7FD3FF" stopOpacity="0" />
            </linearGradient>
            <filter id="vt-glow" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          {/* Grid */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={W - 6} y1={y(t)} y2={y(t)} stroke="#ffffff" strokeOpacity={t ? 0.08 : 0.25} strokeDasharray={t ? '3 5' : undefined} />
              <text x={left - 6} y={y(t) + 4} textAnchor="end" className="fill-white/55 font-sans" style={{ fontSize: 11 }}>{t}</text>
            </g>
          ))}
          {/* Visits: golden 3D columns rising into place */}
          {days.map((d, i) => {
            const cx = x(i), top = y(d.visits), h = Math.max(2, H - bottom - top);
            return (
              <g key={d.day} className="vt-rise" style={{ animationDelay: `${Math.min(1.2, i * 0.06)}s` }} opacity={tip === null || tip === i ? 1 : 0.55}>
                <path d={`M${cx + bw / 2},${top} l${d3},${-d3} v${h} l${-d3},${d3} Z`} fill="url(#vt-side)" />
                <path d={`M${cx - bw / 2},${top} l${d3},${-d3} h${bw} l${-d3},${d3} Z`} fill="#FFE7A3" />
                <rect x={cx - bw / 2} y={top} width={bw} height={h} fill="url(#vt-front)" />
                <rect x={cx - bw / 2} y={top} width={bw * 0.18} height={h} fill="#ffffff" opacity={0.18} />
              </g>
            );
          })}
          {/* Visitors: a glowing line drawn across, its points pulsing */}
          <path d={area} fill="url(#vt-area)" className="vt-fade" />
          <path d={line} fill="none" stroke="#7FD3FF" strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="vt-draw" filter="url(#vt-glow)" />
          {days.map((d, i) => (
            <circle key={d.day} cx={x(i)} cy={y(d.people)} r={tip === i ? 6 : days.length > 60 ? 0 : 3.6} fill="#ffffff" stroke="#7FD3FF" strokeWidth={2} className="vt-dot" style={{ animationDelay: `${1 + Math.min(1, i * 0.04)}s` }} />
          ))}
          {showDates.map((i) => (
            <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 && slot < 60 ? 'start' : i === days.length - 1 && slot < 60 ? 'end' : 'middle'} className="fill-white/60 font-sans" style={{ fontSize: 11 }}>{shortDate(days[i].day)}</text>
          ))}
          {/* Hover areas, one per day */}
          {days.map((d, i) => (
            <rect key={d.day} x={x(i) - slot / 2} y={0} width={slot} height={H} fill="transparent" onMouseEnter={() => setTip(i)} onClick={() => setTip(i)}>
              <title>{`${shortDate(d.day)}: ${d.visits} visits, ${d.people} visitors`}</title>
            </rect>
          ))}
          {tip !== null && (() => {
            const d = days[tip];
            const tx = Math.min(W - 130, Math.max(left, x(tip) - 62));
            const ty = Math.max(4, y(d.visits) - 60);
            return (
              <g pointerEvents="none">
                <rect x={tx} y={ty} width={124} height={46} rx={8} fill="#000" fillOpacity={0.75} stroke="#F2C14E" strokeOpacity={0.6} />
                <text x={tx + 10} y={ty + 18} className="fill-white font-sans font-semibold" style={{ fontSize: 12 }}>{shortDate(d.day)}</text>
                <text x={tx + 10} y={ty + 36} className="fill-white/85 font-sans" style={{ fontSize: 12 }}>{`${d.visits} visits · ${d.people} visitors`}</text>
              </g>
            );
          })()}
        </svg>
      </div>
      {zoom > 1 && <p className="mt-1 text-[0.75rem] text-white/60">Scroll sideways to see earlier days.</p>}
    </figure>
  );
};
