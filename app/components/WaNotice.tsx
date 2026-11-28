'use client'

import { useEffect, useRef } from 'react'
import { t, type Lang } from '@/lib/i18n'
import { Icon } from './Icons'

/* The one-question-a-day notice before WhatsApp opens. Any link to /wa opens this popup;
   its "OK" goes to /wa?ok=1, the only address that opens the chat. Without script, /wa shows the same notice as a page. */
export default function WaNotice({ lang }: { lang: Lang }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || typeof dialog.showModal !== 'function') return
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as Element | null)?.closest?.('a[href="/wa"]')
      if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return
      ev.preventDefault()
      dialog.showModal()
    }
    const onBackdrop = (ev: MouseEvent) => { if (ev.target === dialog) dialog.close() }
    document.addEventListener('click', onClick)
    dialog.addEventListener('click', onBackdrop)
    return () => { document.removeEventListener('click', onClick); dialog.removeEventListener('click', onBackdrop) }
  }, [])
  return (
    <dialog className="wa-notice" ref={ref} aria-labelledby="wa-notice-title">
      <div className="wa-notice-inner">
        <h2 className="wa-notice-title" id="wa-notice-title"><Icon name="whatsapp" small /> {t(lang, 'wa.title')}</h2>
        <p className="wa-notice-text">{t(lang, 'wa.text')}</p>
        <div className="wa-notice-actions">
          <a className="btn btn-primary" href="/wa?ok=1" rel="nofollow">{t(lang, 'wa.ok')}</a>
          <button type="button" className="btn btn-quiet" onClick={() => ref.current?.close()}>{t(lang, 'wa.cancel')}</button>
        </div>
      </div>
    </dialog>
  )
}
