import Link from 'next/link'

const footerLinks = [
  ['Home', '/'],
  ['About MG', '/about-mg'],
  ['Classes', '/classes'],
  ['Privacy Policy', '/privacy'],
  ['Terms', '/terms'],
  ['Medical Disclaimer', '/medical-disclaimer'],
  ['Cancellation & Refunds', '/refund-policy'],
]

export function Footer() {
  return (
    <footer className="bg-[#203c31] text-white">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-14 md:grid-cols-[1.2fr_1fr] lg:px-8">
        <div>
          <div className="mb-5 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-[#f8f7f2] text-sm font-bold text-[#284c3c]">
              MG
            </span>
            <span className="font-serif text-2xl">Steady Within</span>
          </div>
          <p className="max-w-md text-sm leading-7 text-white/70">
            Thoughtful movement guidance for people living with Myasthenia Gravis, always
            alongside—not instead of—qualified medical care.
          </p>
          <p className="mt-5 max-w-md border-l border-[#b9cbbd]/40 pl-4 text-xs leading-6 text-white/55">
            This website does not diagnose, treat, or cure MG. Discuss exercise with your treating
            neurologist before joining.
          </p>
        </div>
        <div>
          <p className="mb-5 text-xs font-bold tracking-[0.18em] text-[#c7d8ca] uppercase">
            Explore
          </p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {footerLinks.map(([label, href]) => (
              <Link key={href} href={href} className="text-white/75 hover:text-white">
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Steady Within. Educational information only.
      </div>
    </footer>
  )
}
