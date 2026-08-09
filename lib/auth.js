// Very small in-memory brute-force guard: locks out an IP for LOCK_MS after
// MAX_ATTEMPTS consecutive failed logins. Good enough for a single-user
// internal tool; resets when the process restarts.
const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000; // 5 minutes

const attempts = new Map(); // ip -> { count, lockedUntil }

function getState(ip) {
  return attempts.get(ip) || { count: 0, lockedUntil: 0 };
}

function isLocked(ip) {
  const state = getState(ip);
  return state.lockedUntil > Date.now();
}

function registerFailure(ip) {
  const state = getState(ip);
  state.count += 1;
  if (state.count >= MAX_ATTEMPTS) {
    state.lockedUntil = Date.now() + LOCK_MS;
    state.count = 0;
  }
  attempts.set(ip, state);
}

function registerSuccess(ip) {
  attempts.delete(ip);
}

/** Express middleware: blocks any request without a valid session. */
function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) {
    return next();
  }
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  return res.redirect('/login');
}

module.exports = { requireAuth, isLocked, registerFailure, registerSuccess };
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  return res.redirect('/login');
}

module.exports = { requireAuth, isLocked, registerFailure, registerSuccess };
