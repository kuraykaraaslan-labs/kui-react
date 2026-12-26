import type { Metadata } from 'next';
import { THEME_TITLES } from '@/libs/config/showcase.config';
import { PartnerMembershipCard } from '@/modules/domains/partner/membership/PartnerMembershipCard';
import { LevelProgress } from '@/modules/domains/partner/levels/LevelProgress';
import { PartnerSteps } from '@/modules/domains/partner/steps/PartnerSteps';
import { PartnerDashboard } from './PartnerDashboard';
import { DEMO_NOW, MEMBERSHIP, PROGRESS, STEPS } from './partner.data';

export const metadata: Metadata = {
  title: { absolute: THEME_TITLES['partner'] },
};

export default function PartnerOverviewPage() {
  return (
    <>
      <h2 className="text-lg font-semibold text-text-primary">Overview</h2>
      <PartnerDashboard />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PartnerMembershipCard membership={MEMBERSHIP} locale="en-US" now={DEMO_NOW} />
        <LevelProgress progress={PROGRESS} locale="en-US" />
      </div>
      <section aria-labelledby="partner-steps-title" className="rounded-xl border border-border bg-surface-raised p-5 space-y-4">
        <h3 id="partner-steps-title" className="text-base font-semibold text-text-primary">Your path in the programme</h3>
        <PartnerSteps steps={STEPS} orientation="vertical" />
      </section>
    </>
  );
}
