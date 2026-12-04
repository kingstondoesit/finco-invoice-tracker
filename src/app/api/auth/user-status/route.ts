import { NextResponse } from 'next/server';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import { User } from '@/app/lib/auth-definitions';

// Prefer a short-lived M2M token; retain KINDE_API_TOKEN for existing deployments.
async function getManagementApiToken(issuerUrl: string) {
  const clientId = process.env.KINDE_M2M_CLIENT_ID;
  const clientSecret = process.env.KINDE_M2M_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    // Use the legacy token only when M2M credentials are not configured.
    if (process.env.KINDE_API_TOKEN) return process.env.KINDE_API_TOKEN;
    throw new Error('Kinde Management API credentials are not configured');
  }

  const response = await fetch(`${issuerUrl}/oauth2/token`, {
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

// Read user suspension flags using the Management API token.
async function fetchUsers(issuerUrl: string, token: string) {
  const response = await fetch(`${issuerUrl}/api/v1/users`, {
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

  const data = await response.json();
  return data.users;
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
    const users = await fetchUsers(issuerUrl, token);
    const isSuspended = users.some(
      (user: User) => user.id === currentUser.id && user.is_suspended,
    );

    // Return only this user's status, not details about other Kinde accounts.
    return NextResponse.json({
      success: true,
      suspendedUsers: isSuspended ? [{ id: currentUser.id }] : [],
    });
  } catch (error) {
    // Keep upstream details in server logs while returning a generic client response.
    console.error('Failed to check Kinde user status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to check user status' },
      { status: 502 },
    );
  }
}
