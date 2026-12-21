import { get } from '@vercel/blob';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { isCustomerPhotoPathname } from '@/app/lib/customer-photo';

export async function GET(request: NextRequest) {
  try {
    const session = getKindeServerSession();
    if (!(await session.isAuthenticated()) || !(await session.getUser())?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const pathname = request.nextUrl.searchParams.get('pathname');
    if (!isCustomerPhotoPathname(pathname)) {
      return new NextResponse('Not found', { status: 404 });
    }

    const photo = await get(pathname, {
      access: 'private',
      ifNoneMatch: request.headers.get('if-none-match') ?? undefined,
    });

    if (!photo) {
      return new NextResponse('Not found', { status: 404 });
    }

    const headers = new Headers({
      'Cache-Control': 'private, no-cache',
      'X-Content-Type-Options': 'nosniff',
    });

    if (photo.statusCode === 304) {
      headers.set('ETag', photo.blob.etag);
      return new NextResponse(null, { status: 304, headers });
    }

    const allowedContentTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedContentTypes.includes(photo.blob.contentType)) {
      return new NextResponse('Unsupported image type', { status: 415 });
    }

    headers.set('Content-Type', photo.blob.contentType);
    headers.set('Content-Disposition', 'inline');
    headers.set('ETag', photo.blob.etag);

    return new NextResponse(photo.stream, { headers });
  } catch (error) {
    console.error('Error serving customer photo:', error);
    return NextResponse.json({ error: 'Unable to load customer photo' }, { status: 500 });
  }
}
