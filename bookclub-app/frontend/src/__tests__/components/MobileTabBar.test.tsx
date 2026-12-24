import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import MobileTabBar from '../../components/MobileTabBar';
import { FEATURED_ACTIVITIES_PATH } from '../../config/neighbourhoods';

let mockPathname = '/';
const mockUseAuth = jest.fn();
const mockOpenModal = jest.fn();

jest.mock('react-router-dom', () => ({
  Link: ({ children, to, className, onClick }: any) => (
    <a href={to} className={className} onClick={onClick}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: mockPathname }),
}), { virtual: true });

jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../../contexts/UploadModalContext', () => ({
  useUploadModal: () => ({ openModal: mockOpenModal }),
}));

jest.mock('../../services/api', () => ({
  apiService: {
    dmListConversations: jest.fn().mockResolvedValue({ items: [] }),
  },
}));

describe('MobileTabBar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPathname = '/';
  });

  it('renders a balanced 4-column bar for logged-out visitors and links Activities to Wyndham', () => {
    mockPathname = FEATURED_ACTIVITIES_PATH;
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      user: null,
      canAccessClubs: false,
    });

    render(<MobileTabBar />);

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(4);
    const activitiesLink = screen.getByRole('link', { name: 'Activities' });
    expect(activitiesLink).toHaveAttribute('href', FEATURED_ACTIVITIES_PATH);
    expect(activitiesLink).toHaveClass('text-indigo-700');
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Library' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lost & Found' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create' })).not.toBeInTheDocument();
  });

  it('renders a 5-column bar for signed-in users and opens the Create quick-sheet', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { userId: 'u-1', name: 'Maddy' },
      canAccessClubs: true,
    });

    render(<MobileTabBar />);

    expect(screen.getAllByRole('link')).toHaveLength(4);
    const createBtn = screen.getByRole('button', { name: 'Create' });
    fireEvent.click(createBtn);

    expect(screen.getByText('Host an Activity')).toBeInTheDocument();
    expect(screen.getByText('Share an Item')).toBeInTheDocument();
    expect(screen.getByText('Lost & Found')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Share an Item'));
    expect(mockOpenModal).toHaveBeenCalledTimes(1);
  });
});
