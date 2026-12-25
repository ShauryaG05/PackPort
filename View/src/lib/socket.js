import { io } from "socket.io-client";
import { BACKEND_URL } from "./config";
import { getStoredToken } from "./auth";

/**
 * Live updates for the signed-in user. The server picks the room from the session
 * token; the browser cannot choose whose updates it receives.
 */
export function createDashboardSocket() {
  return io(BACKEND_URL, {
    // A function, so every reconnect sends the current token.
    auth: (send) => send({ sessionToken: getStoredToken() }),
  });
}
