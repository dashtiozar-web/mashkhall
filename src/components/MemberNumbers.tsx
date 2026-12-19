import React from 'react';
import { Lock, Users } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { TIERS } from '../lib/tiers';
import { useTierStats } from '../lib/memberCounts';

/**
 * Numbers instead of names, for everyone who may not see our members:
 * visitors see how many members there are; signed-in Komar and Piştîwan
 * members also see how many Pêşeng, Piştîwan and Komar members there are.
 */
export const MemberNumbers: React.FC<{ chapterId?: string; placeName?: string }> = ({ chapterId, placeName }) => {
  const { countedMembers } = useData();
  const { currentUser, isMember, isAdmin } = useAuth();
  const tiers = useTierStats(isMember || isAdmin);
  const total = chapterId ? countedMembers.filter((p) => p.chapterId === chapterId).length : countedMembers.length;
  const byTier = tiers ? (chapterId ? tiers.byChapter[chapterId] : tiers.total) : undefined;

  return (
    <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <p className="flex items-center gap-3">
          <Users className="h-7 w-7 text-navy" aria-hidden="true" />
          <span className="font-serif text-[2.75rem] leading-none font-semibold tabular-nums">{total}</span>
          <span className="text-[1.125rem] text-ink-soft">{total === 1 ? 'member' : 'members'}{placeName ? <> · <bdi>{placeName}</bdi></> : null}</span>
        </p>
      </div>
      {byTier && (
        <ul className="mt-6 grid gap-3 sm:grid-cols-3">
          {TIERS.map((t) => (
            <li key={t.id} className="rounded-2xl border-2 p-4" style={{ borderColor: `${t.colour}55` }}>
              <p className="font-kurdish text-[1.375rem] font-bold" lang="ckb" dir="rtl" translate="no" style={{ color: t.colour }}>{t.ku}</p>
              <p className="ku-sub text-[0.9375rem] text-ink-soft">{t.name}</p>
              <p className="mt-2 font-serif text-[2rem] leading-none font-semibold tabular-nums">{byTier[t.id] || 0}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 flex items-start gap-2 text-[0.9375rem] text-muted">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {currentUser
            ? 'To protect our members, names and details are shown only to Pêşeng members. You can see how many members there are.'
            : 'To protect our members, names and details are not public. You can see how many members there are.'}
        </span>
      </p>
    </div>
  );
};
