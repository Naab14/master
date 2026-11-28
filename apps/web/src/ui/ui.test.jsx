import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Segmented,
  TextField,
  Toggle,
  Checkbox,
  ToastProvider,
  useToast,
  StatusBadge,
  LeaveBadge,
  Avatar,
  Chip,
  ProgressBar,
  Sheet,
  ConfirmDialog,
  contrastInk,
} from './index.js';
import { I18nProvider } from '../i18n';

function ViewPicker() {
  const [view, setView] = useState('table');
  return (
    <Segmented
      label="View"
      value={view}
      onChange={setView}
      options={[{ value: 'table', label: 'Table' }, { value: 'kanban', label: 'Kanban' }, { value: 'calendar', label: 'Calendar' }]}
    />
  );
}

describe('Segmented', () => {
  it('is one tab stop and moves with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<ViewPicker />);
    await user.tab();
    expect(screen.getByRole('radio', { name: 'Table' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Kanban' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Kanban' })).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{Home}');
    expect(screen.getByRole('radio', { name: 'Table' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByRole('radio').filter(r => r.tabIndex === 0)).toHaveLength(1);
  });
});

describe('TextField', () => {
  it('ties the label, hint and error to the input', () => {
    render(<TextField label="Operators needed" hint="Per shift" error="Must be at least 1" />);
    const input = screen.getByLabelText('Operators needed');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Per shift Must be at least 1');
  });
});

describe('Toggle and Checkbox', () => {
  it('flips the switch from its label and from the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Toggle label="Remind me" checked={false} onChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Remind me' });
    await user.click(screen.getByText('Remind me'));
    expect(onChange).toHaveBeenLastCalledWith(true);
    sw.focus();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('names the checkbox by its label', () => {
    render(<Checkbox label="Done" defaultChecked />);
    expect(screen.getByRole('checkbox', { name: 'Done' })).toBeChecked();
  });
});

function DeleteButton({ onUndo }) {
  const toast = useToast();
  return <button onClick={() => toast('Task deleted', { action: { label: 'Undo', onClick: onUndo } })}>Delete</button>;
}

describe('Toast', () => {
  it('announces the message and runs the undo action', async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    render(<ToastProvider><DeleteButton onUndo={onUndo} /></ToastProvider>);
    await user.click(screen.getByText('Delete'));
    expect(screen.getByRole('status')).toHaveTextContent('Task deleted');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledOnce();
    // It slides out first (160 ms), then is gone.
    await waitFor(() => expect(screen.queryByText('Task deleted')).toBeNull());
  });

  it('closes by itself after five seconds', () => {
    vi.useFakeTimers();
    try {
      render(<ToastProvider><DeleteButton onUndo={() => {}} /></ToastProvider>);
      act(() => { screen.getByText('Delete').click(); });
      expect(screen.getByText('Task deleted')).toBeInTheDocument();
      act(() => { vi.advanceTimersByTime(5000); });
      act(() => { vi.advanceTimersByTime(200); }); // the slide-out
      expect(screen.queryByText('Task deleted')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('StatusBadge, LeaveBadge, Avatar, Chip, ProgressBar', () => {
  it('pairs icons with labels on StatusBadge and LeaveBadge', () => {
    const { container } = render(
      <div>
        <StatusBadge tone="ok">Covered</StatusBadge>
        <LeaveBadge status="pending">Pending leave</LeaveBadge>
      </div>,
    );
    expect(screen.getByText('Covered')).toBeInTheDocument();
    expect(screen.getByText('Pending leave')).toBeInTheDocument();
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);
  });

  it('computes WCAG-safe ink for bright and dark fills', () => {
    expect(contrastInk('#FACC15')).toBe('#141311');
    expect(contrastInk('#1D4ED8')).toBe('#FFFFFF');
    const { container } = render(<Avatar name="Astrid Lind" color="#FACC15" />);
    expect(container.querySelector('.ui-avatar')).toHaveStyle({ color: 'rgb(20, 19, 17)' });
  });

  it('toggles Chip pressed state and renders ProgressBar value', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <div>
        <Chip active onClick={onClick}>Day shift</Chip>
        <ProgressBar value={3} max={4} label="Coverage" showValue />
      </div>,
    );
    const chip = screen.getByRole('button', { name: 'Day shift' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await user.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
    const bar = screen.getByRole('progressbar', { name: 'Coverage' });
    expect(bar).toHaveAttribute('aria-valuenow', '75');
    expect(screen.getByText('75%')).toBeInTheDocument();
  });
});

describe('ConfirmDialog and Sheet', () => {
  it('focuses Cancel by default when danger is true', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <I18nProvider>
        <ConfirmDialog
          title="Remove operator"
          body="This removes the profile."
          confirmLabel="Remove"
          danger
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('renders Sheet dialog and closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <I18nProvider>
        <Sheet title="Day details" subtitle="Line 1" onClose={onClose}>
          <p>Possible coverage details</p>
        </Sheet>
      </I18nProvider>,
    );
    expect(screen.getByRole('dialog', { name: 'Day details' })).toBeInTheDocument();
    expect(screen.getByText('Possible coverage details')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
