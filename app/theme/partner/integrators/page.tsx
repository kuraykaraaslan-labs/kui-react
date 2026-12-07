'use client';
import { useState } from 'react';
import { InlineAlert } from '@/modules/app/InlineAlert';
import { Callout } from '@/modules/ui/Callout';
import { IntegratorList } from '@/modules/domains/partner/team/IntegratorList';
import { INTEGRATORS } from '../partner.data';

export default function PartnerIntegratorsPage() {
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <>
      <h2 className="text-lg font-semibold text-text-primary">Integrators</h2>
      <Callout variant="info" title={null}>
        Distributors see the integrators that work through them. Their registrations come to you first for confirmation.
      </Callout>
      <div role="status">{notice && <InlineAlert variant="success" message={notice} />}</div>
      <IntegratorList
        integrators={INTEGRATORS}
        hideTitle
        showPassedOn
        onInvite={() => setNotice('Invitation link copied. The integrator applies under you.')}
      />
    </>
  );
}
