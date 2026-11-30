/*
  Android sends a shared WhatsApp export here as a POST. Normally the service
  worker (public/sw.js) catches that request first and keeps the file on the
  phone, so this route never runs.

  If the service worker wasn't running yet (for example, just after
  installing), the request reaches the server instead. We never read the
  file here: we only send the parent to a screen that asks them to share
  again. Nothing is stored or analysed.
*/

export function POST(request: Request) {
  return Response.redirect(new URL("/?shared=error&reason=no-worker", request.url), 303);
}

export function GET(request: Request) {
  return Response.redirect(new URL("/", request.url), 303);
}
