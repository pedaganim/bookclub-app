jest.mock('../../../../src/lib/middleware', () => ({
  withOptionalAuth: (handler) => handler,
}));

jest.mock('../../../../src/models/event');
jest.mock('../../../../src/models/bookclub');

const { handler } = require('../../../../src/handlers/events/list');
const Event = require('../../../../src/models/event');
const BookClub = require('../../../../src/models/bookclub');

describe('events.list handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 400 when clubId is missing', async () => {
    const event = {
      pathParameters: {},
      userId: 'user-1',
      currentUser: { userId: 'user-1', name: 'Alice' },
    };

    const res = await handler(event);
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: {
          message: 'Club ID is required',
        },
      },
    });
  });

  it('returns 404 when club is not found', async () => {
    const event = {
      pathParameters: { clubId: 'club-x' },
      userId: 'user-1',
      currentUser: { userId: 'user-1', name: 'Alice' },
    };

    BookClub.isClubMember.mockResolvedValue(false);
    BookClub.getById.mockResolvedValue(null);

    const res = await handler(event);
    expect(res.statusCode).toBe(404);
    expect(JSON.parse(res.body).error.message).toBe('Club not found');
  });

  it('returns 403 when user is not a member of a private club', async () => {
    const event = {
      pathParameters: { clubId: 'club-1' },
      userId: 'user-2',
      currentUser: { userId: 'user-2', name: 'Bob' },
    };

    BookClub.isClubMember.mockResolvedValue(false);
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1', isPrivate: true });

    const res = await handler(event);
    expect(res.statusCode).toBe(403);
    expect(JSON.parse(res.body).error.message).toBe('You must be a member of the club to view events');
  });

  it('lets a non-member view activities of a public club without attendee details', async () => {
    const event = {
      pathParameters: { clubId: 'club-1' },
      userId: 'user-2',
      currentUser: { userId: 'user-2', name: 'Bob' },
    };

    BookClub.isClubMember.mockResolvedValue(false);
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1', isPrivate: false });
    Event.listByClub.mockResolvedValue([
      {
        eventId: 'e1',
        title: 'Free Swim Day',
        rsvps: { u9: { name: 'Carol', status: 'going' } },
        volunteers: { u9: { name: 'Carol', task: 'Setup' } },
        discussions: [{ commentId: 'c1', name: 'Carol', content: 'Hi' }],
      },
    ]);

    const res = await handler(event);
    expect(res.statusCode).toBe(200);
    const [evt] = JSON.parse(res.body).data;
    expect(evt.title).toBe('Free Swim Day');
    expect(evt.rsvps).toEqual({});
    expect(evt.volunteers).toEqual({});
    expect(evt.discussions).toEqual([]);
  });

  it('strips attendee details for non-members in paginated mode too', async () => {
    const event = {
      pathParameters: { clubId: 'club-1' },
      queryStringParameters: { limit: '10' },
      userId: 'user-2',
      currentUser: { userId: 'user-2', name: 'Bob' },
    };

    BookClub.isClubMember.mockResolvedValue(false);
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1' });
    Event.listByClub.mockResolvedValue({
      items: [{ eventId: 'e1', rsvps: { u9: { name: 'Carol' } }, volunteers: {}, discussions: [] }],
      nextToken: 'n1',
    });

    const res = await handler(event);
    const body = JSON.parse(res.body).data;
    expect(body.nextToken).toBe('n1');
    expect(body.items[0].rsvps).toEqual({});
  });

  it('lets a logged-out visitor view activities of a public club, with personal details removed', async () => {
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1', isPrivate: false });
    Event.listByClub.mockResolvedValue([
      {
        eventId: 'e1',
        title: 'Australia Day',
        creatorName: 'Maddy Smith',
        organizers: { 'user-1': { name: 'Maddy Smith', nominatedAt: 'x' } },
        rsvps: { u9: { name: 'Carol', status: 'going' } },
        volunteers: {},
        discussions: [{ commentId: 'c1', name: 'Carol', content: 'Hi' }],
      },
    ]);

    const res = await handler({ pathParameters: { clubId: 'club-1' }, userId: null });
    expect(res.statusCode).toBe(200);
    const [evt] = JSON.parse(res.body).data;
    expect(evt.title).toBe('Australia Day');
    expect(evt.creatorName).toBe('Maddy');
    expect(evt.organizers).toEqual({});
    expect(evt.rsvps).toEqual({});
    expect(evt.discussions).toEqual([]);
    expect(BookClub.isClubMember).not.toHaveBeenCalled();
  });

  it('populates organizerName/externalUrl and hides importing creatorName for external public events', async () => {
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1', isPrivate: false });
    Event.listByClub.mockResolvedValue([
      {
        eventId: 'e-lego',
        title: 'LEGO Mixels – School Holiday Session',
        creatorName: 'Madhukar',
        description: 'FREE. Build LEGO.\n\nRun by Wyndham City Libraries, not TownWink. Details: https://www.eventbrite.com.au/e/lego-123',
        organizers: { 'user-1': { name: 'Madhukar', nominatedAt: 'x' } },
        rsvps: {},
        volunteers: {},
        discussions: [],
      },
    ]);

    const res = await handler({ pathParameters: { clubId: 'club-1' }, userId: null });
    expect(res.statusCode).toBe(200);
    const [evt] = JSON.parse(res.body).data;
    expect(evt.isExternal).toBe(true);
    expect(evt.organizerName).toBe('Wyndham City Libraries');
    expect(evt.externalUrl).toBe('https://www.eventbrite.com.au/e/lego-123');
    expect(evt.creatorName).toBe('');
  });

  it('returns 401 for a logged-out visitor on a private club', async () => {
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1', isPrivate: true });

    const res = await handler({ pathParameters: { clubId: 'club-1' }, userId: null });
    expect(res.statusCode).toBe(401);
    expect(Event.listByClub).not.toHaveBeenCalled();
  });

  it('returns 200 and list of events when user is a member', async () => {
    const event = {
      pathParameters: { clubId: 'club-1' },
      userId: 'user-2',
      currentUser: { userId: 'user-2', name: 'Bob' },
    };

    const mockEvents = [
      { eventId: 'e1', title: 'Event 1', dateTime: '2026-06-01T18:00:00Z' },
      { eventId: 'e2', title: 'Event 2', dateTime: '2026-06-15T18:00:00Z' },
    ];

    BookClub.isClubMember.mockResolvedValue(true);
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1' });
    Event.listByClub.mockResolvedValue(mockEvents);

    const res = await handler(event);
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data).toEqual(mockEvents);
    expect(Event.listByClub).toHaveBeenCalledWith('club-1');
  });

  it('passes limit and nextToken to the model and returns paginated shape', async () => {
    const event = {
      pathParameters: { clubId: 'club-1' },
      queryStringParameters: { limit: '50', nextToken: 'abc' },
      userId: 'user-1',
      currentUser: { userId: 'user-1', name: 'Alice' },
    };

    const page = { items: [{ eventId: 'e1' }], nextToken: 'def' };
    BookClub.isClubMember.mockResolvedValue(true);
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1' });
    Event.listByClub.mockResolvedValue(page);

    const res = await handler(event);
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data).toEqual(page);
    expect(Event.listByClub).toHaveBeenCalledWith('club-1', { limit: 50, nextToken: 'abc' });
  });

  it('clamps limit to a sane maximum (200)', async () => {
    const event = {
      pathParameters: { clubId: 'club-1' },
      queryStringParameters: { limit: '9999' },
      userId: 'user-1',
      currentUser: { userId: 'user-1', name: 'Alice' },
    };

    BookClub.isClubMember.mockResolvedValue(true);
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1' });
    Event.listByClub.mockResolvedValue({ items: [], nextToken: null });

    await handler(event);
    expect(Event.listByClub).toHaveBeenCalledWith('club-1', { limit: 200, nextToken: undefined });
  });

  it('returns 200 and list of events when user is not a member but is the creator', async () => {
    const event = {
      pathParameters: { clubId: 'club-1' },
      userId: 'user-1',
      currentUser: { userId: 'user-1', name: 'Alice' },
    };

    const mockEvents = [
      { eventId: 'e1', title: 'Event 1', dateTime: '2026-06-01T18:00:00Z' },
    ];

    BookClub.isClubMember.mockResolvedValue(false);
    BookClub.getById.mockResolvedValue({ clubId: 'club-1', createdBy: 'user-1' });
    Event.listByClub.mockResolvedValue(mockEvents);

    const res = await handler(event);
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data).toEqual(mockEvents);
  });
});
