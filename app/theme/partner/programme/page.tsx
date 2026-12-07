'use client';
import { useState } from 'react';
import { Button } from '@/modules/ui/Button';
import { Drawer } from '@/modules/ui/Drawer';
import { ApplicationTracker } from '@/modules/domains/partner/application/ApplicationTracker';
import { ApplicationForm } from '@/modules/domains/partner/application/ApplicationForm';
import { MembershipHistory } from '@/modules/domains/partner/membership/MembershipHistory';
import { PartnerLevels } from '@/modules/domains/partner/levels/PartnerLevels';
import type { PartnerApplication } from '@/modules/domains/partner/types';
import { APPLICATION, DEMO_NOW, HISTORY, LEVELS, MEMBERSHIP, QUESTIONS } from '../partner.data';

export default function PartnerProgrammePage() {
  const [application, setApplication] = useState<PartnerApplication>(APPLICATION);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  return (
    <>
      <div>
        <h2 className="text-lg font-semibold text-text-primary">Partner programme</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Three levels with a discount off the yearly list price. Your company applies once; the team reviews it.
        </p>
      </div>

      <ApplicationTracker
        application={application}
        locale="en-US"
        now={DEMO_NOW}
        onAnswer={async () => {
          await new Promise((r) => setTimeout(r, 700));
          setApplication((a) => ({ ...a, status: 'under_review', infoRequest: undefined }));
        }}
        onShowHistory={() => setHistoryOpen(true)}
        footer={
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button variant="outline" size="sm" onClick={() => setFormOpen((v) => !v)} aria-expanded={formOpen}>
              {formOpen ? 'Hide the application' : 'Show the application'}
            </Button>
          </div>
        }
      />

      {formOpen && (
        <section aria-labelledby="partner-form-title" className="rounded-xl border border-border bg-surface-raised p-5 space-y-4">
          <h3 id="partner-form-title" className="text-base font-semibold text-text-primary">Application</h3>
          <ApplicationForm
            questions={QUESTIONS}
            initialApplyingAs={application.applyingAs}
            initialAnswers={application.answers}
            submitting={submitting}
            onSaveDraft={() => undefined}
            onSubmit={async () => {
              setSubmitting(true);
              await new Promise((r) => setTimeout(r, 700));
              setSubmitting(false);
              setFormOpen(false);
              setApplication((a) => ({ ...a, status: 'submitted', infoRequest: undefined, submittedAt: DEMO_NOW }));
            }}
          />
        </section>
      )}

      <section aria-labelledby="partner-levels-title" className="space-y-3">
        <h3 id="partner-levels-title" className="text-base font-semibold text-text-primary">The levels</h3>
        <PartnerLevels levels={LEVELS} current={MEMBERSHIP.level.key} accepted={MEMBERSHIP.acceptedLevel?.key} />
      </section>

      <Drawer open={historyOpen} onClose={() => setHistoryOpen(false)} title="Membership history" side="right">
        <MembershipHistory entries={HISTORY} locale="en-US" timeZone="UTC" />
      </Drawer>
    </>
  );
}
