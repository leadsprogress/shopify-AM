import type { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const defaultOrigin = 'https://amulya-medicals.leadsprogres.chatgpt.site';
const hopByHopHeaders = new Set([
  'connection',
  'content-length',
  'content-encoding',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

async function proxy(request: NextRequest) {
  const origin = (process.env.AMULYA_BACKEND_ORIGIN || defaultOrigin).replace(/\/$/, '');
  const upstreamUrl = new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, origin);
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');
  // The existing API validates write origins against its own URL origin.
  headers.set('origin', origin);

  const upstream = await fetch(upstreamUrl, {
    method: request.method,
    headers,
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
    cache: 'no-store',
    redirect: 'manual',
  });

  const responseHeaders = new Headers(upstream.headers);
  for (const name of hopByHopHeaders) responseHeaders.delete(name);
  responseHeaders.delete('location');
  const cookies = upstream.headers.getSetCookie?.() ?? [];
  responseHeaders.delete('set-cookie');
  for (const cookie of cookies) responseHeaders.append('set-cookie', cookie);

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
