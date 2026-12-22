const User = require('../models/user');

/**
 * Resolves the authenticated userId from a Lambda event.
 * 1. Tries Cognito authorizer claims (production / API Gateway Cognito authorizer).
 * 2. Falls back to Bearer token in Authorization header (local offline dev, tests).
 *
 * Returns null if no valid identity can be determined.
 */
async function getAuthenticatedUserId(event) {
  const userId =
    event?.requestContext?.authorizer?.claims?.sub ||
    event?.requestContext?.authorizer?.claims?.['cognito:username'];
  if (userId) return userId;

  const authHeader =
    (event.headers && (event.headers.Authorization || event.headers.authorization)) || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length)
    : authHeader || null;
  // The web app sends the Cognito ID token as the Bearer token and the access
  // token in X-Access-Token. Cognito's getUser only accepts access tokens, so on
  // routes without an API Gateway authorizer try both.
  const accessToken =
    (event.headers && (event.headers['X-Access-Token'] || event.headers['x-access-token'])) || null;
  const candidates = [...new Set([token, accessToken].filter(Boolean))];

  for (const candidate of candidates) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const currentUser = await User.getCurrentUser(candidate);
      if (currentUser?.userId) return currentUser.userId;
    } catch {
      // try the next candidate
    }
  }
  return null;
}

module.exports = { getAuthenticatedUserId };
