import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApplicationForm } from './ApplicationForm';
import { ApplicationTracker } from './ApplicationTracker';
import { questionsFor, validateApplication } from './validateApplication';
import type { ApplicationQuestion } from '../types';

const questions: ApplicationQuestion[] = [
  { id: 'company', type: 'text', label: 'Company name', required: true, maxLength: 20 },
  { id: 'region', type: 'select', label: 'Region', required: true, options: [{ value: 'eu', label: 'Europe' }] },
  { id: 'integrators', type: 'textarea', label: 'Integrators you serve', appliesTo: ['distributor'], required: true },
  { id: 'terms', type: 'checkbox', label: 'I accept the programme terms', required: true },
];

describe('validateApplication', () => {
  it('asks only the questions of the applying-as choice', () => {
    expect(questionsFor(questions, 'integrator').map((q) => q.id)).toEqual(['company', 'region', 'terms']);
    expect(questionsFor(questions, 'distributor').map((q) => q.id)).toContain('integrators');
  });

  it('reports required, consent, length, option and applying-as problems', () => {
    expect(validateApplication(questions, {}, undefined)).toEqual({
      applyingAs: 'Choose how you apply.',
      company: 'Company name is required.',
      region: 'Region is required.',
      terms: 'Please confirm: I accept the programme terms',
    });
    expect(validateApplication(questions, { company: 'x'.repeat(21), region: 'mars', terms: true }, 'integrator')).toEqual({
      company: 'Use at most 20 characters.',
      region: 'Choose one of the options.',
    });
    expect(validateApplication(questions, { company: 'Acme', region: 'eu', terms: true }, 'integrator')).toEqual({});
  });
});

describe('ApplicationForm', () => {
  it('shows the errors and does not submit an invalid form, then submits a valid one', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ApplicationForm questions={questions} onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: 'Send application' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Please check 4 field(s) below.')).toHaveFocus();
    expect(screen.getByText('Company name is required.')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Integrator/ }));
    await user.type(screen.getByRole('textbox', { name: /Company name/ }), 'Acme');
    await user.selectOptions(screen.getByRole('combobox', { name: /Region/ }), 'eu');
    await user.click(screen.getByRole('checkbox', { name: /programme terms/ }));
    await user.click(screen.getByRole('button', { name: 'Send application' }));
    expect(onSubmit).toHaveBeenCalledWith({
      applyingAs: 'integrator',
      answers: { company: 'Acme', region: 'eu', terms: true },
      files: {},
    });
  });

  it('saves a draft without validation', async () => {
    const user = userEvent.setup();
    const onSaveDraft = vi.fn();
    render(<ApplicationForm questions={questions} onSaveDraft={onSaveDraft} />);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(onSaveDraft).toHaveBeenCalledWith({ applyingAs: undefined, answers: {}, files: {} });
  });
});

describe('ApplicationTracker', () => {
  it('announces the status and sends an answer to the team’s question', async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(
      <ApplicationTracker
        application={{
          id: 'a1',
          status: 'information_requested',
          applyingAs: 'integrator',
          submittedAt: '2026-11-02',
          reviewStartedAt: '2026-11-04',
          infoRequest: { question: 'Which sectors do you serve?' },
        }}
        onAnswer={onAnswer}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('The team has a question for you.');
    expect(screen.getByText('Which sectors do you serve?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(onAnswer).not.toHaveBeenCalled();
    expect(screen.getByText('Write an answer first.')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: /Your answer/ }), 'Energy and retail');
    await user.click(screen.getByRole('button', { name: 'Send answer' }));
    expect(onAnswer).toHaveBeenCalledWith('Energy and retail');
  });

  it('shows the accepted level and the decline reason with the apply-again date', () => {
    const { rerender } = render(
      <ApplicationTracker
        application={{ id: 'a1', status: 'accepted', applyingAs: 'integrator', decidedAt: '2026-11-20', acceptedLevel: { name: 'Registered integrator', discount: 30 } }}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Accepted as Registered integrator, 30 % on Nov 20, 2026.');

    const onApplyAgain = vi.fn();
    rerender(
      <ApplicationTracker
        application={{ id: 'a1', status: 'declined', applyingAs: 'integrator', declineReason: 'No trained person yet.', reapplyAfter: '2027-05-01' }}
        now="2026-12-06"
        onApplyAgain={onApplyAgain}
      />,
    );
    expect(screen.getByText('No trained person yet.')).toBeInTheDocument();
    expect(screen.getByText('You may apply again after May 1, 2027.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply again' })).toBeDisabled();
  });
});
