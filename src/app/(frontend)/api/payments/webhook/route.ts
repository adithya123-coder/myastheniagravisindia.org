export async function POST() {
  return Response.json({ error: 'Payments are disabled.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
}
