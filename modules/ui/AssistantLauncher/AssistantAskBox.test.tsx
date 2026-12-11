import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { AssistantAskBox } from './AssistantAskBox';

afterEach(cleanup);

describe('AssistantAskBox', () => {
  it('sends the trimmed text; the button waits for some text', () => {
    const onAsk = vi.fn();
    render(<AssistantAskBox onAsk={onAsk} messages={{ submit: 'Çözüm öner', label: 'İşinizi yazın' }} />);
    const send = screen.getByRole('button', { name: /Çözüm öner/ });
    expect(send).toBeDisabled();
    fireEvent.change(screen.getByLabelText('İşinizi yazın'), { target: { value: '  depo seviyesi  ' } });
    fireEvent.click(send);
    expect(onAsk).toHaveBeenCalledWith('depo seviyesi');
  });

  it('Enter sends, Shift+Enter does not', () => {
    const onAsk = vi.fn();
    render(<AssistantAskBox onAsk={onAsk} />);
    const box = screen.getByRole('textbox');
    fireEvent.change(box, { target: { value: 'pompa' } });
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true });
    expect(onAsk).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(onAsk).toHaveBeenCalledWith('pompa');
  });

  it('an example fills the box', () => {
    render(<AssistantAskBox onAsk={() => {}} examples={['Sayaçları okumak istiyoruz.']} messages={{ examples: 'Başkaları ne sordu' }} />);
    expect(screen.getByText('Başkaları ne sordu')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sayaçları okumak/ }));
    expect(screen.getByRole('textbox')).toHaveValue('Sayaçları okumak istiyoruz.');
  });

  it('with an answer column, the reply is drawn beside the box', () => {
    const { container } = render(<AssistantAskBox onAsk={() => {}} answer={<p>Önerilen çözüm</p>} />);
    expect(container.querySelector('[data-ask-answer]')).toHaveTextContent('Önerilen çözüm');
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });
});
