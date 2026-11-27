const MAX_BODY_BYTES = 4 * 1024 * 1024;
const OMIT_REQUEST_HEADERS = new Set(['connection', 'content-length', 'host', 'transfer-encoding']);
const OMIT_RESPONSE_HEADERS = new Set(['connection', 'content-encoding', 'content-length', 'transfer-encoding']);

async function readRequestBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error('Request body is too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(request, response) {
  const backendOrigin = process.env.BACKEND_ORIGIN?.trim().replace(/\/+$/, '');
  if (!backendOrigin) {
    response.writeHead(503, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    response.end(JSON.stringify({ error: 'The API backend is not connected yet. Set BACKEND_ORIGIN in the Vercel project settings.' }));
    return;
  }

  let body;
  try {
    if (!['GET', 'HEAD'].includes(request.method || 'GET')) body = await readRequestBody(request);
  } catch (error) {
    response.writeHead(413, { 'content-type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Request body is too large.' }));
    return;
  }

  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    if (!OMIT_REQUEST_HEADERS.has(key.toLowerCase()) && value !== undefined) {
      headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }
  }

  let upstream;
  try {
    upstream = await fetch(`${backendOrigin}${request.url || '/api'}`, {
      method: request.method,
      headers,
      ...(body?.length ? { body } : {}),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (error) {
    console.error('API backend request failed:', error instanceof Error ? error.message : 'Unknown network error');
    response.writeHead(502, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    response.end(JSON.stringify({ error: 'The API server is unavailable. Check BACKEND_ORIGIN and the backend service status.' }));
    return;
  }

  const responseHeaders = {};
  for (const [key, value] of upstream.headers) {
    if (!OMIT_RESPONSE_HEADERS.has(key.toLowerCase()) && key.toLowerCase() !== 'set-cookie') responseHeaders[key] = value;
  }
  const cookies = upstream.headers.getSetCookie?.() || [];
  if (cookies.length) responseHeaders['set-cookie'] = cookies;

  response.writeHead(upstream.status, responseHeaders);
  if (request.method === 'HEAD' || !upstream.body) {
    response.end();
    return;
  }
  response.end(Buffer.from(await upstream.arrayBuffer()));
}
