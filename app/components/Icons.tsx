/* Line icons, drawn on a 24px grid with a 1.6 stroke. Decorative: every use sits beside a text label. */

const paths: Record<string, React.ReactNode> = {
  mic: <><rect x="9.2" y="3.2" width="5.6" height="10.4" rx="2.8" /><path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0" /><path d="M12 17.8V21" /></>,
  video: <><rect x="2.8" y="6.4" width="12.8" height="11.2" rx="2.2" /><path d="M15.6 10.6 21.2 7.6v8.8l-5.6-3" /></>,
  arrow: <><path d="M4.5 12h14.2" /><path d="M13.4 6.6 18.8 12l-5.4 5.4" /></>,
  whatsapp: <><path d="M4 20l1.3-4A7.6 7.6 0 1 1 8 18.7z" /><path d="M9.2 9.4c0 2.6 2.8 5.4 5.4 5.4.7 0 1.3-.6 1.3-1.3l-1.6-.8-.9 1a6 6 0 0 1-2.7-2.7l1-.9-.8-1.6c-.7 0-1.7.2-1.7 1z" /></>,
  search: <><circle cx="11" cy="11" r="6.4" /><path d="M15.8 15.8 20.5 20.5" /></>,
  doc: <><path d="M13.6 3.4H7.2a2 2 0 0 0-2 2v13.2a2 2 0 0 0 2 2h9.6a2 2 0 0 0 2-2V8.8z" /><path d="M13.6 3.4v5.4h5.2" /><path d="M8.6 13h6.8M8.6 16.4h4.4" /></>,
  globe: <><circle cx="12" cy="12" r="8.4" /><path d="M3.6 12h16.8" /><path d="M12 3.6c2.2 2.4 3.3 5.3 3.3 8.4S14.2 18 12 20.4C9.8 18 8.7 15.1 8.7 12S9.8 6 12 3.6z" /></>,
  monitor: <><rect x="3" y="4.6" width="18" height="12" rx="2" /><path d="M8.4 20h7.2" /><path d="M12 16.6V20" /></>,
  x: <><path d="M4.6 4.2h4.2l10.6 15.6h-4.2z" /><path d="M19 4.2l-5.9 6.7M10.9 13.1 5 19.8" /></>,
  facebook: <path d="M14.6 20.4v-7.2h2.5l.4-2.9h-2.9V8.5c0-.8.3-1.4 1.5-1.4h1.5V4.6a18 18 0 0 0-2.2-.1c-2.2 0-3.8 1.4-3.8 3.9v1.9H9.2v2.9h2.4v7.2" />,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  speaker: <><path d="M4.5 9.5h3.2L12 5.6v12.8l-4.3-3.9H4.5z" /><path d="M15.4 9a4.2 4.2 0 0 1 0 6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" /></>,
  // topics
  finance: <><path d="M4 19h16" /><path d="M6 16l4-5 3.2 3.4L19 7" /><path d="M15.4 7H19v3.6" /></>,
  education: <><path d="M12 4.2 3.6 8.4 12 12.6l8.4-4.2z" /><path d="M6.6 10.4v4.4c0 1.6 2.4 2.9 5.4 2.9s5.4-1.3 5.4-2.9v-4.4" /><path d="M20.4 8.4v5" /></>,
  security: <><path d="M12 3.5 5.5 6.2v5.1c0 4 2.8 7.6 6.5 9.2 3.7-1.6 6.5-5.2 6.5-9.2V6.2z" /><path d="M9.4 12.1l1.9 1.9 3.4-3.6" /></>,
  health: <><path d="M12 20s-6.8-4.2-8.3-8.3A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8.3 4.4C18.8 15.8 12 20 12 20z" /><path d="M8 13h2.2l1.1-2 1.6 3.4 1-1.4H16" /></>,
  jobs: <><rect x="3.2" y="7.4" width="17.6" height="12.4" rx="2.2" /><path d="M9 7.4V6a1.8 1.8 0 0 1 1.8-1.8h2.4A1.8 1.8 0 0 1 15 6v1.4" /><path d="M3.2 12.4h17.6" /></>,
  agriculture: <><path d="M12 20.5V11" /><path d="M12 11c0-3.4 2.6-6.2 6.4-6.2 0 3.9-2.4 6.6-6.4 6.2z" /><path d="M12 14.4c-3.3 0-5.6-2.1-5.6-5.2 3.2 0 5.6 2 5.6 5.2z" /></>,
  women: <><circle cx="12" cy="6.8" r="3.1" /><path d="M8.2 20.4 9.8 12.6c.4-1.3 1.2-1.9 2.2-1.9s1.8.6 2.2 1.9l1.6 7.8z" /><path d="M7 14.2l2.6-2.4M17 14.2l-2.6-2.4" /></>,
  infrastructure: <><path d="M4 20h16" /><rect x="5" y="9.6" width="5.4" height="10.4" rx="1" /><rect x="13" y="5.4" width="6" height="14.6" rx="1" /><path d="M7 12.6h1.6M7 15.4h1.6M15.2 8.6h1.8M15.2 11.6h1.8M15.2 14.6h1.8" /></>,
}

export function Icon({ name, small, className }: { name: keyof typeof paths | string; small?: boolean; className?: string }) {
  return (
    <svg className={className ?? (small ? 'icon-sm' : 'icon')} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}
