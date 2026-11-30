import { NextRequest, NextResponse } from 'next/server'
import { evaluateSessionGate } from '@/lib/session-gate'

export async function proxy(request: NextRequest) {
  const decision = await evaluateSessionGate(request.headers)

  if (decision === 'sign-in') {
    return NextResponse.redirect(new URL('/log-in', request.url))
  }

  if (decision === 'no-access') {
    return NextResponse.redirect(new URL('/no-access', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!^$|api|_next/static|_next/image|favicon.ico|sign-up|log-in|no-access|robots\\.txt).*)',
  ],
}
