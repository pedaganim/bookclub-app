import { getEventMeta } from '../../utils/eventMeta';

describe('getEventMeta', () => {
  it('extracts actual organiser and booking URL from legacy seeded Wyndham descriptions without using creatorName', () => {
    const meta = getEventMeta({
      creatorName: 'Madhukar',
      description:
        'FREE. Build a LEGO Mixels character to take home.\n\nRun by Wyndham City Libraries, not TownWink. Please check the organiser\'s page for the latest details and bookings before you go: https://www.eventbrite.com.au/e/lego-mixels-tickets-123',
    });

    expect(meta.isExternal).toBe(true);
    expect(meta.organizerName).toBe('Wyndham City Libraries');
    expect(meta.bookingUrl).toBe('https://www.eventbrite.com.au/e/lego-mixels-tickets-123');
    expect(meta.bookingButtonLabel).toBe('Book on Eventbrite');
    expect(meta.isFree).toBe(true);
  });

  it('prefers explicit organizerName and externalUrl fields over creatorName', () => {
    const meta = getEventMeta({
      creatorName: 'Madhukar',
      organizerName: 'Active Wyndham',
      externalUrl: 'https://events.humanitix.com/mini-movers',
      isExternal: true,
      description: 'Free play session.',
    });

    expect(meta.isExternal).toBe(true);
    expect(meta.organizerName).toBe('Active Wyndham');
    expect(meta.bookingUrl).toBe('https://events.humanitix.com/mini-movers');
    expect(meta.bookingButtonLabel).toBe('Book on Humanitix');
  });

  it('uses creatorName for regular TownWink member-hosted events', () => {
    const meta = getEventMeta({
      creatorName: 'Alice',
      description: 'Bring snacks and discuss chapters 1-5.',
    });

    expect(meta.isExternal).toBe(false);
    expect(meta.organizerName).toBe('Alice');
    expect(meta.bookingUrl).toBe('');
  });
});
