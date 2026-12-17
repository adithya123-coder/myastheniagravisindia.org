export function parsePackage(input: Record<string, unknown> | null) {
  const s = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
  const name = s(input?.name, 120)
  const description = s(input?.description, 2000)
  const duration = s(input?.duration, 100)
  const timing = s(input?.timing, 200)
  const price = Number(input?.price)
  if (!name || !description || !duration) return { error: 'Name, description and duration are required.' }
  if (!Number.isFinite(price) || price < 1 || price > 1_000_000) return { error: 'Enter a valid price.' }
  return { data: { name, description, duration, timing, price, active: input?.active === true } }
}
