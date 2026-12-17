'use client'

import { useEffect } from 'react'

// Browser autofill / password managers can dispatch plain Event objects named
// keydown/keyup without KeyboardEvent methods, which makes React throw
// "getModifierState is not a function". Drop those synthetic events early.
export function KeyEventGuard() {
  useEffect(() => {
    const guard = (event: Event) => {
      if (typeof (event as KeyboardEvent).getModifierState !== 'function') {
        event.stopImmediatePropagation()
      }
    }
    window.addEventListener('keydown', guard, true)
    window.addEventListener('keyup', guard, true)
    return () => {
      window.removeEventListener('keydown', guard, true)
      window.removeEventListener('keyup', guard, true)
    }
  }, [])
  return null
}
