import { NextResponse, type NextRequest } from 'next/server'

/** ?lang=ha (or en) is remembered for a year, so every later page opens in that language. */
export function proxy(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get('lang')
  if ((lang !== 'en' && lang !== 'ha') || request.cookies.get('an_lang')?.value === lang) return NextResponse.next()
  // Forward it on this request too, so the page that set it already renders in that language.
  request.cookies.set('an_lang', lang)
  const response = NextResponse.next({ request: { headers: request.headers } })
  response.cookies.set('an_lang', lang, { maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', path: '/' })
  return response
}

// Keep /api out of the proxy: Next.js buffers the body of every proxied request and cuts it at 10 MB,
// which would break video uploads to /api/video.
export const config = {
  matcher: ['/((?!api|_next|brand|img|favicon|icon|apple-icon|robots.txt|sitemap.xml).*)'],
}
