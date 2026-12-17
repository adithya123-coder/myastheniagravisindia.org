/** Cookie-authenticated writes must carry an Origin that matches the request host. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try { return !!origin && !!host && new URL(origin).host === host } catch { return false }
}
