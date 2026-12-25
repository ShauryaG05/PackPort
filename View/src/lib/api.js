import { BACKEND_URL } from "./config";
import { getAuthHeaders } from "./auth";

// Generous enough to cover a sleeping free-tier server waking up, but never infinite.
const DEFAULT_TIMEOUT_MS = 60_000;

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status; // 0 means the server never answered
  }
}

/**
 * JSON request to the PackPort backend with auth headers and a hard timeout.
 * Resolves with the response body, or throws an ApiError with a readable message.
 */
export async function apiRequest(path, { method = "GET", body, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method,
      headers: getAuthHeaders(body ? { "Content-Type": "application/json" } : {}),
      body: body ? JSON.stringify(body) : undefined,
      credentials: "include",
      signal: controller.signal,
    });
    const data = await response.json();

    if (!response.ok) {
      throw new ApiError(data?.message || "The request failed. Please try again.", response.status);
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (controller.signal.aborted) {
      throw new ApiError("The server took too long to respond. Please try again.");
    }
    throw new ApiError("Could not connect to the server. Please check your network and try again.");
  } finally {
    clearTimeout(timer);
  }
}

/** Fire-and-forget ping so a sleeping server starts booting before the user submits. */
export function wakeServer() {
  apiRequest("/health").catch(() => {});
}
