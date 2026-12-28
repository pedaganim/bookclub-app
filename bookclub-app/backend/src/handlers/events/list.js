const response = require('../../lib/response');
const Event = require('../../models/event');
const BookClub = require('../../models/bookclub');
const { withOptionalAuth } = require('../../lib/middleware');

const handler = async (event) => {
  const { clubId } = event.pathParameters || {};
  const userId = event.userId;

  if (!clubId) {
    return response.validationError({ message: 'Club ID is required' });
  }

  // userId is null for logged-out visitors
  const isMember = userId ? await BookClub.isClubMember(clubId, userId) : false;
  const club = await BookClub.getById(clubId);
  if (!club) {
    return response.notFound('Club not found');
  }

  const isCreator = !!userId && club.createdBy === userId;
  const canSeeAll = isMember || isCreator;
  // Activities in public neighbourhoods are viewable by anyone, even logged out.
  if (!canSeeAll && club.isPrivate) {
    return userId
      ? response.forbidden('You must be a member of the club to view events')
      : response.unauthorized('Sign in to view this neighbourhood');
  }

  // Extract actual organiser and booking URL for external events (supports both
  // first-class fields and legacy seeded descriptions like "Run by X, not TownWink. ... https://...").
  const enrichExternalMeta = (e) => {
    const desc = String(e.description || '');
    const runByMatch = desc.match(/Run by\s+([^.\n]+?),\s*not\s+TownWink/i);
    const urlMatch = desc.match(/https?:\/\/[^\s)>"']+/i);
    const organizerName = String(e.organizerName || (runByMatch ? runByMatch[1] : '') || '').trim();
    const externalUrl = String(e.externalUrl || (runByMatch && urlMatch ? urlMatch[0].replace(/[.,;:]+$/, '') : '') || '').trim();
    const isExternal = Boolean(e.isExternal || organizerName || externalUrl);
    if (!isExternal) return e;
    return { ...e, organizerName, externalUrl, isExternal: true };
  };

  // Non-members and visitors see the activity itself, but not who is attending,
  // volunteering, commenting or co-organising, and only the host's first name.
  // For external events, never expose the importing user's name as the organiser.
  const forViewer = (raw) => {
    const e = enrichExternalMeta(raw);
    if (canSeeAll) return e;
    return {
      ...e,
      creatorName: e.isExternal ? '' : String(e.creatorName || '').trim().split(/\s+/)[0],
      organizers: {},
      rsvps: {},
      volunteers: {},
      discussions: [],
    };
  };

  const qs = event.queryStringParameters || {};
  const limitRaw = qs.limit;
  const limit = limitRaw != null ? Math.min(Math.max(parseInt(limitRaw, 10) || 0, 1), 200) : null;
  const nextToken = qs.nextToken || undefined;

  if (limit != null) {
    const page = await Event.listByClub(clubId, { limit, nextToken });
    return response.success({ ...page, items: (page.items || []).map(forViewer) });
  }

  const events = await Event.listByClub(clubId);
  return response.success(events.map(forViewer));
};

module.exports.handler = withOptionalAuth(handler);
