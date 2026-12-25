// Sign in, sign up, session verification and sign out.
import { apiRequest } from "./api";
import { clearAuthSession, getStoredToken, getStoredUser, setAuthSession } from "./auth";

const VERIFY_TIMEOUT_MS = 30_000;

let pendingCheck = null;

/** True only when the server explicitly refused the session, not when it was unreachable. */
export function isSessionRejected(error) {
  return error?.status === 401 || error?.status === 403;
}

export function getCachedSessionUser() {
  return getStoredToken() ? getStoredUser() : null;
}

async function authenticate(path, credentials) {
  const data = await apiRequest(path, { method: "POST", body: credentials });
  setAuthSession(data.token, data.user);
  return data.user;
}

export function login({ email, password }) {
  return authenticate("/auth/login", { email, password });
}

export function signup({ name, email, password, confirmPassword }) {
  return authenticate("/auth/signup", { name, email, password, confirmPassword });
}

async function checkSession(token) {
  // The user may sign in or out while this request is in flight; never overwrite that.
  const isStale = () => getStoredToken() !== token;

  try {
    const { user } = await apiRequest("/auth/check", { timeoutMs: VERIFY_TIMEOUT_MS });
    if (!isStale()) setAuthSession(undefined, user);
    return user;
  } catch (error) {
    if (isSessionRejected(error) && !isStale()) clearAuthSession();
    throw error;
  }
}

/** Confirms the session with the server. Concurrent callers share one request. */
export function verifySession() {
  const token = getStoredToken();
  if (pendingCheck?.token !== token) {
    const promise = checkSession(token).finally(() => {
      if (pendingCheck?.promise === promise) pendingCheck = null;
    });
    pendingCheck = { token, promise };
  }
  return pendingCheck.promise;
}

/** Clears the local session immediately; the server is notified in the background. */
export function signOut() {
  apiRequest("/auth/logout").catch((error) => console.error("Logout error:", error));
  clearAuthSession();
}
