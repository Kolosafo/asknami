import { isAdmin } from '@/lib/admin'
import { normaliseRef, read } from '@/lib/store'
import { openVideo } from '@/lib/video'

export const runtime = 'nodejs'

/** Streams private video bytes only after the dashboard session is verified. */
export async function GET(request: Request, ctx: RouteContext<'/admin/video/[ref]'>) {
  const base = { 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
  if (!(await isAdmin())) return new Response('Not found', { status: 404, headers: base })
  try {
    const ref = normaliseRef((await ctx.params).ref)
    const file = await read((db) => db.questions.find((q) => q.ref === ref)?.video?.file)
    const video = file ? await openVideo(file, request.headers.get('range'), request.signal) : null
    if (!video) return new Response('Not found', { status: 404, headers: base })
    if (video.invalid === true) return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${video.size}` } })
    return new Response(video.stream, {
      status: video.partial ? 206 : 200,
      headers: {
        ...base,
        'Content-Type': video.mime,
        'Content-Length': String(video.end - video.start + 1),
        ...(video.partial ? { 'Content-Range': `bytes ${video.start}-${video.end}/${video.size}` } : {}),
      },
    })
  } catch {
    return new Response('Video temporarily unavailable', { status: 503, headers: base })
  }
}
