import { useEffect, useState } from "react";
import { getCachedSessionUser, isSessionRejected, verifySession } from "@/lib/session";

const CHECKING = { status: "checking", user: null };

function initialSession() {
  const user = getCachedSessionUser();
  return user ? { status: "authenticated", user } : CHECKING;
}

/**
 * Current session as { status, user, retry }.
 * status: "checking" | "authenticated" | "guest" | "unreachable"
 *
 * A cached user is shown immediately and verified in the background.
 */
export function useSession({ enabled = true, revalidateKey } = {}) {
  const [session, setSession] = useState(initialSession);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    verifySession()
      .then((user) => {
        if (active) setSession({ status: "authenticated", user });
      })
      .catch((error) => {
        if (!active) return;
        if (isSessionRejected(error)) {
          setSession({ status: "guest", user: null });
        } else {
          // Server trouble is not a sign out: keep whoever we already had.
          setSession((current) => (current.user ? current : { status: "unreachable", user: null }));
        }
      });

    return () => {
      active = false;
    };
  }, [enabled, revalidateKey, attempt]);

  function retry() {
    setSession(CHECKING);
    setAttempt((count) => count + 1);
  }

  return { ...session, retry };
}
