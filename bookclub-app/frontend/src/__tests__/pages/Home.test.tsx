import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Home from '../../pages/Home';
import { NotificationProvider } from '../../contexts/NotificationContext';
import { BrandProvider } from '../../contexts/BrandContext';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: any) => <a href={to}>{children}</a>,
}), { virtual: true });

jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    user: { userId: 'u-1', name: 'Test User' },
    canAccessClubs: true,
  }),
}));

jest.mock('../../services/api', () => ({
  apiService: {
    getUserClubs: jest.fn(),
    resolveClubSlug: jest.fn(),
    listEvents: jest.fn(),
    listBooksPublic: jest.fn(),
  },
}));

const { apiService } = require('../../services/api');

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <NotificationProvider>
    <BrandProvider>
      {children}
    </BrandProvider>
  </NotificationProvider>
);

describe('Home Page', () => {
  const futureIso1 = new Date(Date.now() + 2 * 86400000).toISOString();
  const futureIso2 = new Date(Date.now() + 4 * 86400000).toISOString();

  beforeEach(() => {
    jest.clearAllMocks();
    (apiService.getUserClubs as jest.Mock).mockResolvedValue({
      items: [
        {
          clubId: 'club-1',
          name: 'Willow Park Neighbourhood',
          slug: 'willow-park',
          userStatus: 'active',
        },
      ],
    });
    (apiService.resolveClubSlug as jest.Mock).mockResolvedValue({
      clubId: 'club-wyndham',
      name: 'Wyndham',
      slug: 'wyndham',
    });
    (apiService.listEvents as jest.Mock).mockResolvedValue([
      {
        eventId: 'evt-1',
        clubId: 'club-1',
        title: 'Wyndham Lego Club',
        description: 'Build cool creations together.',
        location: 'Werribee Library',
        dateTime: futureIso1,
        ageGroups: ['kids'],
        rsvps: { 'u-1': { name: 'Test User', status: 'going', updatedAt: futureIso1 } },
        creatorName: 'Sarah',
      },
      {
        eventId: 'evt-2',
        clubId: 'club-1',
        title: 'Point Cook Park Walk',
        description: 'Morning nature trail walk for families.',
        location: 'Point Cook Coastal Park',
        dateTime: futureIso2,
        ageGroups: ['all-ages'],
        rsvps: {},
      },
    ]);
    (apiService.listBooksPublic as jest.Mock).mockResolvedValue({
      items: [
        {
          bookId: 'b-1',
          title: 'The Hobbit',
          category: 'book',
          coverImage: 'https://example.com/hobbit.jpg',
        },
      ],
    });
  });

  it('renders the neighbourhood banner and hero with Activities highlighted', async () => {
    render(
      <TestWrapper>
        <Home />
      </TestWrapper>
    );

    // Verify Active Neighbourhood
    expect((await screen.findAllByText('Willow Park Neighbourhood')).length).toBeGreaterThanOrEqual(1);

    // Verify Hero title and primary CTA
    expect(screen.getByText(/Your neighbourhood\./i)).toBeInTheDocument();
    expect(screen.getByText(/More to share\./i)).toBeInTheDocument();
    expect(screen.getByText('Explore activities')).toBeInTheDocument();
    expect(screen.getByText('Browse library')).toBeInTheDocument();

    // Verify Quick Action Grid cards
    expect(screen.getByText('Make an activity plan')).toBeInTheDocument();
    expect(screen.getAllByText('Borrow around the corner').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Find something familiar')).toBeInTheDocument();
  });

  it('fetches and renders real upcoming activities from the active neighbourhood', async () => {
    render(
      <TestWrapper>
        <Home />
      </TestWrapper>
    );

    expect(await screen.findByText('Happening in your neighbourhood')).toBeInTheDocument();
    expect(screen.getByText('All activities →')).toBeInTheDocument();

    expect((await screen.findAllByText('Wyndham Lego Club')).length).toBeGreaterThanOrEqual(1);
    expect((await screen.findAllByText('Point Cook Park Walk')).length).toBeGreaterThanOrEqual(1);
    expect(apiService.listEvents).toHaveBeenCalledWith('club-1');
  });

  it('opens activity modal and navigates directly to the selected activity', async () => {
    render(
      <TestWrapper>
        <Home />
      </TestWrapper>
    );

    const matches = await screen.findAllByText('Wyndham Lego Club');
    fireEvent.click(matches[0]);

    const viewBtn = await screen.findByText('View activity details →');
    fireEvent.click(viewBtn);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/neighbourhoods/willow-park/activities/evt-1');
    });
  });

  it('includes same-day events even if their start time was earlier today', async () => {
    const earlierToday = new Date();
    earlierToday.setHours(0, 5, 0, 0);
    (apiService.listEvents as jest.Mock).mockResolvedValue([
      {
        eventId: 'evt-today',
        clubId: 'club-1',
        title: 'Morning Playgroup',
        description: 'Earlier today',
        location: 'Local Hall',
        dateTime: earlierToday.toISOString(),
        ageGroups: ['toddlers'],
        rsvps: {},
      },
      {
        eventId: 'evt-future',
        clubId: 'club-1',
        title: 'Future Walk',
        description: 'Next week',
        location: 'Park',
        dateTime: futureIso1,
        ageGroups: ['all-ages'],
        rsvps: {},
      },
    ]);

    render(
      <TestWrapper>
        <Home />
      </TestWrapper>
    );

    expect((await screen.findAllByText('Morning Playgroup')).length).toBeGreaterThanOrEqual(1);
    expect((await screen.findAllByText('Future Walk')).length).toBeGreaterThanOrEqual(1);
  });
});
