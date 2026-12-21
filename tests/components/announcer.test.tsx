import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AnnouncerProvider, useAnnouncer } from '@/components/ui/Announcer';

function TestControls({ messages }: { messages: string[] }) {
  const { announce } = useAnnouncer();
  return (
    <div>
      {messages.map((message, index) => (
        <button key={index} type="button" onClick={() => announce(message)}>
          Announce {index}
        </button>
      ))}
    </div>
  );
}

function getLiveRegion(container: HTMLElement): HTMLElement {
  const region = container.querySelector('[role="status"]');
  if (!region) throw new Error('Live region not mounted');
  return region as HTMLElement;
}

describe('AnnouncerProvider and useAnnouncer', () => {
  it('mounts an always-present visually hidden polite live region around its children', () => {
    const { container } = render(
      <AnnouncerProvider>
        <p>Storefront content</p>
      </AnnouncerProvider>,
    );

    expect(screen.getByText('Storefront content')).toBeInTheDocument();
    const region = getLiveRegion(container);
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveAttribute('aria-atomic', 'true');
    expect(region).toHaveAttribute('role', 'status');
    expect(region.className).toContain('sr-only');
    expect(region.textContent).toBe('');
  });

  it('announces messages and re-announces repeated identical messages with a changed value', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AnnouncerProvider>
        <TestControls
          messages={[
            'Added to cart.',
            'Added to cart.',
            'Added to cart.',
            'Only 2 of this item are available.',
          ]}
        />
      </AnnouncerProvider>,
    );
    const region = getLiveRegion(container);

    await user.click(screen.getByRole('button', { name: 'Announce 0' }));
    expect(region.textContent).toBe('Added to cart.');

    await user.click(screen.getByRole('button', { name: 'Announce 1' }));
    const second = region.textContent ?? '';
    expect(second).not.toBe('Added to cart.');
    expect(second.replaceAll('\u200B', '')).toBe('Added to cart.');

    await user.click(screen.getByRole('button', { name: 'Announce 2' }));
    const third = region.textContent ?? '';
    expect(third).not.toBe(second);
    expect(third.replaceAll('\u200B', '')).toBe('Added to cart.');

    await user.click(screen.getByRole('button', { name: 'Announce 3' }));
    expect(region.textContent).toBe('Only 2 of this item are available.');
  });

  it('clears the region when an empty message is announced', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AnnouncerProvider>
        <TestControls messages={['Quantity updated.', '']} />
      </AnnouncerProvider>,
    );
    const region = getLiveRegion(container);
    await user.click(screen.getByRole('button', { name: 'Announce 0' }));
    expect(region.textContent).toBe('Quantity updated.');
    await user.click(screen.getByRole('button', { name: 'Announce 1' }));
    expect(region.textContent).toBe('');
  });

  it('unmounts cleanly and throws a clear error when used outside the provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<TestControls messages={['x']} />)).toThrow(/AnnouncerProvider/i);
    consoleError.mockRestore();

    const { container, unmount } = render(
      <AnnouncerProvider>
        <span>Child</span>
      </AnnouncerProvider>,
    );
    expect(getLiveRegion(container)).toBeInTheDocument();
    act(() => {
      unmount();
    });
    expect(container.querySelector('[role="status"]')).toBeNull();
  });
});
