import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/Button';
import { SignOutButton } from '@/components/auth/SignOutButton';

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => navigation,
}));

beforeEach(() => {
  navigation.push.mockReset();
  navigation.refresh.mockReset();
});

describe('Button', () => {
  it('renders a link when href is provided', () => {
    render(<Button href="/book">Book now</Button>);
    const link = screen.getByRole('link', { name: 'Book now' });
    expect(link).toHaveAttribute('href', '/book');
  });

  it('renders a disabled button when requested', () => {
    render(
      <Button disabled onClick={() => undefined}>
        Save
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});

describe('SignOutButton', () => {
  it('calls the logout endpoint and returns to sign in', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    render(<SignOutButton />);
    await userEvent.click(screen.getByRole('button', { name: /sign out/i }));

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(navigation.push).toHaveBeenCalledWith('/auth/login');
    expect(navigation.refresh).toHaveBeenCalled();

    fetchMock.mockRestore();
  });
});
