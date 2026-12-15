import { auth } from '@virtality/auth'
import { extendLogContext } from '@virtality/shared/observability'
import { createMiddleware } from 'hono/factory'
import type { AppContext } from '../index.ts'

export const authMiddleware = createMiddleware<AppContext>(async (c, next) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
    query: { disableCookieCache: true },
  })

  if (!session) {
    c.set('session', null)
    c.set('user', null)
    return await next()
  }

  c.set('user', session.user)
  c.set('session', session.session)
  extendLogContext({ userId: session.user.id })
  await next()
})
