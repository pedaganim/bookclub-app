jest.mock('../../../src/models/user');

const User = require('../../../src/models/user');
const { getAuthenticatedUserId } = require('../../../src/lib/get-user-id');

describe('getAuthenticatedUserId', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses authorizer claims when present', async () => {
    const id = await getAuthenticatedUserId({ requestContext: { authorizer: { claims: { sub: 'sub-1' } } } });
    expect(id).toBe('sub-1');
    expect(User.getCurrentUser).not.toHaveBeenCalled();
  });

  it('returns null when no token is sent', async () => {
    expect(await getAuthenticatedUserId({ headers: {} })).toBeNull();
  });

  it('falls back to X-Access-Token when the Bearer (ID) token is rejected', async () => {
    User.getCurrentUser.mockImplementation(async (t) => {
      if (t === 'access-tok') return { userId: 'user-9' };
      throw new Error('Invalid or expired token');
    });
    const id = await getAuthenticatedUserId({
      headers: { Authorization: 'Bearer id-tok', 'X-Access-Token': 'access-tok' },
    });
    expect(id).toBe('user-9');
    expect(User.getCurrentUser).toHaveBeenCalledWith('id-tok');
    expect(User.getCurrentUser).toHaveBeenCalledWith('access-tok');
  });

  it('returns null when every token is rejected', async () => {
    User.getCurrentUser.mockRejectedValue(new Error('bad'));
    expect(await getAuthenticatedUserId({ headers: { authorization: 'Bearer x', 'x-access-token': 'y' } })).toBeNull();
  });
});
