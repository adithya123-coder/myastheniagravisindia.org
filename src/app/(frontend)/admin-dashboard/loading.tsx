export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Loading">
      <div className="h-10 w-64 rounded-xl bg-[#dce8dc]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-[#dce8dc]/70" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-[#dce8dc]/50" />
    </div>
  )
}
