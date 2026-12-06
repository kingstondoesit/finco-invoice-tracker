'use client';

import { useEffect, useRef } from 'react';
import { LogoutLink, useKindeBrowserClient } from '@kinde-oss/kinde-auth-nextjs';

export default function UserStatusMonitor() {
  const { getUser } = useKindeBrowserClient();
  // Avoid starting more than one Kinde logout while navigation is in progress.
  const logoutStarted = useRef(false);

  useEffect(() => {
    let checking = false;

    // Use Kinde's standard logout route to clear its session cookies and sign out.
    const triggerLogout = () => {
      if (logoutStarted.current) return;
      logoutStarted.current = true;

      const logoutLink = document.getElementById('logout-link') as HTMLAnchorElement | null;
      window.location.assign(logoutLink?.href ?? '/api/auth/logout');
    };

    // Check the signed-in user's status without overlapping scheduled requests.
    const checkUserStatus = async () => {
      if (checking || logoutStarted.current) return;
      checking = true;

      try {
        const currentUser = getUser();
        if (!currentUser?.id) return;

        const response = await fetch('/api/auth/user-status', {
          method: 'GET',
          cache: 'no-store',
        });

        if (!response.ok) {
          const result = await response.json() as { retryable?: boolean };
          if (result.retryable) {
            // A temporary upstream outage is not evidence that the user should be signed out.
            console.warn(`User status check temporarily unavailable (${response.status}); will retry.`);
            return;
          }

          console.error(`User status check failed (${response.status}); signing out.`);
          // Treat an explicit status-service failure as a reason to end the session.
          triggerLogout();
          return;
        }

        const data = await response.json() as { success?: boolean; isSuspended?: boolean };
        if (data.success !== true || typeof data.isSuspended !== 'boolean') {
          console.error('User status response was invalid; signing out.');
          triggerLogout();
          return;
        }

        // Immediately sign out a user Kinde reports as suspended.
        if (data.isSuspended) {
          console.error('This User has been suspended by Kinde; signing out...');
          triggerLogout();
        }
      } catch (error) {
        // A transport failure is transient; keep the session and retry on the next interval.
        console.error('Could not reach the user status service; will retry.', error);
      } finally {
        checking = false;
      }
    };

    // Check once on mount, then periodically re-check while the app remains open.
    void checkUserStatus();
    const interval = setInterval(() => void checkUserStatus(), 120000);
    return () => clearInterval(interval);
  }, [getUser]);

  return <LogoutLink id="logout-link" className="hidden">Sign-out</LogoutLink>;
}
