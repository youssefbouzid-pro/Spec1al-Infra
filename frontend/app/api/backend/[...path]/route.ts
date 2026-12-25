import { NextResponse, type NextRequest } from 'next/server';
import { getBackendApiUrl, SESSION_COOKIE } from '@/lib/auth-cookie';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

async function forward(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path } = await context.params;
  if (path.some((segment) => segment === '..' || segment.includes('/') || segment.includes('\\'))) {
    return NextResponse.json({ message: 'Invalid request path' }, { status: 400 });
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const targetUrl = `${getBackendApiUrl()}/${path.join('/')}${request.nextUrl.search}`;

  const headers = new Headers();
  headers.set('Accept', request.headers.get('accept') || 'application/json');
  const contentType = request.headers.get('content-type');
  if (contentType) headers.set('Content-Type', contentType);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let body: string | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const text = await request.text();
    body = text.length > 0 ? text : undefined;
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: 'no-store',
      redirect: 'manual',
    });
  } catch {
    return NextResponse.json(
      {
        statusCode: 502,
        message: 'The backend API is unreachable. Make sure the NestJS server is running on port 3000.',
        error: 'Bad Gateway',
      },
      { status: 502 },
    );
  }

  if (upstream.status === 204 || upstream.status === 205) {
    return new NextResponse(null, { status: upstream.status });
  }

  const responseBody = await upstream.arrayBuffer();
  const responseHeaders = new Headers();
  const upstreamContentType = upstream.headers.get('content-type');
  if (upstreamContentType) responseHeaders.set('Content-Type', upstreamContentType);
  responseHeaders.set('Cache-Control', 'no-store');
  return new NextResponse(responseBody, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export async function GET(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return forward(request, context);
}
