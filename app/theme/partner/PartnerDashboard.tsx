'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PartnerCompanyHeader } from '@/modules/domains/partner/dashboard/PartnerCompanyHeader';
import { PartnerFigures } from '@/modules/domains/partner/dashboard/PartnerFigures';
import { PartnerProjectList } from '@/modules/domains/partner/dashboard/PartnerProjectList';
import { PartnerRenewalList } from '@/modules/domains/partner/dashboard/PartnerRenewalList';
import { COMPANY, FIGURES, PROJECTS, RENEWALS } from './partner.data';

/** The top of the partner overview; the picked logo stays in this browser tab (demo). */
export function PartnerDashboard() {
  const router = useRouter();
  const [logo, setLogo] = useState<string | null>(null);
  useEffect(() => () => { if (logo) URL.revokeObjectURL(logo); }, [logo]);
  return (
    <>
      <PartnerCompanyHeader company={{ ...COMPANY, logo }} onLogoSave={(file) => setLogo(URL.createObjectURL(file))} onLogoRemove={() => setLogo(null)} />
      <PartnerFigures figures={FIGURES} locale="en-US" />
      <PartnerProjectList projects={PROJECTS} locale="en-US" onRegister={() => router.push('/theme/partner/deals')} />
      <PartnerRenewalList renewals={RENEWALS} locale="en-US" />
    </>
  );
}
