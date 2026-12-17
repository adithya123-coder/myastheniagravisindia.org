'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

import { btnCls } from './ui'

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      className={btnCls}
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => null)
        setDone(true)
        setTimeout(() => setDone(false), 2000)
      }}
    >
      {done ? <Check size={16} /> : <Copy size={16} />} {done ? 'Copied' : 'Copy link'}
    </button>
  )
}
