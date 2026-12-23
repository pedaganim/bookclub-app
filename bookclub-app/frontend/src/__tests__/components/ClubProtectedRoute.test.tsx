import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ClubProtectedRoute from '../../components/ClubProtectedRoute';
import { FEATURED_ACTIVITIES_PATH } from '../../config/neighbourhoods';

const mockUseAuth = jest.fn();

jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../../components/ProtectedRoute', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('react-router-dom', () => ({
  Navigate: ({ to }: { to: string }) => <div data-testid="navigate-redirect">{to}</div>,
}), { virtual: true });

describe('ClubProtectedRoute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('waits while club membership is still loading instead of redirecting prematurely', () => {
    mockUseAuth.mockReturnValue({
      canAccessClubs: false,
      loading: false,
      clubMembershipLoading: true,
    });

    render(
      <ClubProtectedRoute>
        <div>Protected Neighbourhood Content</div>
      </ClubProtectedRoute>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByTestId('navigate-redirect')).not.toBeInTheDocument();
    expect(screen.queryByText('Protected Neighbourhood Content')).not.toBeInTheDocument();
  });

  it('redirects to featured activities when membership check finished and user has no access', () => {
    mockUseAuth.mockReturnValue({
      canAccessClubs: false,
      loading: false,
      clubMembershipLoading: false,
    });

    render(
      <ClubProtectedRoute>
        <div>Protected Neighbourhood Content</div>
      </ClubProtectedRoute>
    );

    expect(screen.getByTestId('navigate-redirect')).toHaveTextContent(FEATURED_ACTIVITIES_PATH);
  });

  it('renders children when user can access clubs', () => {
    mockUseAuth.mockReturnValue({
      canAccessClubs: true,
      loading: false,
      clubMembershipLoading: false,
    });

    render(
      <ClubProtectedRoute>
        <div>Protected Neighbourhood Content</div>
      </ClubProtectedRoute>
    );

    expect(screen.getByText('Protected Neighbourhood Content')).toBeInTheDocument();
  });
});
