import { PartnerLevels } from '@/modules/domains/partner/levels/PartnerLevels';
import { LEVELS, MEMBERSHIP } from '../partner.data';

export default function PartnerLevelsPage() {
  return (
    <>
      <div>
        <h2 className="text-lg font-semibold text-text-primary">Levels and benefits</h2>
        <p className="mt-1 text-sm text-text-secondary">
          The discount is taken off the yearly list price. Levels are reviewed on the purchases of the last twelve months.
        </p>
      </div>
      <PartnerLevels levels={LEVELS} current={MEMBERSHIP.level.key} accepted={MEMBERSHIP.acceptedLevel?.key} />
    </>
  );
}
