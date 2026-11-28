'use client'

import { useSyncExternalStore } from 'react'

const KEY = 'an-theme'
type Choice = 'auto' | 'light' | 'dark'

/* Runs in <head> before first paint, so a dark preference never flashes light. */
export const THEME_BOOT = `(function(){try{var c=localStorage.getItem('${KEY}');if(c==='light'||c==='dark')document.documentElement.setAttribute('data-theme',c)}catch(e){}})()`

const listeners = new Set<() => void>()
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
function current(): Choice {
  try { const c = localStorage.getItem(KEY); return c === 'light' || c === 'dark' ? c : 'auto' } catch { return 'auto' }
}

function choose(choice: Choice) {
  try {
    if (choice === 'auto') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch { /* private mode: the choice simply won't persist */ }
  if (choice === 'auto') document.documentElement.removeAttribute('data-theme')
  else document.documentElement.setAttribute('data-theme', choice)
  listeners.forEach((fn) => fn())
}

export default function ThemeToggle({ labels }: { labels: { group: string; auto: string; light: string; dark: string } }) {
  const value = useSyncExternalStore(subscribe, current, () => 'auto' as Choice)
  const button = (c: Choice, icon: React.ReactNode, label: string) => (
    <button type="button" aria-pressed={value === c} aria-label={label} onClick={() => choose(c)}>
      <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.4}>{icon}</svg>
      <span className="label" aria-hidden="true">{label}</span>
    </button>
  )
  return (
    <div className="theme" role="group" aria-label={labels.group}>
      {button('auto', <><rect x="1.5" y="2.5" width="13" height="9" rx="1.5" /><path d="M5 13.5h6" /></>, labels.auto)}
      {button('light', <><circle cx="8" cy="8" r="3.1" /><path d="M8 .8v1.8M8 13.4v1.8M15.2 8h-1.8M2.6 8H.8M13.1 2.9l-1.3 1.3M4.2 11.8l-1.3 1.3M13.1 13.1l-1.3-1.3M4.2 4.2 2.9 2.9" /></>, labels.light)}
      {button('dark', <path d="M13.4 9.6A5.8 5.8 0 0 1 6.4 2.6a5.8 5.8 0 1 0 7 7Z" />, labels.dark)}
    </div>
  )
}
