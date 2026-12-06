'use client';
import { useState } from 'react';
import { InlineAlert } from '@/modules/app/InlineAlert';
import { TeamList } from '@/modules/domains/partner/team/TeamList';
import { PEOPLE } from '../partner.data';

export default function PartnerTeamPage() {
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <>
      <h2 className="text-lg font-semibold text-text-primary">Team</h2>
      <div role="status">{notice && <InlineAlert variant="success" message={notice} />}</div>
      <TeamList
        people={PEOPLE}
        locale="en-US"
        hideTitle
        currentPersonId="p1"
        onRequestAdd={() => setNotice('Your request to add a person was sent to an administrator.')}
        onRequestRemove={(p) => setNotice(`Your request to remove ${p.name} was sent to an administrator.`)}
      />
    </>
  );
}
