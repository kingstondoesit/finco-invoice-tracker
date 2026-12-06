import { NextResponse } from 'next/server';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';

class KindeNetworkError extends Error {
  constructor(readonly cause: unknown) {
    super('Kinde is temporarily unreachable');
    this.name = 'KindeNetworkError';
  }
}

// Mark transport failures as retryable so the client doesn't sign out a valid user.
async function fetchKinde(input: string, init: RequestInit) {
  try {
    return await fetch(input, init);
  } catch (error) {
    if (error instanceof TypeError && error.message === 'fetch failed') {
      throw new KindeNetworkError(error);
    }
    throw error;
  }
}

// Prefer a short-lived M2M token; retain KINDE_API_TOKEN for existing deployments.
async function getManagementApiToken(issuerUrl: string) {
  const clientId = process.env.KINDE_M2M_CLIENT_ID;
  const clientSecret = process.env.KINDE_M2M_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    // Use the legacy token only when M2M credentials are not configured.
    if (process.env.KINDE_API_TOKEN) return process.env.KINDE_API_TOKEN;
    throw new Error('Kinde Management API credentials are not configured');
  }

  const response = await fetchKinde(`${issuerUrl}/oauth2/token`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
      audience: `${issuerUrl}/api`,
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Kinde token request failed (${response.status})`);
  }

  const data = await response.json();
  if (typeof data.access_token !== 'string' || !data.access_token) {
    throw new Error('Kinde token response did not include an access token');
  }

  return data.access_token;
}

// Read the current user's suspension flag from the users collection, which includes it.
async function fetchUserSuspensionStatus(issuerUrl: string, token: string, userId: string) {
  let nextToken: string | undefined;
  const seenTokens = new Set<string>();

  do {
    const url = new URL(`${issuerUrl}/api/v1/users`);
    url.searchParams.set('user_id', userId);
    if (nextToken) url.searchParams.set('next_token', nextToken);

    const response = await fetchKinde(url.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Kinde users request failed (${response.status})`);
    }

    const data = await response.json() as {
      users?: Array<{ id?: string; is_suspended?: boolean }>;
      next_token?: string;
    };
    if (!Array.isArray(data.users)) {
      throw new Error('Kinde users response did not include a users array');
    }

    const user = data.users.find((candidate) => candidate.id === userId);
    if (user) {
      if (typeof user.is_suspended !== 'boolean') {
        throw new Error('Kinde user response did not include a suspension status');
      }
      return user.is_suspended;
    }

    nextToken = data.next_token;
    if (nextToken && seenTokens.has(nextToken)) {
      throw new Error('Kinde users pagination returned a repeated token');
    }
    if (nextToken) seenTokens.add(nextToken);
  } while (nextToken);

  throw new Error('Kinde users response did not include the authenticated user');
}

export async function GET() {
  const session = getKindeServerSession();

  // The API is outside the middleware matcher, so enforce session auth here.
  if (!(await session.isAuthenticated())) {
    return NextResponse.json(
      { success: false, error: 'Authentication required' },
      { status: 401 },
    );
  }

  const currentUser = await session.getUser();
  if (!currentUser?.id) {
    return NextResponse.json(
      { success: false, error: 'Authenticated user not found' },
      { status: 401 },
    );
  }

  // Require either a legacy API token or M2M credentials to verify user status.
  const issuerUrl = process.env.KINDE_ISSUER_URL?.replace(/\/+$/, '');
  if (
    !issuerUrl ||
    (!process.env.KINDE_API_TOKEN &&
      (!process.env.KINDE_M2M_CLIENT_ID || !process.env.KINDE_M2M_CLIENT_SECRET))
  ) {
    return NextResponse.json(
      { success: false, error: 'Kinde user-status API is not configured' },
      { status: 503 },
    );
  }

  try {
    const token = await getManagementApiToken(issuerUrl);
    const isSuspended = await fetchUserSuspensionStatus(issuerUrl, token, currentUser.id);

    // Keep a server-side trace because the browser navigates away immediately on suspension.
    if (isSuspended) {
      console.error('This User has been suspended by Kinde; signing out...');
    }

    // Return only this user's status, not details about other Kinde accounts.
    return NextResponse.json({ success: true, isSuspended });
  } catch (error) {
    // Let the monitor retry when DNS or network connectivity prevents contacting Kinde.
    if (error instanceof KindeNetworkError) {
      console.warn('Kinde user-status check is temporarily unavailable:', error.cause);
      return NextResponse.json(
        { success: false, retryable: true, error: 'Kinde is temporarily unreachable' },
        { status: 503 },
      );
    }

    // Keep upstream details in server logs while returning a generic client response.
    console.error('Failed to check Kinde user status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to check user status' },
      { status: 502 },
    );
  }
}
