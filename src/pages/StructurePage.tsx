import React from 'react';
import { useData } from '../context/DataContext';
import { Button, Container, PageHeader } from '../components/ui';
import { OrgStructureChart } from '../components/OrgStructureChart';
import { useAssignments } from '../lib/orgStructure';
import { useNewsBanners } from '../lib/newsBanner';
import { useMemberCount } from '../components/MemberCount';
import { useTiers } from '../lib/useTiers';

interface StructurePageProps {
  onNavigate: (tab: string, param?: string) => void;
}

/** The public organisation chart, drawn from live appointments. */
export const StructurePage: React.FC<StructurePageProps> = ({ onNavigate }) => {
  const { chapters } = useData();
  const assignments = useAssignments();
  const { banners } = useNewsBanners(false);
  const { total } = useMemberCount();
  const { publicProfiles } = useData();
  const { canSee } = useTiers();

  return (
    <>
      <PageHeader
        title="Our structure"
        intro="How Mashkhally Zhyanawa Organisation is organised: the Board of Directors with its eight centres, the groups in cities and countries with their Lobby Supervisors and four corners, our members by kind of membership, and the Production Team."
      />
      <Container className="py-12 sm:py-16">
        {assignments === null ? (
          <p className="py-16 text-center text-muted">Loading the organisation chart…</p>
        ) : (
          <OrgStructureChart assignments={assignments} profiles={publicProfiles} councils={chapters} activities={banners} />
        )}
        <div className="mt-16 rounded-2xl border border-line bg-surface p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <p className="text-ink-soft">
            <strong className="text-ink">{total.toLocaleString('en-GB')} approved members</strong> belong to Mashkhally Zhyanawa. {canSee ? 'Positions marked “Vacant” are not currently held.' : 'To protect our members, who holds each position is shown only to Pêşeng members.'}
          </p>
          <div className="mt-4 flex shrink-0 flex-wrap gap-3 sm:mt-0">
            <Button variant="secondary" onClick={() => onNavigate('directory')}>Councils and people</Button>
            <Button onClick={() => onNavigate('apply')}>Become a member</Button>
          </div>
        </div>
      </Container>
    </>
  );
};
